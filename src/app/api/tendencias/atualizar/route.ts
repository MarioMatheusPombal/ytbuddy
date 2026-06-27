import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { fetchGoogleTrends } from "@/lib/scraping/googleTrends";
import { fetchYoutubeTrending, fetchYoutubePublic } from "@/lib/scraping/youtube";
import { fetchReddit } from "@/lib/scraping/reddit";

export async function POST() {
  try {
    const canal = await prisma.canalConfig.findFirst();
    if (!canal) {
      return NextResponse.json({ error: "Canal não configurado" }, { status: 400 });
    }

    const [googleItems, youtubeItems, redditItems] = await Promise.all([
      fetchGoogleTrends(canal.regiao),
      canal.ytApiKey
        ? fetchYoutubeTrending(canal.ytApiKey, canal.regiao, canal.keywords)
        : fetchYoutubePublic(canal.keywords),
      fetchReddit(canal.subreddits),
    ]);

    // Limpar tendências antigas (mais de 48h)
    await prisma.tendencia.deleteMany({
      where: {
        criadoEm: {
          lt: new Date(Date.now() - 48 * 60 * 60 * 1000),
        },
      },
    });

    const toCreate = [
      ...googleItems.map((i) => ({ ...i, fonte: "google" })),
      ...youtubeItems.map((i) => ({ ...i, fonte: "youtube" })),
      ...redditItems.map((i) => ({ ...i, fonte: "reddit" })),
    ];

    await prisma.tendencia.createMany({ data: toCreate });

    return NextResponse.json({
      google: googleItems.length,
      youtube: youtubeItems.length,
      reddit: redditItems.length,
      total: toCreate.length,
    });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
