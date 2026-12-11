from collections import Counter
from pathlib import Path

import joblib
import numpy as np

from src.preprocess import preprocess_text

LABEL_MAP = {
    0: "Negative",
    1: "Neutral",
    2: "Positive",
}


def get_linear_coefficients(model) -> np.ndarray:
    """Extract linear weights from a model or average them across calibrated folds."""
    if hasattr(model, "coef_"):
        return model.coef_
    if hasattr(model, "calibrated_classifiers_"):
        return np.mean(
            [clf.estimator.coef_ for clf in model.calibrated_classifiers_], axis=0
        )
    raise ValueError("Model does not expose linear coefficients.")


class SentimentPredictor:
    """Load saved TF-IDF vectorizer and sentiment model for single and batch inference."""

    def __init__(self, models_dir: Path | None = None) -> None:
        base_dir = Path(__file__).resolve().parent.parent
        target_dir = models_dir or (base_dir / "models")

        self.vectorizer = joblib.load(target_dir / "tfidf.joblib")
        self.model = joblib.load(target_dir / "best_model.joblib")
        self.feature_names = self.vectorizer.get_feature_names_out()
        self.coef_matrix = get_linear_coefficients(self.model)

    def predict_one(self, text: str, top_k: int = 5) -> dict:
        """Predict sentiment, probabilities, preprocessing trace, and top keywords."""
        trace = preprocess_text(text, return_trace=True)
        features = self.vectorizer.transform([trace["processed"]])

        pred_id = int(self.model.predict(features)[0])
        probs = self.model.predict_proba(features)[0]
        probabilities = {
            LABEL_MAP[i]: round(float(probs[i]) * 100, 2)
            for i in range(len(LABEL_MAP))
        }

        scores = features.toarray()[0] * self.coef_matrix[pred_id]
        top_indices = scores.argsort()[::-1][:top_k]
        top_keywords = [
            {"word": str(self.feature_names[i]), "score": round(float(scores[i]), 4)}
            for i in top_indices
            if scores[i] > 0
        ]

        return {
            "prediction": LABEL_MAP[pred_id],
            "confidence": probabilities[LABEL_MAP[pred_id]],
            "probabilities": probabilities,
            "trace": trace,
            "top_keywords": top_keywords,
        }

    def predict_batch(self, texts: list[str], top_n_words: int = 10) -> dict:
        """Predict sentiment for a list of texts and compute summary analytics."""
        processed_texts = [preprocess_text(t) for t in texts]
        features = self.vectorizer.transform(processed_texts)

        pred_ids = self.model.predict(features)
        probs = self.model.predict_proba(features)

        results = []
        label_counts = Counter({name: 0 for name in LABEL_MAP.values()})
        negative_word_counts: Counter = Counter()

        for raw_text, proc_text, pred_id, prob_row in zip(
            texts, processed_texts, pred_ids, probs
        ):
            label_name = LABEL_MAP[int(pred_id)]
            confidence = round(float(prob_row.max()) * 100, 2)
            label_counts[label_name] += 1

            if label_name == "Negative":
                negative_word_counts.update(proc_text.split())

            results.append({
                "text": raw_text,
                "processed": proc_text,
                "prediction": label_name,
                "confidence": confidence,
            })

        total = len(results)
        summary = {
            label: {
                "count": count,
                "percentage": round(count / total * 100, 2) if total > 0 else 0.0,
            }
            for label, count in label_counts.items()
        }

        top_negative_words = [
            {"word": word, "count": count}
            for word, count in negative_word_counts.most_common(top_n_words)
        ]

        return {
            "total": total,
            "summary": summary,
            "top_negative_words": top_negative_words,
            "results": results,
        }
