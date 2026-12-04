"""
Breaks a Vigenère ciphertext without the key.

The attack follows the classic textbook route:

1. For every candidate key length L, the ciphertext letters are split into L columns (column i holds the
   letters at positions i, i + L, i + 2L, ...). With the right L every column is encrypted with a single
   key letter, i.e. it is a plain Caesar cipher, so its Index of Coincidence (IoC) is close to the IoC of
   the language. With a wrong L the columns mix several shifts and their IoC drops towards random text.
   Kasiski examination (distances between repeated trigrams) gives a second, independent signal.
2. Each column is solved as Caesar by picking the shift whose letter distribution is closest
   (chi-squared) to the letter frequencies of the language.
3. Short columns make that choice noisy, so for the most promising key lengths every column shift is
   refined with the character trigram model, which sees each letter together with its neighbours.
4. Every key length yields one candidate key. The candidates are ranked by how natural their full
   plaintext is under the language model, against a "not Vigenère" hypothesis of uniformly random symbols.
"""

import math
from collections import Counter, defaultdict
from dataclasses import dataclass, replace
from itertools import pairwise

from ..ciphers.vigenere import VigenereCipher
from .language_model import SEPARATOR, CharTrigramModel, normalize
from .ranked_brute_force import not_caesar_log_likelihood

DEFAULT_MAX_KEY_LENGTH = 20
# Below this many letters per column the frequency attack is little better than guessing.
MIN_LETTERS_PER_COLUMN = 10
KASISKI_NGRAM_LENGTH = 3
# Number of best key lengths (after the frequency attack) whose column shifts are refined with the trigram
# model. Refining costs about as much as scoring the text |alphabet| times per pass, so it is not done for all.
REFINED_KEY_LENGTHS = 3
MAX_REFINEMENT_PASSES = 10


@dataclass(frozen=True)
class KeyLengthScore:
    key_length: int
    # Mean IoC of the columns: close to 'VigenereBreakResult.expected_ioc' for the right key length
    # (and its multiples), close to 'VigenereBreakResult.random_ioc' otherwise.
    average_ioc: float
    # Number of distances between repeated trigrams that are divisible by this key length.
    kasiski_votes: int


@dataclass(frozen=True)
class ColumnAnalysis:
    index: int
    letters: str  # Ciphertext letters of the column, uppercase.
    shift: int  # Final shift, i.e. the alphabet index of the key letter.
    key_letter: str
    chi_squared: list[float]  # Indexed by shift; lower means closer to the language letter frequencies.
    # Shift with the lowest chi-squared. It differs from 'shift' when the trigram model refinement found
    # a shift that makes the whole plaintext more natural.
    frequency_shift: int


@dataclass(frozen=True)
class VigenereCandidate:
    key_length: int
    key: str
    text: str
    log_likelihood: float
    probability: float
    columns: list[ColumnAnalysis]


@dataclass(frozen=True)
class VigenereBreakResult:
    key_lengths: list[KeyLengthScore]  # One per tested key length, in increasing order.
    candidates: list[VigenereCandidate]  # One per tested key length, most probable first.
    not_vigenere_probability: float
    expected_ioc: float  # IoC of the language, from its letter frequencies.
    random_ioc: float  # IoC of uniformly random letters, i.e. 1 / alphabet length.
    letter_count: int
    # False when the most probable key leaves fewer than 'MIN_LETTERS_PER_COLUMN' letters per column.
    reliable: bool


def extract_letters(text: str, alphabet: str) -> str:
    """Uppercase alphabet letters of 'text', i.e. exactly the characters that advance the Vigenère key."""
    letters = set(alphabet)
    return "".join(upper for char in text if (upper := char.upper()) in letters)


def split_columns(letters: str, key_length: int) -> list[str]:
    """Column i holds the letters encrypted with key letter i."""
    return [letters[i::key_length] for i in range(key_length)]


def index_of_coincidence(letters: str) -> float:
    """Probability that two letters drawn without replacement from 'letters' are equal (0 if fewer than 2)."""
    n = len(letters)
    if n < 2:
        return 0.0
    return sum(count * (count - 1) for count in Counter(letters).values()) / (n * (n - 1))


def kasiski_votes(letters: str, max_key_length: int, ngram_length: int = KASISKI_NGRAM_LENGTH) -> list[int]:
    """
    For each key length 1..max_key_length, the number of distances between consecutive occurrences of a
    repeated n-gram that the key length divides. A repeated plaintext fragment encrypted with the same part
    of the key repeats in the ciphertext at a distance that is a multiple of the key length.
    """
    positions: defaultdict[str, list[int]] = defaultdict(list)
    for i in range(len(letters) - ngram_length + 1):
        positions[letters[i : i + ngram_length]].append(i)
    distances = [b - a for occurrences in positions.values() for a, b in pairwise(occurrences)]
    return [sum(1 for d in distances if d % length == 0) for length in range(1, max_key_length + 1)]


def chi_squared_by_shift(column: str, alphabet: str, letter_frequencies: dict[str, float]) -> list[float]:
    """Chi-squared distance between the column decrypted with each shift and the expected letter counts."""
    size = len(alphabet)
    counts = Counter(alphabet.index(char) for char in column)
    expected = [letter_frequencies[letter] * len(column) for letter in alphabet]
    scores = []
    for shift in range(size):
        # Decrypting with 'shift' maps ciphertext index i to plaintext index (i - shift) mod size.
        observed = [counts[(plain + shift) % size] for plain in range(size)]
        scores.append(sum((o - e) ** 2 / e for o, e in zip(observed, expected, strict=True)))
    return scores


def solve_columns(letters: str, key_length: int, model: CharTrigramModel) -> list[ColumnAnalysis]:
    """Solves every column as an independent Caesar cipher by frequency analysis."""
    columns = []
    for index, column in enumerate(split_columns(letters, key_length)):
        scores = chi_squared_by_shift(column, model.alphabet, model.letter_frequencies)
        # 'min' keeps the lowest shift on ties.
        shift = min(range(len(scores)), key=scores.__getitem__)
        columns.append(
            ColumnAnalysis(
                index=index,
                letters=column,
                shift=shift,
                key_letter=model.alphabet[shift],
                chi_squared=scores,
                frequency_shift=shift,
            )
        )
    return columns


def refine_shifts(ciphertext: str, shifts: list[int], model: CharTrigramModel) -> list[int]:
    """
    Improves the column shifts by coordinate ascent on the trigram log-likelihood of the plaintext.

    Each pass tries every shift for every column, keeping the others fixed, and stops when a pass changes
    nothing. Only the trigrams that contain a letter of the changed column are rescored, so a pass costs
    about 3 * |alphabet| lookups per letter whatever the key length.
    """
    alphabet = model.alphabet
    size = len(alphabet)
    index_of = {letter: i for i, letter in enumerate(alphabet)}
    key_length = len(shifts)
    shifts = list(shifts)

    # Same padding as 'CharTrigramModel.log_likelihood', so the windows are the ones it scores.
    tokens = list(SEPARATOR + normalize(ciphertext, alphabet))
    letter_positions = [i for i, token in enumerate(tokens) if token in index_of]
    cipher_indices = [index_of[tokens[i]] for i in letter_positions]
    for k, position in enumerate(letter_positions):
        tokens[position] = alphabet[(cipher_indices[k] - shifts[k % key_length]) % size]

    last_window = len(tokens) - 3
    column_windows = []
    for column in range(key_length):
        positions = letter_positions[column::key_length]
        windows = {w for p in positions for w in (p - 2, p - 1, p) if 0 <= w <= last_window}
        column_windows.append(sorted(windows))

    def column_score(column: int) -> float:
        return sum(model.log_probs["".join(tokens[w : w + 3])] for w in column_windows[column])

    def apply(column: int, shift: int) -> None:
        for k in range(column, len(letter_positions), key_length):
            tokens[letter_positions[k]] = alphabet[(cipher_indices[k] - shift) % size]

    for _ in range(MAX_REFINEMENT_PASSES):
        changed = False
        for column in range(key_length):
            current = shifts[column]
            best_shift, best_score = current, column_score(column)
            for shift in range(size):
                if shift == current:
                    continue
                apply(column, shift)
                score = column_score(column)
                if score > best_score:
                    best_shift, best_score = shift, score
            apply(column, best_shift)
            if best_shift != current:
                shifts[column] = best_shift
                changed = True
        if not changed:
            break
    return shifts


def break_vigenere(
    ciphertext: str,
    cipher: VigenereCipher,
    model: CharTrigramModel,
    max_key_length: int = DEFAULT_MAX_KEY_LENGTH,
) -> VigenereBreakResult:
    """
    Recovers the most likely keys for a Vigenère ciphertext, one candidate per key length 1..max_key_length.

    'cipher' and 'model' must use the same language. The key lengths tried are capped at the number of
    letters, since a longer key would leave some columns empty.

    Probabilities come from a softmax over the candidates and a "not Vigenère" hypothesis (uniformly random
    symbols). Every key length, and the "not Vigenère" hypothesis, is equally likely a priori, and within a
    key length L all |alphabet|^L keys are. So each candidate's log prior includes -L * log|alphabet|: a
    longer key can fit the text more closely, and this keeps it from winning just for having more freedom.
    It also makes a repeated key (e.g. 'KEYKEY' found for L = 6) far less probable than the same key at its
    shortest period, although both decrypt to the same text.
    """
    if cipher.alphabet != model.alphabet:
        raise ValueError("Cipher and language model must use the same alphabet.")
    if max_key_length < 1:
        raise ValueError("'max_key_length' must be at least 1.")

    letters = extract_letters(ciphertext, model.alphabet)
    if not letters:
        raise ValueError("Szyfrogram nie zawiera żadnych liter z alfabetu wybranego języka.")

    max_key_length = min(max_key_length, len(letters))
    votes = kasiski_votes(letters, max_key_length)
    key_log_prior = math.log(len(model.alphabet))

    def evaluate(columns: list[ColumnAnalysis]) -> tuple[float, int, str, str, float, list[ColumnAnalysis]]:
        key = "".join(c.key_letter for c in columns)
        text = cipher.decrypt(ciphertext, keyword=key).final_text
        log_likelihood = model.log_likelihood(text)
        score = log_likelihood - len(columns) * key_log_prior
        return score, len(columns), key, text, log_likelihood, columns

    key_lengths = []
    scored = []
    for key_length in range(1, max_key_length + 1):
        columns = solve_columns(letters, key_length, model)
        key_lengths.append(
            KeyLengthScore(
                key_length=key_length,
                average_ioc=sum(index_of_coincidence(c.letters) for c in columns) / key_length,
                kasiski_votes=votes[key_length - 1],
            )
        )
        scored.append(evaluate(columns))

    for i in sorted(range(len(scored)), key=lambda i: scored[i][0], reverse=True)[:REFINED_KEY_LENGTHS]:
        columns = scored[i][5]
        shifts = refine_shifts(ciphertext, [c.shift for c in columns], model)
        refined = [
            replace(column, shift=shift, key_letter=model.alphabet[shift])
            for column, shift in zip(columns, shifts, strict=True)
        ]
        scored[i] = evaluate(refined)

    null_score = not_caesar_log_likelihood(ciphertext, model)

    # Softmax over the scores, shifted by the maximum for numerical stability.
    best = max(null_score, *(s[0] for s in scored))
    weights = [math.exp(s[0] - best) for s in scored]
    null_weight = math.exp(null_score - best)
    total = sum(weights) + null_weight

    candidates = [
        VigenereCandidate(
            key_length=key_length,
            key=key,
            text=text,
            log_likelihood=log_likelihood,
            probability=weight / total,
            columns=columns,
        )
        for (_, key_length, key, text, log_likelihood, columns), weight in zip(scored, weights, strict=True)
    ]
    # Sorted by score (likelihood plus key prior), not by raw likelihood, and not by the weights, which
    # underflow to 0 for clearly wrong keys. The stable sort keeps shorter keys first on ties.
    order = sorted(range(len(candidates)), key=lambda i: scored[i][0], reverse=True)
    candidates = [candidates[i] for i in order]

    return VigenereBreakResult(
        key_lengths=key_lengths,
        candidates=candidates,
        not_vigenere_probability=null_weight / total,
        expected_ioc=sum(p * p for p in model.letter_frequencies.values()),
        random_ioc=1 / len(model.alphabet),
        letter_count=len(letters),
        reliable=len(letters) >= candidates[0].key_length * MIN_LETTERS_PER_COLUMN,
    )
