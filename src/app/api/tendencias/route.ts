import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(req: NextRequest) {
  const fonte = req.nextUrl.searchParams.get("fonte");
  const limit = Number(req.nextUrl.searchParams.get("limit") ?? "20");

  const tendencias = await prisma.tendencia.findMany({
    where: fonte ? { fonte } : undefined,
    orderBy: [{ interesse: "desc" }, { criadoEm: "desc" }],
    take: limit,
  });

  return NextResponse.json(tendencias);
}
