import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { gerarCalendario } from "@/lib/calendarioStrategy";

export async function GET() {
  const postagens = await prisma.postagem.findMany({
    orderBy: { dataAlvo: "asc" },
    include: { roteiro: { select: { titulo: true, status: true } } },
  });
  return NextResponse.json(postagens);
}

export async function POST() {
  const canal = await prisma.canalConfig.findFirst();
  if (!canal) return NextResponse.json({ error: "Canal não configurado" }, { status: 400 });

  const slots = gerarCalendario(canal.frequencia, canal.diasSemana, 8);

  const existentes = await prisma.postagem.findMany({
    where: { status: "planejado" },
    select: { dataAlvo: true },
  });
  const datasExistentes = new Set(existentes.map((p) => p.dataAlvo.toISOString().split("T")[0]));

  const novas = slots.filter(
    (s) => !datasExistentes.has(s.dataAlvo.toISOString().split("T")[0])
  );

  if (novas.length > 0) {
    await prisma.postagem.createMany({ data: novas });
  }

  return NextResponse.json({ criadas: novas.length });
}

export async function PUT(req: Request) {
  const body = await req.json();
  const { id, ...data } = body;
  const postagem = await prisma.postagem.update({ where: { id }, data });
  return NextResponse.json(postagem);
}

export async function DELETE(req: Request) {
  const { searchParams } = new URL(req.url);
  const id = Number(searchParams.get("id"));
  await prisma.postagem.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
