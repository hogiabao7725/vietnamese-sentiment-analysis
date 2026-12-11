export type SentimentLabel = "Positive" | "Neutral" | "Negative";

export interface HealthResponse {
  status: string;
}

export interface KeywordScore {
  word: string;
  score: number;
}

export interface TraceInfo {
  original: string;
  normalized: string;
  tokenized: string;
  processed: string;
}

export interface SinglePredictResponse {
  prediction: SentimentLabel;
  confidence: number;
  probabilities: Record<SentimentLabel, number>;
  trace: TraceInfo;
  top_keywords: KeywordScore[];
}

export interface LabelSummary {
  count: number;
  percentage: number;
}

export interface NegativeWordCount {
  word: string;
  count: number;
}

export interface BatchResultItem {
  text: string;
  processed: string;
  prediction: SentimentLabel;
  confidence: number;
}

export interface BatchPredictResponse {
  total: number;
  summary: Record<SentimentLabel, LabelSummary>;
  top_negative_words: NegativeWordCount[];
  results: BatchResultItem[];
}
