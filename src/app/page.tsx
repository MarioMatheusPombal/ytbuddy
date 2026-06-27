import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";

export default async function RootPage() {
  try {
    const canal = await prisma.canalConfig.findFirst();
    if (canal?.configurado) {
      redirect("/dashboard");
    } else {
      redirect("/setup");
    }
  } catch {
    redirect("/setup");
  }
}
