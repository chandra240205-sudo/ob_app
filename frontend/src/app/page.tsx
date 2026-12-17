import { redirect } from "next/navigation";
import { getHomePathByRole, getSessionUser } from "@backend/lib/auth";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login");
  }
  if (user.must_change) {
    redirect("/ganti-password");
  }
  redirect(getHomePathByRole(user.peran));
}
