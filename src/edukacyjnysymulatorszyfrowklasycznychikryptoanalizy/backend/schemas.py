from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field

from ..core import DEFAULT_LANGUAGE
from ..core.analysis.vigenere_break import (
    DEFAULT_MAX_KEY_LENGTH,
    MIN_LETTERS_PER_COLUMN,
)
from .types import (
    MAX_BRUTE_FORCE_TEXT_LENGTH,
    MAX_VIGENERE_KEY_LENGTH,
    AlphabetIndex,
    CipherMode,
    InputText,
    Keyword,
    LanguageCode,
    PlayfairKeyword,
    Shift,
)


class Schema(BaseModel):
    model_config = ConfigDict(from_attributes=True, frozen=True)


# --- Shared ---


class ModifiedCharDetails(Schema):
    is_modified: Literal[True]
    original_index: AlphabetIndex
    shift_applied: AlphabetIndex = Field(description="Effective shift after normalization modulo the alphabet length.")
    new_index: AlphabetIndex
    formula: str = Field(description="Human-readable modular arithmetic, e.g. '(0 + 3) mod 32 = 3'.")


class UnmodifiedCharDetails(Schema):
    is_modified: Literal[False]
    reason: str


class CipherStepSchema(Schema):
    index: int = Field(ge=0, description="Position of the character in the input text.")
    input_char: str
    output_char: str
    description: str


class LanguageInfo(Schema):
    code: str
    name: str = Field(description="Language name in that language, e.g. 'Polski'.")
    alphabet: str
    alphabet_len: int = Field(gt=0)


class LanguagesResponse(Schema):
    default: str
    languages: list[LanguageInfo]


class CipherInfo(Schema):
    cipher_type: Literal["Caesar", "Vigenere", "Playfair"]
    alphabet: str
    alphabet_len: int = Field(gt=0)


class CiphersResponse(Schema):
    language: str = Field(description="Language used for the Caesar and Vigenere alphabets.")
    ciphers: list[CipherInfo]


# --- Caesar ---


class CaesarRequest(Schema):
    model_config = ConfigDict(extra="forbid")

    text: InputText
    shift: Shift
    language: LanguageCode = DEFAULT_LANGUAGE


CaesarCharDetails = Annotated[ModifiedCharDetails | UnmodifiedCharDetails, Field(discriminator="is_modified")]


class CaesarStepSchema(CipherStepSchema):
    operation_details: CaesarCharDetails


class CaesarMetadata(Schema):
    cipher_type: Literal["Caesar"]
    mode: CipherMode
    shift: int = Field(description="Shift exactly as requested, before normalization.")
    alphabet_len: int = Field(gt=0)


class CaesarResponse(Schema):
    final_text: str
    steps: list[CaesarStepSchema]
    metadata: CaesarMetadata


class CaesarBruteForceRequest(Schema):
    model_config = ConfigDict(extra="forbid")

    text: str = Field(
        min_length=1,
        description=(
            f"Ciphertext to break. Texts longer than {MAX_BRUTE_FORCE_TEXT_LENGTH} characters "
            "are rejected with 413 Payload Too Large."
        ),
        examples=["ŹCLPH"],
    )
    language: LanguageCode = DEFAULT_LANGUAGE


class CaesarBruteForceCandidate(Schema):
    shift: int = Field(gt=0, description="Shift used to decrypt the ciphertext.")
    text: str = Field(description="Ciphertext decrypted with this shift.")
    probability: float = Field(
        ge=0,
        le=1,
        description="Probability that this is the plaintext, according to the NLTK-trained model of the language.",
    )


class CaesarBruteForceResponse(Schema):
    candidates: list[CaesarBruteForceCandidate] = Field(
        description=(
            "One candidate per non-trivial shift (1 to alphabet_len - 1), most probable first. "
            "Their probabilities plus 'not_caesar_probability' sum to 1."
        )
    )
    not_caesar_probability: float = Field(
        ge=0,
        le=1,
        description=(
            "Probability that no shift yields natural language, i.e. the text is not a Caesar ciphertext "
            "(e.g. Vigenère, Playfair or random letters). It competes with the shifts in the same softmax, "
            "scored as if every symbol were drawn uniformly at random."
        ),
    )
    language: str
    alphabet_len: int = Field(gt=0)


# --- Vigenère ---


class VigenereRequest(Schema):
    model_config = ConfigDict(extra="forbid")

    text: InputText
    keyword: Keyword
    language: LanguageCode = DEFAULT_LANGUAGE


class VigenereModifiedCharDetails(ModifiedCharDetails):
    key_char: str = Field(description="Keyword letter that determined the shift for this character.")


VigenereCharDetails = Annotated[
    VigenereModifiedCharDetails | UnmodifiedCharDetails, Field(discriminator="is_modified")
]


class VigenereStepSchema(CipherStepSchema):
    operation_details: VigenereCharDetails


class VigenereMetadata(Schema):
    cipher_type: Literal["Vigenere"]
    mode: CipherMode
    keyword: str = Field(description="Keyword after normalization: uppercased, characters outside the alphabet removed.")


class VigenereResponse(Schema):
    final_text: str
    steps: list[VigenereStepSchema]
    metadata: VigenereMetadata


class VigenereBreakRequest(Schema):
    model_config = ConfigDict(extra="forbid")

    text: str = Field(
        min_length=1,
        description=(
            f"Ciphertext to break. Texts longer than {MAX_BRUTE_FORCE_TEXT_LENGTH} characters "
            "are rejected with 413 Payload Too Large."
        ),
        examples=["Ćfjeattcp ćźa tkńce łkćj bgrg hńkgpz cjdrćo"],
    )
    language: LanguageCode = DEFAULT_LANGUAGE
    max_key_length: int = Field(
        default=DEFAULT_MAX_KEY_LENGTH,
        ge=1,
        le=MAX_VIGENERE_KEY_LENGTH,
        description="Longest key length to try. It is also capped at the number of letters in the ciphertext.",
    )


class VigenereKeyLengthScore(Schema):
    key_length: int = Field(gt=0)
    average_ioc: float = Field(
        ge=0,
        le=1,
        description=(
            "Mean Index of Coincidence of the ciphertext columns for this key length. Close to 'expected_ioc' "
            "for the right key length and its multiples, close to 'random_ioc' otherwise."
        ),
    )
    kasiski_votes: int = Field(
        ge=0, description="Number of distances between repeated trigrams that are divisible by this key length."
    )


class VigenereColumn(Schema):
    index: int = Field(ge=0, description="Column number, i.e. the position of its letter in the key.")
    letters: str = Field(description="Ciphertext letters of the column (positions index, index + L, ...), uppercase.")
    shift: AlphabetIndex = Field(description="Shift chosen for the column, i.e. the alphabet index of 'key_letter'.")
    key_letter: str
    frequency_shift: AlphabetIndex = Field(
        description=(
            "Shift with the lowest chi-squared, i.e. the frequency analysis result. It differs from 'shift' "
            "when the language model found a shift that makes the whole plaintext more natural."
        )
    )
    chi_squared: list[float] = Field(
        description=(
            "Chi-squared distance from the language letter frequencies for every shift, indexed by shift. "
            "Lower is closer."
        )
    )


class VigenereBreakCandidate(Schema):
    key_length: int = Field(gt=0)
    key: str
    text: str = Field(description="Ciphertext decrypted with 'key'.")
    probability: float = Field(
        ge=0,
        le=1,
        description="Probability that this is the plaintext, according to the NLTK-trained model of the language.",
    )
    columns: list[VigenereColumn] = Field(description="Frequency analysis of each column, in key order.")


class VigenereBreakResponse(Schema):
    key_lengths: list[VigenereKeyLengthScore] = Field(description="One entry per tried key length, shortest first.")
    candidates: list[VigenereBreakCandidate] = Field(
        description=(
            "Best key found for each tried key length, most probable first. Their probabilities plus "
            "'not_vigenere_probability' sum to 1."
        )
    )
    not_vigenere_probability: float = Field(
        ge=0,
        le=1,
        description=(
            "Probability that no key yields natural language, i.e. the text is not a Vigenère ciphertext "
            "(e.g. Playfair or random letters), scored as if every symbol were drawn uniformly at random."
        ),
    )
    expected_ioc: float = Field(ge=0, le=1, description="Index of Coincidence of the language.")
    random_ioc: float = Field(ge=0, le=1, description="Index of Coincidence of uniformly random letters.")
    letter_count: int = Field(gt=0, description="Number of ciphertext letters from the language alphabet.")
    reliable: bool = Field(
        description=(
            f"False when the most probable key leaves fewer than {MIN_LETTERS_PER_COLUMN} letters per column, "
            "too few for a dependable frequency attack."
        )
    )
    language: str
    alphabet_len: int = Field(gt=0)


# --- Playfair ---

PLAYFAIR_GRID_CELLS = 25


class PlayfairRequest(Schema):
    model_config = ConfigDict(extra="forbid")

    text: InputText
    keyword: PlayfairKeyword = ""


GridPosition = Annotated[
    list[Annotated[int, Field(ge=0, le=4)]],
    Field(min_length=2, max_length=2, description="'[row, column]' in the 5x5 grid."),
]


class PlayfairDigramDetails(Schema):
    is_modified: Literal[True]
    rule_applied: Literal["Wiersz", "Kolumna", "Prostokąt"] = Field(
        description="Playfair rule used for the digram: same row, same column or rectangle."
    )
    pos1: GridPosition
    pos2: GridPosition


class PlayfairStepSchema(CipherStepSchema):
    input_char: str = Field(min_length=2, max_length=2, description="Input digram.")
    output_char: str = Field(min_length=2, max_length=2, description="Output digram.")
    operation_details: PlayfairDigramDetails


class PlayfairMetadata(Schema):
    cipher_type: Literal["Playfair"]
    mode: CipherMode
    keyword: str = Field(description="Keyword after normalization: uppercased, 'J' merged into 'I', non A-Z removed.")
    matrix_1d: list[str] = Field(
        min_length=PLAYFAIR_GRID_CELLS,
        max_length=PLAYFAIR_GRID_CELLS,
        description="The 5x5 grid flattened row by row.",
    )


class PlayfairResponse(Schema):
    final_text: str = Field(description="Letters only, uppercase, without spaces or punctuation.")
    steps: list[PlayfairStepSchema]
    metadata: PlayfairMetadata
