import random

import pytest
from core import VigenereCipher, break_vigenere, get_language, train_language_models
from core.analysis.vigenere_break import (
    chi_squared_by_shift,
    extract_letters,
    index_of_coincidence,
    kasiski_votes,
    refine_shifts,
    split_columns,
)

PLAINTEXTS = {
    "pl": (
        "Spotkajmy się jutro rano przy starym moście nad rzeką, tuż obok młyna. Przynieś mapę, latarkę "
        "i coś ciepłego do picia, bo prognoza zapowiada chłodny wiatr od północy. Jeśli ktoś będzie nas "
        "śledził, skręć w boczną uliczkę i poczekaj przy piekarni, aż wszyscy przejdą. Potem razem "
        "pójdziemy do domu profesora, który obiecał pokazać nam stare listy i dziennik z czasów wojny."
    ),
    "en": (
        "Meet me tomorrow morning by the old bridge over the river, right next to the mill. Bring the map, "
        "a torch and something warm to drink, because the forecast promises a cold wind from the north. "
        "If anyone is following us, turn into the side street and wait by the bakery until they have all "
        "gone. Then we will walk together to the house of the professor, who promised to show us old letters."
    ),
    "de": (
        "Wir treffen uns morgen früh an der alten Brücke über den Fluss, gleich neben der Mühle. Bring die "
        "Karte, eine Taschenlampe und etwas Warmes zu trinken mit, denn der Wetterbericht kündigt einen "
        "kalten Wind aus dem Norden an. Falls uns jemand folgt, biege in die Seitenstraße ein und warte bei "
        "der Bäckerei, bis alle vorbei sind. Danach gehen wir gemeinsam zum Haus des Professors."
    ),
}

KEYS = {
    "pl": ["KOT", "SZYFRÓWKA", "Ż", "KRYPTOANALIZA", "NIEBEZPIECZEŃSTWO"],
    "en": ["LEMON", "CRYPTOGRAPHY", "AB", "Z"],
    "de": ["SCHLÜSSEL", "ÄÖÜ"],
}


@pytest.fixture(scope="module")
def models():
    return train_language_models()


def cipher_for(code: str) -> VigenereCipher:
    return VigenereCipher(alphabet=get_language(code).alphabet)


@pytest.mark.parametrize(("code", "key"), [(code, key) for code, keys in KEYS.items() for key in keys])
def test_recovers_key_and_plaintext(models, code, key):
    cipher = cipher_for(code)
    ciphertext = cipher.encrypt(PLAINTEXTS[code], keyword=key).final_text

    result = break_vigenere(ciphertext, cipher, models[code])

    best = result.candidates[0]
    assert (best.key, best.key_length, best.text) == (key, len(key), PLAINTEXTS[code])
    assert best.probability > 0.9
    assert result.not_vigenere_probability < 0.01
    assert result.reliable


def test_result_is_consistent(models):
    cipher = cipher_for("pl")
    ciphertext = cipher.encrypt(PLAINTEXTS["pl"], keyword="KOT").final_text

    result = break_vigenere(ciphertext, cipher, models["pl"], max_key_length=12)

    assert [s.key_length for s in result.key_lengths] == list(range(1, 13))
    assert sorted(c.key_length for c in result.candidates) == list(range(1, 13))
    assert sum(c.probability for c in result.candidates) + result.not_vigenere_probability == pytest.approx(1)
    probabilities = [c.probability for c in result.candidates]
    assert probabilities == sorted(probabilities, reverse=True)
    assert result.letter_count == len(extract_letters(PLAINTEXTS["pl"], cipher.alphabet))
    assert result.random_ioc == pytest.approx(1 / cipher.alphabet_len)
    for candidate in result.candidates:
        assert candidate.key == "".join(c.key_letter for c in candidate.columns)
        assert candidate.text == cipher.decrypt(ciphertext, keyword=candidate.key).final_text
        assert candidate.log_likelihood == pytest.approx(models["pl"].log_likelihood(candidate.text))
        for column in candidate.columns:
            assert column.key_letter == cipher.alphabet[column.shift]
            assert len(column.chi_squared) == cipher.alphabet_len
            assert column.chi_squared[column.frequency_shift] == min(column.chi_squared)


def test_key_length_signals_point_at_the_key(models):
    cipher = cipher_for("en")
    ciphertext = cipher.encrypt(PLAINTEXTS["en"], keyword="LEMON").final_text

    result = break_vigenere(ciphertext, cipher, models["en"], max_key_length=9)

    by_length = {s.key_length: s for s in result.key_lengths}
    assert max(by_length, key=lambda length: by_length[length].average_ioc) == 5
    assert by_length[5].average_ioc > (result.expected_ioc + result.random_ioc) / 2
    assert all(by_length[n].average_ioc < by_length[5].average_ioc for n in (2, 3, 4, 6, 7, 8, 9))
    assert by_length[5].kasiski_votes >= max(by_length[n].kasiski_votes for n in (2, 3, 4, 6, 7, 8, 9))


def test_repeated_key_is_less_probable_than_its_period(models):
    # 'LEMONLEMON' decrypts to the same text as 'LEMON', but there are far more keys of length 10.
    cipher = cipher_for("en")
    ciphertext = cipher.encrypt(PLAINTEXTS["en"], keyword="LEMON").final_text

    result = break_vigenere(ciphertext, cipher, models["en"])

    by_length = {c.key_length: c for c in result.candidates}
    assert by_length[10].key == "LEMONLEMON"
    assert by_length[10].text == by_length[5].text
    assert by_length[10].probability < by_length[5].probability * 1e-6


def test_refinement_fixes_columns_that_frequency_analysis_gets_wrong(models):
    # 17 columns of ~18 letters over a 32-letter alphabet: the chi-squared winner is wrong for some of them.
    cipher = cipher_for("pl")
    ciphertext = cipher.encrypt(PLAINTEXTS["pl"], keyword="NIEBEZPIECZEŃSTWO").final_text

    best = break_vigenere(ciphertext, cipher, models["pl"]).candidates[0]

    assert best.key == "NIEBEZPIECZEŃSTWO"
    assert any(c.frequency_shift != c.shift for c in best.columns)


def test_short_text_is_flagged_unreliable(models):
    cipher = cipher_for("pl")
    ciphertext = cipher.encrypt("Ala ma kota", keyword="KOT").final_text

    result = break_vigenere(ciphertext, cipher, models["pl"])

    assert result.letter_count == 9
    assert not result.reliable
    assert len(result.key_lengths) == 9  # Capped at the number of letters.


def test_random_letters_are_not_vigenere(models):
    rng = random.Random(0)
    alphabet = get_language("pl").alphabet
    gibberish = " ".join("".join(rng.choice(alphabet) for _ in range(6)) for _ in range(40))

    result = break_vigenere(gibberish, cipher_for("pl"), models["pl"])

    assert result.not_vigenere_probability > 0.99


def test_rejects_text_without_letters(models):
    with pytest.raises(ValueError, match="liter"):
        break_vigenere("123 !?", cipher_for("pl"), models["pl"])


def test_rejects_mismatched_model(models):
    with pytest.raises(ValueError, match="same alphabet"):
        break_vigenere("ABC", cipher_for("pl"), models["en"])


def test_rejects_non_positive_max_key_length(models):
    with pytest.raises(ValueError, match="max_key_length"):
        break_vigenere("ABC", cipher_for("pl"), models["pl"], max_key_length=0)


def test_extract_letters_matches_key_advancement():
    # Only alphabet letters advance the Vigenère key, so they are the letters that form the columns.
    assert extract_letters("Ab, ć-1 Q!", get_language("pl").alphabet) == "ABĆ"


def test_split_columns():
    assert split_columns("ABCDEFG", 3) == ["ADG", "BE", "CF"]
    assert split_columns("AB", 1) == ["AB"]


def test_index_of_coincidence():
    assert index_of_coincidence("AAAA") == 1
    assert index_of_coincidence("ABCD") == 0
    assert index_of_coincidence("AAB") == pytest.approx(1 / 3)
    assert index_of_coincidence("A") == 0


def test_kasiski_votes_count_divisible_distances():
    # 'ABC' occurs at positions 0, 6 and 14, i.e. at distances 6 and 8 from its previous occurrence.
    votes = kasiski_votes("ABCXYZABCQRSTUABC", max_key_length=8)
    assert votes == [2, 2, 1, 1, 0, 1, 0, 1]


def test_chi_squared_is_lowest_for_the_true_shift():
    alphabet = "ABCD"
    frequencies = {"A": 0.5, "B": 0.3, "C": 0.15, "D": 0.05}
    # Plaintext 'AAAAABBBC' shifted by 2.
    column = "CCCCCDDDA"
    scores = chi_squared_by_shift(column, alphabet, frequencies)
    assert min(range(4), key=scores.__getitem__) == 2


def test_refine_shifts_keeps_a_correct_key(models):
    cipher = cipher_for("en")
    ciphertext = cipher.encrypt(PLAINTEXTS["en"], keyword="LEMON").final_text
    shifts = [cipher.alphabet.index(c) for c in "LEMON"]

    assert refine_shifts(ciphertext, shifts, models["en"]) == shifts


def test_refine_shifts_repairs_a_wrong_column(models):
    cipher = cipher_for("en")
    ciphertext = cipher.encrypt(PLAINTEXTS["en"], keyword="LEMON").final_text
    shifts = [cipher.alphabet.index(c) for c in "LEMON"]

    assert refine_shifts(ciphertext, [shifts[0], 0, *shifts[2:]], models["en"]) == shifts
