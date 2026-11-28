export function AppFooter() {
  return (
    <footer className="mt-auto border-t border-border bg-surface px-4 py-4 text-xs text-muted sm:px-6">
      <div className="mx-auto flex max-w-7xl flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-0.5">
          <p className="font-medium text-foreground">
            Lemar Cimanga Mbuyamba{" "}
            <span className="font-mono text-primary">(mr22)</span> — Version 1
          </p>
          <p className="font-mono text-[11px] text-muted">
            jeanlemar132@gmail.com • +243 841563922 / +243818020069
          </p>
        </div>

        <div className="flex items-center gap-3 font-mono text-[11px] text-muted">
          <span>Version 1</span>
          <span>•</span>
          <span>2026</span>
        </div>
      </div>
    </footer>
  );
}