import { LoaderCircle } from "lucide-react";
import { Card } from "@/components/ui/card";

export function AssessmentLoadingState({
  label = "Memuat data evaluasi dari basis data...",
}: {
  label?: string;
}) {
  return (
    <div aria-live="polite" className="space-y-6" role="status">
      <div className="space-y-2">
        <div className="h-4 w-40 animate-pulse rounded-md bg-muted-background" />
        <div className="h-8 w-72 animate-pulse rounded-lg bg-muted-background" />
        <div className="h-4 w-full max-w-xl animate-pulse rounded-md bg-muted-background" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[1, 2, 3, 4].map((index) => (
          <Card className="space-y-2" key={index}>
            <div className="h-4 w-28 animate-pulse rounded bg-muted-background" />
            <div className="h-8 w-16 animate-pulse rounded bg-muted-background" />
          </Card>
        ))}
      </div>

      <Card className="flex min-h-60 items-center justify-center gap-3 text-sm text-muted-foreground">
        <LoaderCircle aria-hidden="true" className="size-5 animate-spin" />
        {label}
      </Card>
    </div>
  );
}
