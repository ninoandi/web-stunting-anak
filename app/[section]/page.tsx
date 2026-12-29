import { Suspense } from "react";
import { Card } from "@/components/ui/card";
import { notFound } from "next/navigation";
import { enforceRouteAccess } from "@/lib/auth/current-user";
import {
  getNavigationItemByHref,
  getNavigationSections,
} from "@/lib/mock-data/navigation";

const DEDICATED_ROUTE_SECTIONS = new Set([
  "manajemen-pengguna",
  "learning-material",
  "case-studies",
  "stunting-screening",
  "screening-monitoring",
  "discussion",
  "discussion-room",
  "family-empowerment",
  "learning-assessment",
  "assessment-management",
  "student-evaluation",
  "my-assessment",
  "pengaturan",
]);

export function generateStaticParams() {
  return getNavigationSections()
    .filter((section) => !DEDICATED_ROUTE_SECTIONS.has(section))
    .map((section) => ({ section }));
}

async function SectionContent({
  params,
}: Pick<PageProps<"/[section]">, "params">) {
  const { section } = await params;
  if (DEDICATED_ROUTE_SECTIONS.has(section)) {
    notFound();
  }

  const navigationItem = getNavigationItemByHref(`/${section}`);

  if (!navigationItem) {
    notFound();
  }

  await enforceRouteAccess(`/${section}`);

  return (
    <Card className="border-dashed py-10 text-center shadow-none">
      <p className="font-heading text-lg font-semibold text-foreground">
        {navigationItem.label}
      </p>
      <p className="mt-2 text-sm text-muted-foreground">
        Area ini disiapkan untuk tahap pengembangan fitur berikutnya.
      </p>
    </Card>
  );
}

export default function SectionPage({
  params,
}: PageProps<"/[section]">) {
  return (
    <Suspense
      fallback={
        <Card className="border-dashed py-10 text-center shadow-none">
          <p className="text-sm text-muted-foreground">Memuat halaman...</p>
        </Card>
      }
    >
      <SectionContent params={params} />
    </Suspense>
  );
}
