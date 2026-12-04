from enum import StrEnum
from typing import Annotated

from pydantic import Field

from ..core import DEFAULT_LANGUAGE, LANGUAGES

MAX_TEXT_LENGTH = 10_000
MAX_SHIFT_MAGNITUDE = 1_000
MAX_KEYWORD_LENGTH = 1_000
# Brute force decrypts the text once per possible shift, so its input is capped lower than 'MAX_TEXT_LENGTH'.
MAX_BRUTE_FORCE_TEXT_LENGTH = 5_000
# The Vigenère attack tries every key length up to this, so it bounds the work per request.
MAX_VIGENERE_KEY_LENGTH = 50


class CipherMode(StrEnum):
    ENCRYPT = "encrypt"
    DECRYPT = "decrypt"


InputText = Annotated[
    str,
    Field(
        max_length=MAX_TEXT_LENGTH,
        description="Text to process. Characters outside the cipher alphabet are kept unchanged.",
        examples=["Tekst do api"],
    ),
]

Shift = Annotated[
    int,
    Field(
        ge=-MAX_SHIFT_MAGNITUDE,
        le=MAX_SHIFT_MAGNITUDE,
        description="Number of positions to shift. Negative and out-of-range values are reduced modulo the alphabet length.",
        examples=[3],
    ),
]

AlphabetIndex = Annotated[int, Field(ge=0, description="Zero-based position in the cipher alphabet.")]

Keyword = Annotated[
    str,
    Field(
        min_length=1,
        max_length=MAX_KEYWORD_LENGTH,
        description="Cipher key. Characters outside the cipher alphabet are ignored; at least one must belong to it.",
        examples=["KLUCZ"],
    ),
]

PlayfairKeyword = Annotated[
    str,
    Field(
        max_length=MAX_KEYWORD_LENGTH,
        description=(
            "Key used to build the 5x5 grid. 'J' is treated as 'I' and characters outside A-Z are ignored; "
            "an empty key yields the plain alphabetical grid."
        ),
        examples=["PLAYFAIR"],
    ),
]

LanguageCode = Annotated[
    str,
    Field(
        description=(
            "Language whose alphabet the cipher uses. Unsupported codes are rejected with 400 Bad Request; "
            "see 'GET /api/v1/languages'."
        ),
        json_schema_extra={"enum": list(LANGUAGES)},
        examples=[DEFAULT_LANGUAGE],
    ),
]
