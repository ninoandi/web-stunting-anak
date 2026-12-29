import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  ClipboardCheck,
  MessageCircle,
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
import type { MahasiswaDashboardData } from "@/types/dashboard";

export function MahasiswaDashboard({
  data,
}: {
  data: MahasiswaDashboardData;
}) {
  const progress = data.progress;

  return (
    <div className="space-y-8">
      <PageHeader
        action={
          <DashboardActionLink href="/learning-material">
            <BookOpen aria-hidden="true" className="size-4" />
            Lanjutkan belajar
          </DashboardActionLink>
        }
        description="Pantau hasil evaluasi dan temukan aktivitas belajar berikutnya."
        eyebrow="Ruang belajar"
        title="Dashboard Mahasiswa"
      />

      <StatGrid stats={data.stats} />

      <Card className="overflow-hidden bg-gradient-to-br from-primary/5 via-card to-secondary/5">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(16rem,0.8fr)] lg:items-center">
          <div>
            <Badge tone="primary">Evaluasi pembelajaran</Badge>
            <h2 className="mt-3 font-heading text-xl font-bold text-foreground">
              Pantau progres evaluasi Anda
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
              Progres dihitung dari evaluasi terbit yang sudah pernah Anda
              kerjakan.
            </p>
            <div className="mt-6">
              <ProgressBar
                label={`${progress.completed} dari ${progress.total} evaluasi dikerjakan`}
                percent={progress.percent}
              />
            </div>
          </div>
          <div className="rounded-2xl border border-border bg-card/80 p-5">
            <div className="flex items-start gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-secondary/10 text-secondary">
                <ClipboardCheck aria-hidden="true" className="size-5" />
              </span>
              <div>
                <p className="text-xs font-medium text-muted-foreground">
                  Evaluasi berikutnya
                </p>
                <p className="mt-1 font-semibold text-foreground">
                  {progress.nextTopic}
                </p>
                <DashboardActionLink href="/my-assessment">
                  Buka evaluasi
                  <ArrowRight aria-hidden="true" className="size-4" />
                </DashboardActionLink>
              </div>
            </div>
          </div>
        </div>
      </Card>

      <section
        aria-label="Materi dan studi kasus"
        className="grid gap-6 xl:grid-cols-2"
      >
        <Card>
          <SectionHeading
            actionLabel="Semua materi"
            description="Materi yang baru diterbitkan atau diperbarui."
            href="/learning-material"
            title="Materi pembelajaran terbaru"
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
            description="Rekomendasi untuk melatih analisis dan refleksi."
            href="/case-studies"
            title="Studi kasus direkomendasikan"
          />
          <div className="grid gap-3 md:grid-cols-2">
            {data.recommendedCases.map((item) => (
              <ContentLinkCard item={item} key={item.id} />
            ))}
          </div>
        </Card>
      </section>

      <section
        aria-label="Evaluasi dan diskusi"
        className="grid gap-6 xl:grid-cols-2"
      >
        <Card>
          <SectionHeading
            actionLabel="Buka My Assessment"
            description="Evaluasi terbit yang belum pernah Anda kerjakan."
            href="/my-assessment"
            title="Evaluasi belum dikerjakan"
          />
          <ul className="space-y-3">
            {data.pendingAssessments.map((assessment) => (
              <li key={assessment.id}>
                <Link
                  className="group flex items-start gap-3 rounded-xl border border-border p-4 transition-colors hover:border-primary/40 hover:bg-primary/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  href={assessment.href}
                >
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-secondary/10 text-secondary">
                    <ClipboardCheck
                      aria-hidden="true"
                      className="size-5"
                    />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-foreground group-hover:text-primary">
                      {assessment.title}
                    </span>
                    <span className="mt-1 block text-xs text-muted-foreground">
                      {assessment.detail}
                    </span>
                  </span>
                  <ArrowRight
                    aria-hidden="true"
                    className="mt-1 size-4 shrink-0 text-neutral"
                  />
                </Link>
              </li>
            ))}
          </ul>
          {data.pendingAssessments.length === 0 ? (
            <p className="rounded-xl bg-muted-background p-4 text-sm text-muted-foreground">
              Tidak ada evaluasi tertunda saat ini.
            </p>
          ) : null}
        </Card>

        <Card>
          <SectionHeading
            actionLabel="Lihat seluruh diskusi"
            description="Ikuti percakapan dan berbagi refleksi dengan teman."
            href="/discussion-room"
            title="Diskusi terbaru"
          />
          <DiscussionList
            href="/discussion-room"
            items={data.recentDiscussions}
          />
          <div className="mt-5 flex items-center gap-3 rounded-xl bg-muted-background p-3.5">
            <MessageCircle
              aria-hidden="true"
              className="size-5 shrink-0 text-primary"
            />
            <p className="text-xs leading-5 text-muted-foreground">
              Diskusi akademik membantu saling belajar dan bertukar perspektif.
            </p>
          </div>
        </Card>
      </section>

      <section
        aria-label="Riwayat aktivitas"
        className="grid gap-6 xl:grid-cols-[minmax(0,1.2fr)_minmax(18rem,0.8fr)]"
      >
        <Card>
          <SectionHeading
            description="Jejak kegiatan belajar terbaru."
            title="Riwayat aktivitas"
          />
          <ActivityFeed
            initialLimit={3}
            items={data.activities}
          />
        </Card>

        <Card>
          <SectionHeading
            actionLabel="Mulai skrining"
            description="Riwayat skrining edukatif yang tersimpan di akun Anda."
            href="/stunting-screening"
            title="Aktivitas skrining"
          />
          <ul className="space-y-4">
            {data.screeningHistory.map((item) => (
              <li className="flex items-start gap-3" key={item.id}>
                <span className="mt-1 size-2.5 shrink-0 rounded-full bg-tertiary" />
                <div>
                  <p className="text-sm font-medium text-foreground">
                    {item.title}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {item.date}
                  </p>
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-5 rounded-xl bg-secondary/5 p-3.5 text-xs leading-5 text-muted-foreground">
            Skrining merupakan latihan edukasi awal dan bukan diagnosis medis.
          </p>
        </Card>
      </section>
    </div>
  );
}
