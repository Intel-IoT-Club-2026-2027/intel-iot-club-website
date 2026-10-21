import type { ReactNode } from "react";

/** CSS handles the transition; closed content is hidden and cannot receive focus. */
export function DisclosurePanel({
  id, open, labelledBy, children,
}: {
  id: string;
  open: boolean;
  labelledBy?: string;
  children: ReactNode;
}) {
  return (
    <div
      id={id}
      role={labelledBy ? "region" : undefined}
      aria-labelledby={labelledBy}
      aria-hidden={!open}
      inert={!open}
      data-open={open}
      className="disclosure-panel"
    >
      <div className="min-h-0 overflow-hidden">{children}</div>
    </div>
  );
}
