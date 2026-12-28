import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/current-user";
import { getRoleDashboardPath } from "@/lib/auth/route-access";

async function HomeRedirect(): Promise<never> {
  const user = await getCurrentUser();
  redirect(user ? getRoleDashboardPath(user.role) : "/login");
}

export default function Home() {
  return (
    <Suspense fallback={null}>
      <HomeRedirect />
    </Suspense>
  );
}
