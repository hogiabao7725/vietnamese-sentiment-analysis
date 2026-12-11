import type { SentimentLabel } from "../types/sentiment";

export const LABEL_ORDER: SentimentLabel[] = ["Positive", "Neutral", "Negative"];

export const LABEL_THEME: Record<
  SentimentLabel,
  { text: string; bar: string; soft: string }
> = {
  Positive: {
    text: "text-emerald-700",
    bar: "bg-emerald-600",
    soft: "border-emerald-200 bg-emerald-50 text-emerald-800",
  },
  Neutral: {
    text: "text-amber-700",
    bar: "bg-amber-500",
    soft: "border-amber-200 bg-amber-50 text-amber-800",
  },
  Negative: {
    text: "text-rose-700",
    bar: "bg-rose-600",
    soft: "border-rose-200 bg-rose-50 text-rose-800",
  },
};
