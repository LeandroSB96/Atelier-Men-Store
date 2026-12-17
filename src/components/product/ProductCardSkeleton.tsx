const ProductCardSkeleton = () => (
  <div className="animate-pulse rounded-2xl border border-border bg-card overflow-hidden" aria-hidden="true">
    <div className="aspect-[4/5] bg-muted" />
    <div className="space-y-3 p-4">
      <div className="h-4 w-2/3 rounded bg-muted" />
      <div className="h-4 w-1/2 rounded bg-muted" />
      <div className="h-4 w-1/3 rounded bg-muted" />
    </div>
  </div>
);

export default ProductCardSkeleton;