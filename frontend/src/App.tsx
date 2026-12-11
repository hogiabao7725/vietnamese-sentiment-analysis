import { useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { checkHealth } from "./api/sentiment";
import { BatchAnalyzer } from "./components/BatchAnalyzer";
import { Header, type ActiveTab } from "./components/Header";
import { SingleAnalyzer } from "./components/SingleAnalyzer";

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("single");

  const healthQuery = useQuery({
    queryKey: ["api-health"],
    queryFn: checkHealth,
    retry: 1,
    refetchInterval: 30000,
  });

  return (
    <div className="flex min-h-screen flex-col bg-[#f5f5f4] text-stone-800">
      <Header activeTab={activeTab} onTabChange={setActiveTab} />

      {healthQuery.isError && (
        <div className="border-b border-rose-200 bg-rose-50 px-6 py-3 text-center text-[15px] text-rose-800">
          Cannot connect to backend at 127.0.0.1:8000. Run{" "}
          <code className="rounded bg-rose-100 px-1.5 py-0.5 font-mono text-sm">
            uvicorn src.api.main:app --reload
          </code>{" "}
          to start the server.
        </div>
      )}

      <main className="mx-auto w-full max-w-[1680px] flex-1 px-6 py-7 sm:px-8 xl:px-12">
        {activeTab === "single" ? (
          <SingleAnalyzer isApiOnline={healthQuery.isSuccess} />
        ) : (
          <BatchAnalyzer />
        )}
      </main>

      <footer className="mt-auto border-t border-stone-200/80 bg-white py-3.5 text-center text-[13px] text-stone-400">
        Vietnamese Sentiment Analysis · NLP Project
      </footer>
    </div>
  );
}
