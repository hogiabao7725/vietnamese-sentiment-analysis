export type ActiveTab = "single" | "batch";

const TABS: { id: ActiveTab; label: string }[] = [
  { id: "single", label: "Single Review" },
  { id: "batch", label: "Batch CSV" },
];

interface HeaderProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
}

export function Header({ activeTab, onTabChange }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-stone-200 bg-white">
      <div className="mx-auto flex h-16 w-full max-w-[1680px] items-center justify-between px-6 sm:px-8 xl:px-12">
        <span className="text-xl font-semibold tracking-tight text-stone-800">
          Vietnamese Sentiment Analyzer
        </span>

        <nav className="flex h-full items-stretch gap-2 sm:gap-6">
          {TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTabChange(tab.id)}
                className={`relative px-2 text-base font-medium transition-colors ${
                  isActive
                    ? "text-teal-800"
                    : "text-stone-500 hover:text-stone-800"
                }`}
              >
                {tab.label}
                {isActive && (
                  <span className="absolute inset-x-0 -bottom-px h-[2.5px] rounded-full bg-teal-700" />
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
