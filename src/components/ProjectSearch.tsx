"use client";

interface ProjectSearchProps {
  query: string;
  onChange: (query: string) => void;
}

export function ProjectSearch({ query, onChange }: ProjectSearchProps) {
  return (
    <div className="relative mb-6">
      <input
        id="project-search"
        type="search"
        aria-label="Search projects by title, description, or stack"
        placeholder="Search by title, description, or stack…"
        value={query}
        onChange={(e) => onChange(e.target.value)}
        className={[
          "w-full bg-surface border border-border text-ink",
          "placeholder:text-muted",
          "rounded-[var(--radius-control)]",
          "px-3 py-2 text-sm leading-snug",
          "transition-colors duration-[var(--dur-fast)]",
          "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
        ].join(" ")}
      />
      {query.length > 0 && (
        <button
          id="project-search-clear"
          type="button"
          aria-label="Clear search"
          onClick={() => onChange("")}
          className={[
            "absolute right-2 top-1/2 -translate-y-1/2",
            "px-2 py-0.5 text-xs text-muted",
            "border border-border rounded-[var(--radius-control)]",
            "cursor-pointer",
            "hover:text-ink hover:border-accent",
            "transition-colors duration-[var(--dur-fast)]",
            "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
          ].join(" ")}
        >
          Clear
        </button>
      )}
    </div>
  );
}
