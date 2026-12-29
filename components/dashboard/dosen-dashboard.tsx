import {
  ArrowRight,
  ClipboardCheck,
  MessageCircle,
  Stethoscope,
} from "lucide-react";
import { ActivityFeed } from "@/components/dashboard/activity-feed";
import {
  ContentLinkCard,
  DashboardActionLink,
  DiscussionList,
  ProgressBar,
  SectionHeading,
  StatGrid,
} from "@/components/dashboard/dashboard-widgets";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import type { DosenDashboardData } from "@/types/dashboard";

export function DosenDashboard({ data }: { data: DosenDashboardData }) {
  const evaluationTotal = data.evaluationSummary.reduce(
    (total, result) => total + result.count,
    0,
  );

  return (
    <div className="space-y-8">
      <PageHeader
        action={
          <DashboardActionLink href="/assessment-management">
            <ClipboardCheck aria-hidden="true" className="size-4" />
            Kelola evaluasi
          </DashboardActionLink>
        }
        description="Kelola pembelajaran sekaligus ikuti perkembangan dan kebutuhan pendampingan mahasiswa."
        eyebrow="Ruang pengajar"
        title="Dashboard Dosen"
      />

      <StatGrid stats={data.stats} />

      <section
        aria-label="Pemantauan mahasiswa"
        className="grid gap-6 xl:grid-cols-[minmax(0,1.3fr)_minmax(18rem,1fr)]"
      >
        <Card>
          <SectionHeading
            actionLabel="Lihat pemantauan"
            description="Catatan aktivitas kelas untuk tinjauan akademik."
            href="/screening-monitoring"
            title="Aktivitas skrining terbaru"
          />
          <p className="mb-4 rounded-xl bg-secondary/5 px-3.5 py-3 text-xs leading-5 text-muted-foreground">
            Data hanya untuk latihan edukasi dan bukan diagnosis medis.
          </p>
          <ul className="divide-y divide-border">
            {data.recentScreenings.map((item) => (
              <li
                className="flex flex-col gap-3 py-4 first:pt-0 sm:flex-row sm:items-center sm:justify-between"
                key={item.id}
              >
                <div className="flex min-w-0 items-start gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Stethoscope aria-hidden="true" className="size-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="font-medium text-foreground">{item.student}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {item.group} · {item.date}
                    </p>
                  </div>
                </div>
                <Badge tone={item.tone}>{item.status}</Badge>
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <SectionHeading
            actionLabel="Tinjau mahasiswa"
            description="Mahasiswa yang mungkin memerlukan tindak lanjut."
            href="/student-evaluation"
            title="Perlu perhatian"
          />
          {data.studentsNeedingAttention.length > 0 ? (
            <ActivityFeed
              initialLimit={data.studentsNeedingAttention.length}
              items={data.studentsNeedingAttention.map((item) => ({
                id: item.id,
                title: item.name,
                detail: `${item.group} · ${item.reason}`,
                time: "Tindak lanjut",
                icon: "users",
                href: "/student-evaluation",
              }))}
            />
          ) : (
            <p className="rounded-xl bg-muted-background p-4 text-sm text-muted-foreground">
              Tidak ada catatan skrining yang menunggu tindak lanjut.
            </p>
          )}
          <div className="mt-5 flex items-start gap-3 rounded-xl bg-amber-50 p-4">
            <span className="mt-0.5 size-2 shrink-0 rounded-full bg-amber-500" />
            <p className="text-xs leading-5 text-amber-900">
              Gunakan informasi ini sebagai pengingat akademik, bukan penilaian
              terhadap kondisi pribadi mahasiswa.
            </p>
          </div>
        </Card>
      </section>

      <section
        aria-label="Diskusi dan evaluasi"
        className="grid gap-6 xl:grid-cols-2"
      >
        <Card>
          <SectionHeading
            actionLabel="Buka ruang diskusi"
            description="Percakapan terbaru di ruang belajar."
            href="/discussion-room"
            title="Diskusi terbaru"
          />
          <DiscussionList
            href="/discussion-room"
            items={data.discussions}
          />
        </Card>

        <Card>
          <SectionHeading
            actionLabel="Lihat evaluasi"
            description="Jumlah percobaan evaluasi mahasiswa bimbingan."
            href="/student-evaluation"
            title="Rekap evaluasi mahasiswa"
          />
          <div className="space-y-5">
            {data.evaluationSummary.map((item) => (
              <ProgressBar
                key={item.label}
                label={`${item.label} · ${item.count}`}
                percent={
                  evaluationTotal > 0
                    ? Math.round((item.count / evaluationTotal) * 100)
                    : 0
                }
              />
            ))}
          </div>
          <p className="mt-5 border-t border-border pt-4 text-xs text-muted-foreground">
            Rekap dihitung dari hasil evaluasi mahasiswa bimbingan yang
            tersimpan.
          </p>
        </Card>
      </section>

      <Card>
        <SectionHeading
          actionLabel="Semua materi"
          description="Materi yang dapat digunakan untuk aktivitas belajar berikutnya."
          href="/learning-material"
          title="Materi pembelajaran terbaru"
        />
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {data.latestMaterials.map((item) => (
            <ContentLinkCard item={item} key={item.id} />
          ))}
        </div>
      </Card>

      <Card className="flex flex-col gap-4 bg-secondary/5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-secondary/10 text-secondary">
            <MessageCircle aria-hidden="true" className="size-5" />
          </span>
          <div>
            <h2 className="font-heading font-semibold text-foreground">
              Teruskan pendampingan belajar
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Tinjau diskusi atau evaluasi yang membutuhkan tindak lanjut.
            </p>
          </div>
        </div>
        <DashboardActionLink href="/student-evaluation">
          Student Evaluation
          <ArrowRight aria-hidden="true" className="size-4" />
        </DashboardActionLink>
      </Card>
    </div>
  );
}
