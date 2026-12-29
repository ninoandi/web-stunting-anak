import { PageHeader } from "@/components/ui/page-header";
import { ProfileForm } from "@/components/settings/profile-form";
import { requireCurrentUser } from "@/lib/auth/current-user";

export const instant = false;

export default async function ProfileSettingsPage() {
  const user = await requireCurrentUser();

  return (
    <div className="mx-auto grid w-full max-w-5xl gap-6">
      <PageHeader
        description="Perbarui informasi akun dan keamanan profil Anda."
        eyebrow="Pengaturan"
        title="Profil"
      />
      <ProfileForm
        email={user.email}
        initials={user.initials}
        name={user.name}
        roleLabel={user.roleLabel}
      />
    </div>
  );
}
