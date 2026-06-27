import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { buildPromptRoteiro, buildPromptMiniaturas } from "@/lib/promptBuilder";

export async function GET() {
  const roteiros = await prisma.roteiro.findMany({
    orderBy: { criadoEm: "desc" },
    take: 20,
  });
  return NextResponse.json(roteiros);
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const canal = await prisma.canalConfig.findFirst();
    if (!canal) return NextResponse.json({ error: "Canal não configurado" }, { status: 400 });

    const prompt = buildPromptRoteiro(
      {
        nome: canal.nome,
        nicho: canal.nicho,
        keywords: canal.keywords,
        publico: canal.publico,
        regiao: canal.regiao,
        tom: canal.tom,
        estilo: canal.estilo,
      },
      {
        tema: body.tema,
        duracao: body.duracao ?? 10,
        framework: body.framework ?? "PAS",
        contextoTendencia: body.contextoTendencia,
      }
    );

    if (body.apenas_prompt) {
      return NextResponse.json({ prompt });
    }

    const roteiro = await prisma.roteiro.create({
      data: {
        titulo: body.titulo ?? body.tema,
        tema: body.tema,
        duracao: body.duracao ?? 10,
        framework: body.framework ?? "PAS",
        promptGerado: prompt,
        gancho: body.gancho,
        corpo: body.corpo,
        payoff: body.payoff,
      },
    });

    return NextResponse.json({ ...roteiro, prompt });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const body = await req.json();
    const { id, ...data } = body;

    if (body.tipo === "miniatura") {
      const canal = await prisma.canalConfig.findFirst();
      if (!canal) return NextResponse.json({ error: "Canal não configurado" }, { status: 400 });
      const prompt = buildPromptMiniaturas(
        { nome: canal.nome, nicho: canal.nicho, keywords: canal.keywords, publico: canal.publico, regiao: canal.regiao, tom: canal.tom, estilo: canal.estilo },
        body.titulo
      );
      return NextResponse.json({ prompt });
    }

    const roteiro = await prisma.roteiro.update({ where: { id }, data });
    return NextResponse.json(roteiro);
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const id = Number(req.nextUrl.searchParams.get("id"));
  await prisma.roteiro.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
