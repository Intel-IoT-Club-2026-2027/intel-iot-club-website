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
      className="flex flex-wrap gap-2 mb-8"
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
              "px-3 py-1 text-sm border cursor-pointer",
              "rounded-[var(--radius-control)]",
              "transition-colors duration-[var(--dur-fast)]",
              "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
              isActive
                ? "border-accent text-accent bg-accent-dim"
                : "border-border text-muted hover:text-ink hover:border-accent",
            ].join(" ")}
          >
            {filter.charAt(0).toUpperCase() + filter.slice(1)}
          </button>
        );
      })}
    </div>
  );
}
