import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getHomePathByRole, getSessionUser } from "@backend/lib/auth";
import { LoginClient } from "@/components/auth/LoginClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Masuk",
};

export default async function LoginPage() {
  const user = await getSessionUser();
  if (user) {
    redirect(user.must_change ? "/ganti-password" : getHomePathByRole(user.peran));
  }
  return <LoginClient />;
}
