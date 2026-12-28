export default function CaseStudiesLoading() {
  return (
    <div
      aria-label="Memuat studi kasus"
      className="animate-pulse space-y-7"
      role="status"
    >
      <div className="h-24 rounded-2xl bg-muted-background" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 3 }, (_, index) => (
          <div
            className="h-28 rounded-2xl bg-muted-background"
            key={index}
          />
        ))}
      </div>
      <div className="h-40 rounded-2xl bg-muted-background" />
      <div className="grid gap-4 lg:grid-cols-2">
        {Array.from({ length: 4 }, (_, index) => (
          <div
            className="h-52 rounded-2xl bg-muted-background"
            key={index}
          />
        ))}
      </div>
      <span className="sr-only">Memuat daftar studi kasus...</span>
    </div>
  );
}
