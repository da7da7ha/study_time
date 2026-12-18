export function ProgressBar({ done, total }: { done: number; total: number }) {
  return (
    <div aria-hidden="true" className="h-1.5 w-full overflow-hidden rounded-full bg-node-off">
      <div className="h-full rounded-full bg-moss" style={{ width: `${total ? (100 * done) / total : 0}%` }} />
    </div>
  );
}
