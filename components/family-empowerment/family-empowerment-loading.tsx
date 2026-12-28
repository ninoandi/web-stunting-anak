import { Card } from "@/components/ui/card";

export function FamilyEmpowermentLoadingState() {
  return (
    <div
      aria-busy="true"
      aria-live="polite"
      className="space-y-6"
      role="status"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2.5">
          <div className="h-4 w-36 animate-pulse rounded-md bg-muted-background" />
          <div className="h-8 w-80 max-w-full animate-pulse rounded-xl bg-muted-background" />
          <div className="h-4 w-96 max-w-full animate-pulse rounded-md bg-muted-background" />
        </div>
        <div className="h-10 w-52 animate-pulse rounded-xl bg-muted-background" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[1, 2, 3, 4].map((slot) => (
          <Card className="space-y-3" key={slot}>
            <div className="h-4 w-32 animate-pulse rounded-md bg-muted-background" />
            <div className="h-7 w-20 animate-pulse rounded-lg bg-muted-background" />
            <div className="h-3.5 w-40 animate-pulse rounded-md bg-muted-background" />
          </Card>
        ))}
      </div>

      <div className="flex flex-wrap gap-2 border-b border-border pb-3">
        <div className="h-10 w-56 animate-pulse rounded-xl bg-muted-background" />
        <div className="h-10 w-64 animate-pulse rounded-xl bg-muted-background" />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {[1, 2, 3, 4].map((slot) => (
          <Card className="space-y-4" key={slot}>
            <div className="flex items-center justify-between gap-3">
              <div className="h-6 w-28 animate-pulse rounded-full bg-muted-background" />
              <div className="h-4 w-24 animate-pulse rounded-md bg-muted-background" />
            </div>
            <div className="h-6 w-3/4 animate-pulse rounded-lg bg-muted-background" />
            <div className="h-16 w-full animate-pulse rounded-xl bg-muted-background" />
            <div className="h-9 w-36 animate-pulse rounded-xl bg-muted-background" />
          </Card>
        ))}
      </div>
    </div>
  );
}
