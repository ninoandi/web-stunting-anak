import { LoaderCircle } from "lucide-react";
import { Card } from "@/components/ui/card";

export function DiscussionLoadingState() {
  return (
    <div aria-live="polite" className="space-y-6" role="status">
      <div className="space-y-2">
        <div className="h-4 w-44 animate-pulse rounded-md bg-muted-background" />
        <div className="h-8 w-72 animate-pulse rounded-lg bg-muted-background" />
        <div className="h-4 w-full max-w-xl animate-pulse rounded-md bg-muted-background" />
      </div>

      <div className="grid gap-4 lg:grid-cols-[340px_minmax(0,1fr)]">
        <Card className="space-y-3">
          <div className="h-10 w-full animate-pulse rounded-xl bg-muted-background" />
          <div className="h-20 w-full animate-pulse rounded-xl bg-muted-background" />
          <div className="h-20 w-full animate-pulse rounded-xl bg-muted-background" />
          <div className="h-20 w-full animate-pulse rounded-xl bg-muted-background" />
        </Card>

        <Card className="flex min-h-[460px] items-center justify-center gap-3 text-sm text-muted-foreground">
          <LoaderCircle aria-hidden="true" className="size-5 animate-spin" />
          Memuat ruang diskusi dari basis data...
        </Card>
      </div>
    </div>
  );
}
