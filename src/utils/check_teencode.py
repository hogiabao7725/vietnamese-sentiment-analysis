import re
import unicodedata
from pathlib import Path
import pandas as pd

BASE_VOWELS = set("aeiouy")
FOREIGN_CHARS = set("fjwz")

NON_ALPHA_PATTERN = re.compile(r"[^a-zA-ZđĐÀ-ỹ\s]")
REPEATED_CHAR_PATTERN = re.compile(r"(.)\1{2,}$")


def strip_accents(text: str) -> str:
    """Remove Vietnamese tone marks (e.g., 'á' -> 'a')."""
    normalized = unicodedata.normalize("NFD", text)
    return "".join(ch for ch in normalized if unicodedata.category(ch) != "Mn")


def is_suspected_teencode(word: str) -> bool:
    """Check if a word looks like teencode or an abbreviation."""
    if len(word) > 7:
        return False

    # Rule 1: Foreign characters ('f', 'j', 'w', 'z') - fast check before normalization
    if any(ch in FOREIGN_CHARS for ch in word):
        return True

    plain_word = strip_accents(word)

    # Rule 2: No vowel (e.g., 'dc', 'đc', 'gv', 'sv', 'trc')
    if not any(ch in BASE_VOWELS for ch in plain_word):
        return True

    # Rule 3: Repeated trailing characters (e.g., 'hayyy', 'okeee')
    if REPEATED_CHAR_PATTERN.search(plain_word):
        return True

    return False


def get_unique_words(csv_path: Path) -> set[str]:
    """Extract all unique lowercase words from the 'text' column."""
    df = pd.read_csv(csv_path, usecols=["text"])
    unique_words: set[str] = set()

    for sentence in df["text"].dropna():
        clean_sentence = NON_ALPHA_PATTERN.sub(" ", str(sentence).lower())
        unique_words.update(clean_sentence.split())

    return unique_words


def main() -> None:
    """Find and print unique suspected teencode words in train.csv and test.csv."""
    project_root = Path(__file__).resolve().parent.parent.parent
    raw_dir = project_root / "data" / "raw"

    unique_words: set[str] = set()
    for filename in ("train.csv", "test.csv"):
        unique_words.update(get_unique_words(raw_dir / filename))

    suspected_words = sorted(w for w in unique_words if is_suspected_teencode(w))

    print(f"Found {len(suspected_words)} suspected words:")
    print(suspected_words)


if __name__ == "__main__":
    main()
