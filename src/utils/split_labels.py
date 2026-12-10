from pathlib import Path
import pandas as pd


def split_by_label(input_csv: Path, output_dir: Path) -> None:
    """Split processed training data into separate CSV files by sentiment label for inspection."""
    df = pd.read_csv(input_csv)
    output_dir.mkdir(parents=True, exist_ok=True)

    for label_name, group in df.groupby("label_name"):
        out_path = output_dir / f"{label_name.lower()}.csv"
        group.to_csv(out_path, index=False, encoding="utf-8")
        print(f"Saved {len(group)} rows -> {out_path}")


def main() -> None:
    """Export negative.csv, neutral.csv, and positive.csv from data/processed/train.csv."""
    project_root = Path(__file__).resolve().parent.parent.parent
    input_csv = project_root / "data" / "processed" / "train.csv"
    output_dir = project_root / "data" / "inspect"
    split_by_label(input_csv, output_dir)


if __name__ == "__main__":
    main()
