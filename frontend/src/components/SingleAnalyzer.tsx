import { useEffect, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";

import { predictSingle } from "../api/sentiment";
import { LABEL_ORDER, LABEL_THEME } from "../constants/sentiment";
import type { SinglePredictResponse } from "../types/sentiment";

const EXAMPLES = [
  {
    label: "Positive",
    text: "Thầy giảng bài rất dễ hiểu, nhiệt tình với sinh viên.",
  },
  {
    label: "Negative",
    text: "Giảng hơi nhanh, bài tập quá nhiều và khó.",
  },
  {
    label: "Negation",
    text: "Tài liệu không đầy đủ, chưa có ví dụ minh họa.",
  },
  {
    label: "Neutral",
    text: "Môn học này bình thường, điểm danh đầy đủ.",
  },
];

interface HistoryEntry {
  text: string;
  latencyMs: number;
  response: SinglePredictResponse;
}

interface SingleAnalyzerProps {
  isApiOnline: boolean;
}

export function SingleAnalyzer({ isApiOnline }: SingleAnalyzerProps) {
  const [text, setText] = useState(EXAMPLES[0].text);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [result, setResult] = useState<SinglePredictResponse | null>(null);
  const [latencyMs, setLatencyMs] = useState<number | null>(null);
  const hasAutoRun = useRef(false);

  const mutation = useMutation({
    mutationFn: async (inputText: string) => {
      const start = performance.now();
      const data = await predictSingle(inputText);
      return {
        data,
        elapsed: Math.max(1, Math.round(performance.now() - start)),
      };
    },
    onSuccess: ({ data, elapsed }, inputText) => {
      setResult(data);
      setLatencyMs(elapsed);
      setHistory((prev) =>
        [
          { text: inputText, latencyMs: elapsed, response: data },
          ...prev.filter((item) => item.text !== inputText),
        ].slice(0, 5)
      );
    },
  });

  useEffect(() => {
    if (isApiOnline && !hasAutoRun.current) {
      hasAutoRun.current = true;
      mutation.mutate(EXAMPLES[0].text);
    }
  }, [isApiOnline]);

  const runAnalysis = (input: string) => {
    const trimmed = input.trim();
    if (trimmed) mutation.mutate(trimmed);
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    runAnalysis(text);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
      event.preventDefault();
      runAnalysis(text);
    }
  };

  const handleExampleClick = (exampleText: string) => {
    setText(exampleText);
    runAnalysis(exampleText);
  };

  const handleHistoryClick = (entry: HistoryEntry) => {
    setText(entry.text);
    setResult(entry.response);
    setLatencyMs(entry.latencyMs);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Left Column: Input + Quick Examples + History */}
      <div className="flex flex-col gap-6 lg:col-span-5">
        <section className="rounded-xl border border-stone-200 bg-white shadow-2xs">
          <form onSubmit={handleSubmit}>
            <div className="flex items-center justify-between border-b border-stone-100 px-6 py-3.5">
              <label
                htmlFor="review-input"
                className="text-[15px] font-semibold text-stone-800"
              >
                Review text
              </label>
              <span className="font-mono text-[13px] tabular-nums text-stone-400">
                {text.length} chars
              </span>
            </div>

            <textarea
              id="review-input"
              rows={5}
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Type or paste a Vietnamese comment here..."
              className="block w-full resize-none border-0 px-6 py-4 text-base leading-relaxed text-stone-800 placeholder:text-stone-400 focus:outline-none"
            />

            <div className="flex items-center justify-between gap-3 border-t border-stone-100 bg-stone-50/50 px-6 py-3.5">
              <button
                type="button"
                onClick={() => setText("")}
                className="text-sm font-medium text-stone-500 transition-colors hover:text-stone-800"
              >
                Clear
              </button>
              <button
                type="submit"
                disabled={!text.trim() || mutation.isPending}
                className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-6 py-2.5 text-[15px] font-medium text-white transition-colors hover:bg-teal-800 disabled:cursor-not-allowed disabled:bg-stone-300"
              >
                {mutation.isPending && (
                  <Loader2 className="h-4 w-4 animate-spin" />
                )}
                {mutation.isPending ? "Analyzing..." : "Analyze"}
              </button>
            </div>
          </form>

          {mutation.isError && (
            <p className="border-t border-rose-100 bg-rose-50 px-6 py-3.5 text-sm text-rose-800">
              {(mutation.error as Error).message}
            </p>
          )}
        </section>

        <section className="rounded-xl border border-stone-200 bg-white shadow-2xs">
          <h2 className="border-b border-stone-100 px-6 py-3.5 text-[15px] font-semibold text-stone-800">
            Sample sentences
          </h2>
          <ul className="divide-y divide-stone-100">
            {EXAMPLES.map((example) => {
              const isSelected = text === example.text;
              return (
                <li key={example.label}>
                  <button
                    type="button"
                    onClick={() => handleExampleClick(example.text)}
                    className={`flex w-full items-baseline gap-4 px-6 py-3.5 text-left transition-colors hover:bg-stone-50 ${
                      isSelected ? "bg-teal-50/60" : ""
                    }`}
                  >
                    <span
                      className={`w-22 shrink-0 text-[13px] font-semibold ${
                        isSelected ? "text-teal-800" : "text-stone-500"
                      }`}
                    >
                      {example.label}
                    </span>
                    <span className="text-[15px] leading-snug text-stone-700">
                      {example.text}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        {history.length > 0 && (
          <section className="rounded-xl border border-stone-200 bg-white shadow-2xs">
            <div className="flex items-center justify-between border-b border-stone-100 px-6 py-3.5">
              <h2 className="text-[15px] font-semibold text-stone-800">
                Recent checks
              </h2>
              <span className="font-mono text-[13px] tabular-nums text-stone-400">
                {history.length}/5
              </span>
            </div>
            <ul className="divide-y divide-stone-100">
              {history.map((entry) => (
                <li key={entry.text}>
                  <button
                    type="button"
                    onClick={() => handleHistoryClick(entry)}
                    className="flex w-full items-center justify-between gap-4 px-6 py-3 text-left transition-colors hover:bg-stone-50"
                  >
                    <span className="truncate text-[15px] text-stone-700">
                      {entry.text}
                    </span>
                    <span
                      className={`shrink-0 text-sm font-semibold tabular-nums ${
                        LABEL_THEME[entry.response.prediction].text
                      }`}
                    >
                      {entry.response.prediction} · {entry.response.confidence}%
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      {/* Right Column: Result + Text Processing */}
      <div className="flex flex-col gap-6 lg:col-span-7">
        {result ? (
          <>
            <ResultCard result={result} latencyMs={latencyMs} />
            <ProcessingCard result={result} />
          </>
        ) : (
          <section className="flex min-h-96 flex-1 items-center justify-center rounded-xl border border-dashed border-stone-300 bg-white p-10 text-center">
            <p className="max-w-md text-[15px] leading-relaxed text-stone-500">
              Enter a Vietnamese review on the left or select a sample sentence
              to view its predicted sentiment and text processing steps.
            </p>
          </section>
        )}
      </div>
    </div>
  );
}

function ResultCard({
  result,
  latencyMs,
}: {
  result: SinglePredictResponse;
  latencyMs: number | null;
}) {
  const theme = LABEL_THEME[result.prediction];

  return (
    <section className="rounded-xl border border-stone-200 bg-white shadow-2xs">
      <div className="flex items-center justify-between border-b border-stone-100 px-6 py-3.5">
        <h2 className="text-[15px] font-semibold text-stone-800">Prediction</h2>
        {latencyMs !== null && (
          <span className="font-mono text-[13px] tabular-nums text-stone-400">
            {latencyMs} ms
          </span>
        )}
      </div>

      <div className="grid gap-8 px-6 py-6 sm:grid-cols-[minmax(180px,auto)_1fr] sm:items-center">
        <div>
          <div className={`text-[35px] font-bold tracking-tight sm:text-[42px] ${theme.text}`}>
            {result.prediction}
          </div>
          <div className="mt-2 text-[15px] text-stone-500">
            <span className="text-[17px] font-semibold tabular-nums text-stone-800">
              {result.confidence}%
            </span>{" "}
            confidence
          </div>
        </div>

        <div className="space-y-3.5">
          {LABEL_ORDER.map((label) => {
            const pct = result.probabilities[label] ?? 0;
            return (
              <div
                key={label}
                className="grid grid-cols-[84px_1fr_68px] items-center gap-3.5 text-sm"
              >
                <span className="font-medium text-stone-600">{label}</span>
                <div className="h-2.5 overflow-hidden rounded-full bg-stone-100">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${LABEL_THEME[label].bar}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className="text-right font-mono font-medium tabular-nums text-stone-700">
                  {pct}%
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="border-t border-stone-100 px-6 py-4">
        <h3 className="text-sm font-medium text-stone-500">
          Key words driving this prediction
        </h3>
        {result.top_keywords.length > 0 ? (
          <div className="mt-3 flex flex-wrap gap-2.5">
            {result.top_keywords.map((kw) => (
              <span
                key={kw.word}
                className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm font-medium ${theme.soft}`}
              >
                <span>{kw.word}</span>
                <span className="font-mono tabular-nums opacity-75">
                  +{kw.score.toFixed(2)}
                </span>
              </span>
            ))}
          </div>
        ) : (
          <p className="mt-2 text-sm text-stone-400">
            No matching keywords found in the vocabulary.
          </p>
        )}
      </div>
    </section>
  );
}

function TokenList({ text, highlightCompound }: { text: string; highlightCompound?: boolean }) {
  if (!text) return <span className="text-stone-400">—</span>;
  const tokens = text.split(" ").filter(Boolean);
  return (
    <div className="flex flex-wrap content-start items-center gap-1.5 self-center">
      {tokens.map((tok, idx) => {
        const isCompound = highlightCompound && tok.includes("_");
        return (
          <span
            key={`${idx}-${tok}`}
            className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[13px] font-medium leading-snug ${
              isCompound
                ? "border-teal-200 bg-teal-50/70 text-teal-900"
                : "border-stone-200 bg-stone-50 text-stone-700"
            }`}
          >
            {tok}
          </span>
        );
      })}
    </div>
  );
}

function ProcessingCard({ result }: { result: SinglePredictResponse }) {
  return (
    <section className="rounded-xl border border-stone-200 bg-white shadow-2xs">
      <h2 className="border-b border-stone-100 px-6 py-3.5 text-[15px] font-semibold text-stone-800">
        How the text was processed
      </h2>
      <ol className="divide-y divide-stone-100">
        <li className="grid gap-2 px-6 py-4 sm:grid-cols-[220px_1fr] sm:gap-6">
          <div className="flex gap-3">
            <span className="font-mono text-[13px] font-medium text-stone-400">01</span>
            <div>
              <div className="text-sm font-semibold text-stone-700">Original</div>
              <div className="text-[13px] text-stone-400">Raw sentence</div>
            </div>
          </div>
          <p className="text-[15px] leading-relaxed text-stone-800">
            {result.trace.original || "—"}
          </p>
        </li>

        <li className="grid gap-2 px-6 py-4 sm:grid-cols-[220px_1fr] sm:gap-6">
          <div className="flex gap-3">
            <span className="font-mono text-[13px] font-medium text-stone-400">02</span>
            <div>
              <div className="text-sm font-semibold text-stone-700">Normalized</div>
              <div className="text-[13px] text-stone-400">Lowercase & clean punctuation</div>
            </div>
          </div>
          <p className="text-[15px] leading-relaxed text-stone-800">
            {result.trace.normalized || "—"}
          </p>
        </li>

        <li className="grid gap-2 px-6 py-4 sm:grid-cols-[220px_1fr] sm:gap-6">
          <div className="flex gap-3">
            <span className="font-mono text-[13px] font-medium text-teal-700">03</span>
            <div>
              <div className="text-sm font-semibold text-stone-700">
                Word segmentation
              </div>
              <div className="text-[13px] text-stone-400">Compound words joined (_)</div>
            </div>
          </div>
          <TokenList text={result.trace.tokenized} highlightCompound />
        </li>

        <li className="grid gap-2 px-6 py-4 sm:grid-cols-[220px_1fr] sm:gap-6">
          <div className="flex gap-3">
            <span className="font-mono text-[13px] font-medium text-stone-400">04</span>
            <div>
              <div className="text-sm font-semibold text-stone-700">
                Stopwords filtered
              </div>
              <div className="text-[13px] text-stone-400">Negation words preserved</div>
            </div>
          </div>
          <TokenList text={result.trace.processed} highlightCompound />
        </li>
      </ol>
    </section>
  );
}
