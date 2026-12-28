export default function UserManagementLoading() {
  return (
    <div
      aria-label="Memuat manajemen pengguna"
      className="animate-pulse space-y-6"
      role="status"
    >
      <div className="h-24 rounded-2xl bg-muted-background" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div className="h-28 rounded-2xl bg-muted-background" key={index} />
        ))}
      </div>
      <div className="h-28 rounded-2xl bg-muted-background" />
      <div className="h-96 rounded-2xl bg-muted-background" />
      <span className="sr-only">Memuat daftar pengguna dari server...</span>
    </div>
  );
}
