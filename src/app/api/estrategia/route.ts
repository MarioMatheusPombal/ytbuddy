import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { buildPromptEstrategia } from "@/lib/promptBuilder";

export async function GET() {
  try {
    const canal = await prisma.canalConfig.findFirst();
    if (!canal) {
      return NextResponse.json({ error: "Canal não configurado" }, { status: 400 });
    }

    const [roteiros, postagens, tendencias] = await Promise.all([
      prisma.roteiro.findMany({
        orderBy: { criadoEm: "desc" },
        take: 30,
        select: { titulo: true, tema: true, framework: true, status: true, criadoEm: true },
      }),
      prisma.postagem.findMany({
        orderBy: { dataAlvo: "desc" },
        take: 30,
        select: { titulo: true, temaSugerido: true, tipoVideo: true, status: true, dataAlvo: true },
      }),
      prisma.tendencia.findMany({
        orderBy: { interesse: "desc" },
        select: { titulo: true, fonte: true, descricao: true, interesse: true },
      }),
    ]);

    const prompt = buildPromptEstrategia(canal, {
      frequencia: canal.frequencia,
      diasSemana: canal.diasSemana,
      roteiros,
      postagens,
      tendencias,
    });

    return NextResponse.json({
      prompt,
      stats: {
        roteiros: roteiros.length,
        postagens: postagens.length,
        tendencias: tendencias.length,
      },
    });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
