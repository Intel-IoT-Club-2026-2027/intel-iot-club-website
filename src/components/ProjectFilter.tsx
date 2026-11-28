"use client";

interface ProjectFilterProps {
  filters: string[];
  activeFilter: string;
  onChange: (filter: string) => void;
}

export function ProjectFilter({
  filters,
  activeFilter,
  onChange,
}: ProjectFilterProps) {
  return (
    <div
      role="group"
      aria-label="Filter projects by status"
      className="inline-flex flex-wrap gap-1.5 p-1.5 mb-8 bg-[var(--bg-card)] border border-[var(--border)] rounded-[var(--radius-sm)] shadow-[var(--shadow-card)]"
    >
      {filters.map((filter) => {
        const isActive = filter === activeFilter;
        return (
          <button
            key={filter}
            id={`filter-${filter}`}
            type="button"
            aria-pressed={isActive}
            onClick={() => onChange(filter)}
            className={[
              "px-3.5 py-1.5 text-sm font-medium cursor-pointer",
              "rounded-[var(--radius-sm)]",
              "transition-colors duration-200",
              "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]",
              isActive
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card-hover)]",
            ].join(" ")}
          >
            {filter.charAt(0).toUpperCase() + filter.slice(1)}
          </button>
        );
      })}
    </div>
  );
}
