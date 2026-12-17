import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getHomePathByRole, getSessionUser } from "@backend/lib/auth";
import { RegisterClient } from "@/components/auth/RegisterClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Daftar Akun",
};

export default async function RegisterPage() {
  const user = await getSessionUser();
  if (user) {
    redirect(getHomePathByRole(user.peran));
  }
  return <RegisterClient />;
}
