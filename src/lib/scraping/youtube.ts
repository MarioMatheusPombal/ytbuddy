import axios from "axios";
import type { TrendItem } from "./types";

export async function fetchYoutubeTrending(
  apiKey: string,
  regionCode = "BR",
  keywords: string[] = []
): Promise<TrendItem[]> {
  if (!apiKey) return [];

  const regiao = regionCode === "GLOBAL" ? "US" : regionCode;
  const query = keywords.slice(0, 3).join("|");
  const url = query
    ? `https://www.googleapis.com/youtube/v3/search?part=snippet&q=${encodeURIComponent(query)}&type=video&order=viewCount&publishedAfter=${new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()}&regionCode=${regiao}&maxResults=12&key=${apiKey}`
    : `https://www.googleapis.com/youtube/v3/videos?part=snippet,statistics&chart=mostPopular&regionCode=${regiao}&maxResults=12&key=${apiKey}`;

  const res = await axios.get(url, { timeout: 10000 });

  return (res.data.items ?? []).map((item: any, i: number) => {
    const snippet = item.snippet ?? {};
    const stats = item.statistics;
    const videoId = query ? item.id?.videoId : item.id;
    const views = stats?.viewCount ? Number(stats.viewCount) : undefined;

    return {
      titulo: snippet.title ?? "",
      descricao: [
        snippet.channelTitle,
        views ? `${views.toLocaleString("pt-BR")} views` : null,
      ].filter(Boolean).join(" • "),
      url: `https://www.youtube.com/watch?v=${videoId}`,
      thumbnail: snippet.thumbnails?.medium?.url,
      interesse: Math.max(10, 100 - i * 8),
      metadata: stats ? { views: stats.viewCount, likes: stats.likeCount } : undefined,
    };
  });
}

export async function fetchYoutubePublic(keywords: string[]): Promise<TrendItem[]> {
  const query = keywords.slice(0, 2).join(" ") || "tendências brasil";
  // sp=CAMSBAgEEAE = ordenar por views, filtrar por esta semana
  const res = await axios.get(
    `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}&sp=CAMSBAgEEAE%3D`,
    {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36",
        "Accept-Language": "pt-BR,pt;q=0.9",
      },
      timeout: 10000,
    }
  );

  const html: string = res.data;
  const match =
    html.match(/var ytInitialData\s*=\s*(\{[\s\S]*?\});\s*<\/script>/) ??
    html.match(/window\["ytInitialData"\]\s*=\s*(\{[\s\S]*?\});/);
  if (!match) {
    throw new Error("YouTube: não foi possível extrair ytInitialData (layout mudou?)");
  }

  const ytData = JSON.parse(match[1]);
  const sections =
    ytData?.contents?.twoColumnSearchResultsRenderer?.primaryContents
      ?.sectionListRenderer?.contents ?? [];

  const items: TrendItem[] = [];
  const vistos = new Set<string>();

  for (const section of sections) {
    const contents = section?.itemSectionRenderer?.contents ?? [];
    for (const c of contents) {
      const v = c?.videoRenderer;
      if (!v?.videoId || vistos.has(v.videoId) || items.length >= 12) continue;
      // ignora Shorts (sem duração ou marcados como reel)
      if (!v.lengthText || c?.reelShelfRenderer) continue;
      vistos.add(v.videoId);
      items.push({
        titulo: v.title?.runs?.[0]?.text ?? "",
        descricao: [
          v.ownerText?.runs?.[0]?.text,
          v.shortViewCountText?.simpleText ?? v.viewCountText?.simpleText,
        ].filter(Boolean).join(" • "),
        url: `https://www.youtube.com/watch?v=${v.videoId}`,
        thumbnail: v.thumbnail?.thumbnails?.[0]?.url,
        interesse: Math.max(10, 90 - items.length * 7),
        metadata: { duracao: v.lengthText?.simpleText },
      });
    }
  }

  if (!items.length) {
    throw new Error("YouTube: nenhum vídeo encontrado na busca pública");
  }
  return items;
}
