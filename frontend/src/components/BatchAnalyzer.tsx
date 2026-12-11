import { useMemo, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Download, Loader2, Search, Upload } from "lucide-react";

import { predictBatch } from "../api/sentiment";
import { LABEL_ORDER, LABEL_THEME } from "../constants/sentiment";
import type { BatchPredictResponse, SentimentLabel } from "../types/sentiment";

type FilterOption = "All" | SentimentLabel;

const SAMPLE_ROWS = [
  "Thầy giảng bài rất dễ hiểu, nhiệt tình với sinh viên.",
  "Giảng hơi nhanh, bài tập quá nhiều và khó.",
  "Môn học này bình thường, điểm danh đầy đủ.",
  "Tài liệu không đầy đủ, chưa có ví dụ minh họa.",
  "Cô chấm điểm công bằng, luôn hỗ trợ sinh viên.",
  "Phòng học nóng, máy chiếu bị mờ khó nhìn.",
];

const SAMPLE_CSV = ["text", ...SAMPLE_ROWS.map((row) => `"${row}"`)].join("\n");

function downloadCsv(content: string, fileName: string) {
  const blob = new Blob(["\uFEFF" + content], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}

function toCsvField(value: string) {
  return `"${value.replace(/"/g, '""')}"`;
}

export function BatchAnalyzer() {
  const [fileName, setFileName] = useState("");
  const [filter, setFilter] = useState<FilterOption>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [isDragging, setIsDragging] = useState(false);

  const mutation = useMutation({ mutationFn: predictBatch });
  const data = mutation.data;

  const runBatch = (file: File, displayName: string) => {
    setFileName(displayName);
    setFilter("All");
    setSearchQuery("");
    mutation.mutate(file);
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) runBatch(file, file.name);
    event.target.value = "";
  };

  const handleDragOver = (event: React.DragEvent) => {
    event.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (event: React.DragEvent) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) runBatch(file, file.name);
  };

  const handleLoadSample = () => {
    const sampleFile = new File([SAMPLE_CSV], "sample_reviews.csv", {
      type: "text/csv",
    });
    runBatch(sampleFile, "sample_reviews.csv");
  };

  const handleExport = () => {
    if (!data) return;
    const rows = data.results.map((row) =>
      [
        toCsvField(row.text),
        toCsvField(row.processed),
        row.prediction,
        row.confidence,
      ].join(",")
    );
    downloadCsv(
      ["text,processed,prediction,confidence", ...rows].join("\n"),
      "sentiment_predictions.csv"
    );
  };

  const filteredResults = useMemo(() => {
    if (!data) return [];
    const query = searchQuery.trim().toLowerCase();
    return data.results.filter((row) => {
      const matchesLabel = filter === "All" || row.prediction === filter;
      const matchesQuery =
        !query || row.text.toLowerCase().includes(query);
      return matchesLabel && matchesQuery;
    });
  }, [data, filter, searchQuery]);

  return (
    <div className="flex flex-col gap-6">
      {/* Upload Section */}
      <section className="rounded-xl border border-stone-200 bg-white shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 px-6 py-3.5">
          <h2 className="text-[15px] font-semibold text-stone-800">
            Batch CSV upload
          </h2>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => downloadCsv(SAMPLE_CSV, "sample_reviews.csv")}
              className="rounded-lg border border-stone-200 px-4 py-2 text-sm font-medium text-stone-600 transition-colors hover:bg-stone-50 hover:text-stone-800"
            >
              Download template
            </button>
            <button
              type="button"
              onClick={handleLoadSample}
              disabled={mutation.isPending}
              className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-teal-800 disabled:bg-stone-300"
            >
              Load sample data
            </button>
          </div>
        </div>

        <div className="grid gap-6 p-6 lg:grid-cols-12">
          <label
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`flex cursor-pointer items-center gap-4 rounded-xl border-2 border-dashed px-6 py-7 transition-colors lg:col-span-8 ${
              isDragging
                ? "border-teal-600 bg-teal-50/60"
                : "border-stone-300 bg-stone-50/70 hover:border-teal-600 hover:bg-teal-50/30"
            }`}
          >
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-stone-200 bg-white">
              {mutation.isPending ? (
                <Loader2 className="h-5 w-5 animate-spin text-teal-700" />
              ) : (
                <Upload className="h-5 w-5 text-stone-500" />
              )}
            </div>
            <div>
              <div className="text-[15px] font-semibold text-stone-800">
                {mutation.isPending
                  ? "Analyzing CSV file..."
                  : fileName || "Drop a .csv file here, or click to choose"}
              </div>
              <div className="mt-1 text-sm text-stone-500">
                UTF-8 encoded CSV, one Vietnamese comment per row
              </div>
            </div>
            <input
              type="file"
              accept=".csv"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>

          <div className="text-sm text-stone-600 lg:col-span-4">
            <p className="font-semibold text-stone-800">Expected column format</p>
            <p className="mt-1 leading-relaxed">
              Auto-detects <code className="font-mono text-stone-800">text</code>,{" "}
              <code className="font-mono text-stone-800">comment</code>, or{" "}
              <code className="font-mono text-stone-800">review</code> (falls back to
              the first column).
            </p>
            <pre className="mt-3 overflow-x-auto rounded-lg border border-stone-200 bg-stone-50 px-3.5 py-2.5 font-mono text-[13px] leading-relaxed text-stone-700">
{`text
"Thầy giảng bài rất dễ hiểu..."
"Bài tập quá nhiều và khó..."`}
            </pre>
          </div>
        </div>

        {mutation.isError && (
          <p className="border-t border-rose-100 bg-rose-50 px-6 py-3.5 text-sm text-rose-800">
            {(mutation.error as Error).message}
          </p>
        )}
      </section>

      {data ? (
        <>
          <SummaryStrip data={data} />

          <div className="grid gap-6 lg:grid-cols-12">
            <section className="rounded-xl border border-stone-200 bg-white shadow-2xs lg:col-span-8">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 px-6 py-3">
                <div className="flex flex-wrap items-center gap-1">
                  {(["All", ...LABEL_ORDER] as FilterOption[]).map((option) => {
                    const count =
                      option === "All"
                        ? data.total
                        : data.summary[option].count;
                    return (
                      <button
                        key={option}
                        type="button"
                        onClick={() => setFilter(option)}
                        className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                          filter === option
                            ? "bg-stone-800 text-white"
                            : "text-stone-600 hover:bg-stone-100 hover:text-stone-800"
                        }`}
                      >
                        {option}{" "}
                        <span className="ml-0.5 font-mono text-xs tabular-nums opacity-75">
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-2">
                  <div className="relative">
                    <Search className="pointer-events-none absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2 text-stone-400" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Filter text..."
                      className="w-36 rounded-lg border border-stone-200 bg-stone-50 py-1.5 pr-3 pl-8 text-sm text-stone-800 placeholder:text-stone-400 focus:border-teal-600 focus:bg-white focus:outline-none sm:w-44"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleExport}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 px-3 py-1.5 text-sm font-medium text-stone-700 transition-colors hover:bg-stone-50"
                  >
                    <Download className="h-4 w-4" />
                    Export CSV
                  </button>
                </div>
              </div>

              <div className="max-h-[520px] overflow-y-auto">
                <table className="w-full text-left">
                  <thead className="sticky top-0 border-b border-stone-100 bg-stone-50 text-sm text-stone-500">
                    <tr>
                      <th className="w-14 px-6 py-3 font-medium">#</th>
                      <th className="px-4 py-3 font-medium">Review</th>
                      <th className="px-4 py-3 font-medium">Sentiment</th>
                      <th className="px-6 py-3 text-right font-medium">
                        Confidence
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {filteredResults.map((row, index) => (
                      <tr
                        key={`${index}-${row.text}`}
                        className="align-top transition-colors hover:bg-stone-50/70"
                      >
                        <td className="px-6 py-3.5 font-mono text-[13px] tabular-nums text-stone-400">
                          {index + 1}
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="text-[15px] leading-snug text-stone-800">
                            {row.text}
                          </div>
                          <div className="mt-1 text-[13px] text-stone-400">
                            {row.processed}
                          </div>
                        </td>
                        <td
                          className={`whitespace-nowrap px-4 py-3.5 text-[15px] font-semibold ${
                            LABEL_THEME[row.prediction].text
                          }`}
                        >
                          {row.prediction}
                        </td>
                        <td className="whitespace-nowrap px-6 py-3.5 text-right font-mono text-sm tabular-nums text-stone-700">
                          {row.confidence}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <NegativeWordsCard data={data} />
          </div>
        </>
      ) : (
        <section className="overflow-hidden rounded-xl border border-dashed border-stone-300 bg-white">
          <div className="grid grid-cols-2 divide-stone-100 border-b border-stone-100 sm:grid-cols-4 sm:divide-x">
            {["Total reviews", "Positive", "Neutral", "Negative"].map(
              (label) => (
                <div key={label} className="px-6 py-4">
                  <div className="text-sm text-stone-400">{label}</div>
                  <div className="mt-1 font-mono text-[28px] text-stone-300">
                    —
                  </div>
                </div>
              )
            )}
          </div>

          <table className="w-full text-left">
            <thead className="border-b border-stone-100 bg-stone-50/80 text-[13px] text-stone-400">
              <tr>
                <th className="w-14 px-6 py-3 font-medium">#</th>
                <th className="px-4 py-3 font-medium">Review</th>
                <th className="px-4 py-3 font-medium">Sentiment</th>
                <th className="px-6 py-3 text-right font-medium">Confidence</th>
              </tr>
            </thead>
          </table>

          <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <p className="text-[15px] text-stone-500">
              No batch loaded yet. Drop a CSV file above or preview with sample
              reviews.
            </p>
            <button
              type="button"
              onClick={handleLoadSample}
              className="mt-4 rounded-lg border border-stone-200 bg-stone-50 px-4 py-2 text-sm font-medium text-stone-700 transition-colors hover:border-teal-600 hover:bg-teal-50 hover:text-teal-800"
            >
              Load 6 sample reviews
            </button>
          </div>
        </section>
      )}
    </div>
  );
}

function SummaryStrip({ data }: { data: BatchPredictResponse }) {
  return (
    <section className="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-2xs">
      <div className="grid grid-cols-2 divide-stone-100 sm:grid-cols-4 sm:divide-x">
        <div className="px-6 py-5">
          <div className="text-sm text-stone-500">Total reviews</div>
          <div className="mt-1 text-[28px] font-bold tabular-nums text-stone-800">
            {data.total}
          </div>
        </div>
        {LABEL_ORDER.map((label) => (
          <div key={label} className="px-6 py-5">
            <div className="text-sm text-stone-500">{label}</div>
            <div className="mt-1 flex items-baseline gap-2.5">
              <span
                className={`text-[28px] font-bold tabular-nums ${LABEL_THEME[label].text}`}
              >
                {data.summary[label].percentage}%
              </span>
              <span className="text-sm tabular-nums text-stone-400">
                ({data.summary[label].count})
              </span>
            </div>
          </div>
        ))}
      </div>
      <div className="flex h-2.5 overflow-hidden bg-stone-100">
        {LABEL_ORDER.map((label) => (
          <div
            key={label}
            className={`${LABEL_THEME[label].bar} transition-all`}
            style={{ width: `${data.summary[label].percentage}%` }}
          />
        ))}
      </div>
    </section>
  );
}

function NegativeWordsCard({ data }: { data: BatchPredictResponse }) {
  const maxCount = data.top_negative_words[0]?.count || 1;

  return (
    <section className="rounded-xl border border-stone-200 bg-white shadow-2xs lg:col-span-4">
      <div className="border-b border-stone-100 px-6 py-3.5">
        <h3 className="text-[15px] font-semibold text-stone-800">
          Frequent words in negative reviews
        </h3>
      </div>
      {data.top_negative_words.length > 0 ? (
        <ul className="space-y-3.5 px-6 py-5">
          {data.top_negative_words.map((item) => (
            <li key={item.word}>
              <div className="flex justify-between text-sm">
                <span className="font-medium text-stone-800">{item.word}</span>
                <span className="font-mono tabular-nums text-stone-500">
                  {item.count}
                </span>
              </div>
              <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-stone-100">
                <div
                  className="h-full rounded-full bg-rose-500"
                  style={{ width: `${(item.count / maxCount) * 100}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="px-6 py-5 text-sm text-stone-500">
          No negative reviews found in this batch.
        </p>
      )}
    </section>
  );
}
