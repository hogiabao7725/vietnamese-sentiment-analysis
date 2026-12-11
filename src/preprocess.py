import re
import unicodedata
from pyvi import ViTokenizer

NEGATION_WORDS = {
    "không", "chẳng", "chả", "chưa", "đừng", "chớ", "khỏi", "ít",
}

VIETNAMESE_STOPWORDS = {
    # Conjunctions & prepositions
    "và", "của", "là", "có", "thì", "mà", "ở", "tại", "về", "cho", "với",
    "để", "từ", "trong", "trên", "dưới", "ra", "vào", "lên", "xuống",
    "như", "vì", "nên", "do", "bởi", "nếu", "khi", "lúc", "sau", "trước",

    # Determiners & aspect particles
    "các", "những", "cái", "này", "kia", "đó", "nào", "đây", "ấy",
    "đã", "đang", "sẽ", "cũng", "vẫn", "còn", "lại", "nữa", "thêm", "chỉ",
    "vài", "mọi",

    # Pronouns
    "họ", "mình", "tôi", "bạn", "em", "anh", "chị", "nó", "ta", "chúng",
} - NEGATION_WORDS

MODERN_TONE_MAP = {
    "oà": "òa", "oá": "óa", "oả": "ỏa", "oã": "õa", "oạ": "ọa",
    "oè": "òe", "oé": "óe", "oẻ": "ỏe", "oẽ": "õe", "oẹ": "ọe",
    "uỳ": "ùy", "uý": "úy", "uỷ": "ủy", "uỹ": "ũy", "uỵ": "ụy",
}
TONE_PATTERN = re.compile("|".join(re.escape(k) for k in MODERN_TONE_MAP))

URL_PATTERN = re.compile(r"https?://\S+|www\.\S+")
HTML_PATTERN = re.compile(r"<[^>]+>")
NON_LETTER_PATTERN = re.compile(r"[^a-zA-ZÀ-ỹ\s]")
WHITESPACE_PATTERN = re.compile(r"\s+")


def preprocess_text(text: str, return_trace: bool = False):
    """Clean, normalize, tokenize, and remove stopwords from Vietnamese text."""
    if not isinstance(text, str):
        text = ""

    normalized = unicodedata.normalize("NFC", text)
    normalized = HTML_PATTERN.sub(" ", normalized)
    normalized = URL_PATTERN.sub(" ", normalized)
    normalized = normalized.lower()
    normalized = TONE_PATTERN.sub(lambda m: MODERN_TONE_MAP[m.group(0)], normalized)
    normalized = NON_LETTER_PATTERN.sub(" ", normalized)
    normalized = WHITESPACE_PATTERN.sub(" ", normalized).strip()

    tokenized = ViTokenizer.tokenize(normalized)
    filtered = [tok for tok in tokenized.split() if tok not in VIETNAMESE_STOPWORDS]
    processed = " ".join(filtered)

    if return_trace:
        return {
            "original": text,
            "normalized": normalized,
            "tokenized": tokenized,
            "processed": processed,
        }
    return processed
