// A red, bold "Live" with a slowly pulsing dot: the data comes straight from UCI's current
// Schedule of Classes (refreshed nightly).
export function LiveTag({ term, className = "" }: { term?: string | null; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 font-bold text-red-600 ${className}`} title="Live from UCI's Schedule of Classes, updated nightly">
      <span aria-hidden className="live-dot size-2 rounded-full bg-red-600" />
      Live{term ? <span className="font-medium text-muted">· {term}</span> : null}
    </span>
  );
}
