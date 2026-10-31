export default function PortalLoading() {
  return (
    <div className="animate-pulse" aria-busy="true" aria-label="Loading content">
      <div className="h-4 w-28 rounded bg-line" />
      <div className="mt-3 h-9 w-2/3 rounded bg-line" />
      <div className="mt-3 h-4 w-1/2 rounded bg-line" />
      <div className="mt-10 grid gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-24 rounded-lg border border-line bg-white" />
        ))}
      </div>
      <div className="mt-8 h-40 rounded-lg border border-line bg-white" />
    </div>
  );
}
