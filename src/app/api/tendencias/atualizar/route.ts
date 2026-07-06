import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { fetchGoogleTrends } from "@/lib/scraping/googleTrends";
import { fetchYoutubeTrending, fetchYoutubePublic } from "@/lib/scraping/youtube";
import { fetchReddit, sugerirSubreddits } from "@/lib/scraping/reddit";
import type { TrendItem } from "@/lib/scraping/types";

async function fetchYoutube(canal: {
  ytApiKey: string | null;
  regiao: string;
  keywords: string[];
}): Promise<TrendItem[]> {
  if (canal.ytApiKey) {
    try {
      const items = await fetchYoutubeTrending(canal.ytApiKey, canal.regiao, canal.keywords);
      if (items.length) return items;
    } catch {
      // chave inválida ou cota estourada — cai para o scraping público
    }
  }
  return fetchYoutubePublic(canal.keywords);
}

export async function POST() {
  try {
    const canal = await prisma.canalConfig.findFirst();
    if (!canal) {
      return NextResponse.json({ error: "Canal não configurado" }, { status: 400 });
    }

    // sem subreddits configurados, usa os sugeridos para o nicho
    const subreddits = canal.subreddits.length
      ? canal.subreddits
      : sugerirSubreddits(canal.nicho);

    const fontes: [string, Promise<TrendItem[]>][] = [
      ["google", fetchGoogleTrends(canal.regiao)],
      ["youtube", fetchYoutube(canal)],
      ["reddit", fetchReddit(subreddits)],
    ];

    const resultados = await Promise.allSettled(fontes.map(([, p]) => p));

    const contagem: Record<string, number> = {};
    const erros: Record<string, string> = {};

    for (let i = 0; i < fontes.length; i++) {
      const fonte = fontes[i][0];
      const r = resultados[i];

      if (r.status === "rejected") {
        erros[fonte] = r.reason instanceof Error ? r.reason.message : String(r.reason);
        contagem[fonte] = 0;
        continue;
      }

      // substitui apenas a fonte que respondeu, evitando duplicatas a cada atualização
      await prisma.tendencia.deleteMany({ where: { fonte } });
      if (r.value.length) {
        await prisma.tendencia.createMany({
          data: r.value.map((item) => ({ ...item, fonte })),
        });
      }
      contagem[fonte] = r.value.length;
    }

    // limpeza de segurança: qualquer registro com mais de 7 dias
    await prisma.tendencia.deleteMany({
      where: { criadoEm: { lt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } },
    });

    return NextResponse.json({
      ...contagem,
      total: Object.values(contagem).reduce((a, b) => a + b, 0),
      erros: Object.keys(erros).length ? erros : undefined,
    });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
