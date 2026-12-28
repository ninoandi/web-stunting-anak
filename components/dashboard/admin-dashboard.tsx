import {
  Activity,
  ArrowRight,
  BookOpen,
  ShieldCheck,
  Users,
} from "lucide-react";
import { ActivityChart } from "@/components/dashboard/activity-chart";
import { ActivityFeed } from "@/components/dashboard/activity-feed";
import {
  ContentLinkCard,
  DashboardActionLink,
  MetricRow,
  SectionHeading,
  StatGrid,
} from "@/components/dashboard/dashboard-widgets";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import type { AdminDashboardData } from "@/types/dashboard";

export function AdminDashboard({ data }: { data: AdminDashboardData }) {
  const { userDistribution, totalUsers } = data;

  return (
    <div className="space-y-8">
      <PageHeader
        action={
          <DashboardActionLink href="/manajemen-pengguna">
            <Users aria-hidden="true" className="size-4" />
            Kelola pengguna
          </DashboardActionLink>
        }
        description="Pantau aktivitas akademik, konten, dan penggunaan platform dalam satu ringkasan."
        eyebrow="Ringkasan sistem"
        title="Dashboard Admin"
      />

      <StatGrid stats={data.stats} />

      <section
        aria-label="Analitik penggunaan"
        className="grid gap-6 xl:grid-cols-[minmax(0,1.55fr)_minmax(18rem,1fr)]"
      >
        <Card>
          <SectionHeading
            description="Perbandingan aktivitas yang tercatat pada platform."
            title="Aktivitas pengguna"
          />
          <ActivityChart chartActivity={data.chartActivity} />
        </Card>

        <Card>
          <SectionHeading
            description="Komposisi akun berdasarkan peran pengguna."
            title="Distribusi pengguna"
          />
          <div
            aria-label="Distribusi akun pengguna"
            className="flex h-3 overflow-hidden rounded-full bg-muted-background"
            role="img"
          >
            {userDistribution.map((group) => (
              <span
                className={group.tone}
                key={group.label}
                style={{
                  width: `${totalUsers > 0 ? (group.count / totalUsers) * 100 : 0}%`,
                }}
              />
            ))}
          </div>
          <ul className="mt-5 space-y-4">
            {userDistribution.map((group) => (
              <li
                className="flex items-center justify-between gap-3"
                key={group.label}
              >
                <span className="flex items-center gap-2.5 text-sm text-foreground">
                  <span
                    aria-hidden="true"
                    className={`size-2.5 rounded-full ${group.tone}`}
                  />
                  {group.label}
                </span>
                <span className="text-sm font-semibold text-foreground">
                  {new Intl.NumberFormat("id-ID").format(group.count)}
                  <span className="ml-2 font-normal text-muted-foreground">
                    (
                    {new Intl.NumberFormat("id-ID", {
                      maximumFractionDigits: 1,
                      minimumFractionDigits: 1,
                    }).format(
                      totalUsers > 0 ? (group.count / totalUsers) * 100 : 0,
                    )}
                    %)
                  </span>
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-5 border-t border-border pt-4 text-xs leading-5 text-muted-foreground">
            Distribusi akun dihitung dari data pengguna di database.
          </p>
        </Card>
      </section>

      <section
        aria-label="Aktivitas dan ringkasan sistem"
        className="grid gap-6 xl:grid-cols-[minmax(0,1.3fr)_minmax(18rem,1fr)]"
      >
        <Card>
          <SectionHeading
            description="Perubahan terbaru di area pembelajaran dan pengelolaan."
            title="Aktivitas terbaru"
          />
          <ActivityFeed items={data.activities} />
        </Card>

        <Card>
          <SectionHeading
            description="Ikhtisar singkat kondisi aktivitas platform."
            title="Ringkasan sistem"
          />
          <div className="divide-y divide-border">
            {data.systemSummary.map((item) => (
              <MetricRow
                description={item.description}
                key={item.label}
                label={item.label}
                value={new Intl.NumberFormat("id-ID").format(item.value)}
              />
            ))}
          </div>
          <div className="mt-5 flex items-start gap-3 rounded-xl bg-tertiary/10 p-4">
            <ShieldCheck
              aria-hidden="true"
              className="mt-0.5 size-5 shrink-0 text-teal-800"
            />
            <div>
              <p className="text-sm font-semibold text-foreground">
                Data terkini
              </p>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">
                Ringkasan diperbarui berdasarkan data yang tersimpan di
                database.
              </p>
            </div>
          </div>
        </Card>
      </section>

      <section aria-label="Konten terbaru" className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-primary">Pustaka StuntEdu</p>
            <h2 className="mt-1 font-heading text-xl font-bold text-foreground">
              Konten terbaru
            </h2>
          </div>
          <DashboardActionLink href="/learning-material">
            Jelajahi konten
            <ArrowRight aria-hidden="true" className="size-4" />
          </DashboardActionLink>
        </div>
        <div className="grid gap-6 xl:grid-cols-2">
          <Card>
            <SectionHeading
              actionLabel="Semua materi"
              description="Materi yang baru tersedia untuk pembelajaran."
              href="/learning-material"
              title="Learning Material"
            />
            <div className="grid gap-3 md:grid-cols-2">
              {data.latestMaterials.map((item) => (
                <ContentLinkCard item={item} key={item.id} />
              ))}
            </div>
          </Card>
          <Card>
            <SectionHeading
              actionLabel="Semua studi kasus"
              description="Kasus akademik untuk latihan analisis."
              href="/case-studies"
              title="Case Based Learning"
            />
            <div className="grid gap-3 md:grid-cols-2">
              {data.latestCaseStudies.map((item) => (
                <ContentLinkCard item={item} key={item.id} />
              ))}
            </div>
          </Card>
        </div>
      </section>

      <Card className="flex flex-col gap-4 bg-primary/5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Activity aria-hidden="true" className="size-5" />
          </span>
          <div>
            <Badge tone="primary">Admin</Badge>
            <p className="mt-2 text-sm leading-5 text-muted-foreground">
              Kelola akun dan pastikan konten pembelajaran tetap terbarui.
            </p>
          </div>
        </div>
        <DashboardActionLink href="/learning-material">
          Buka Learning Material
          <BookOpen aria-hidden="true" className="size-4" />
        </DashboardActionLink>
      </Card>
    </div>
  );
}
