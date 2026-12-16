// Shared token-based card treatment: an opacity-only border highlight on hover/focus.
export const hoverCardClass =
  "relative overflow-hidden rounded-xl border bg-card text-card-foreground before:pointer-events-none before:absolute before:inset-0 before:rounded-[inherit] before:ring-1 before:ring-inset before:ring-ring before:opacity-0 before:transition-opacity before:duration-300 hover:before:opacity-100 focus-within:before:opacity-100";
