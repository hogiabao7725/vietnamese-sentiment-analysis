from pathlib import Path
import pandas as pd

def merge_split(split_dir: Path, output_csv: Path) -> pd.DataFrame:
    """Merge sents.txt and sentiments.txt from a split directory into a single CSV file."""
    sents_path = split_dir / "sents.txt"
    labels_path = split_dir / "sentiments.txt"

    with open(sents_path, "r", encoding="utf-8") as f:
        sentences = [line.strip() for line in f]

    with open(labels_path, "r", encoding="utf-8") as f:
        labels = [int(line.strip()) for line in f]

    if len(sentences) != len(labels):
        raise ValueError(
            f"Mismatch between sentences ({len(sentences)}) and labels ({len(labels)}) in {split_dir}"
        )

    df = pd.DataFrame({"text": sentences, "label": labels})

    output_csv.parent.mkdir(parents=True, exist_ok=True)
    df.to_csv(output_csv, index=False, encoding="utf-8")
    return df


def main() -> None:
    """Merge raw UIT-VSFC train and test text files into CSV files under data/raw/."""
    base_dir = Path(__file__).resolve().parent.parent.parent
    raw_dir = base_dir / "data" / "raw"

    for split in ("train", "test"):
        df = merge_split(raw_dir / split, raw_dir / f"{split}.csv")
        print(f"Merged {split}: {df.shape} -> {raw_dir / f'{split}.csv'}")


if __name__ == "__main__":
    main()
