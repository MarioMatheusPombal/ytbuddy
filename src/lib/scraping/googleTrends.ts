import axios from "axios";

export interface TrendItem {
  titulo: string;
  descricao?: string;
  url?: string;
  interesse?: number;
  thumbnail?: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  metadata?: Record<string, any>;
}

export async function fetchGoogleTrends(geo = "BR"): Promise<TrendItem[]> {
  try {
    const res = await axios.get(
      `https://trends.google.com/trending/rss?geo=${geo}`,
      {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
          Accept: "application/xml, text/xml",
        },
        timeout: 10000,
      }
    );

    const xml: string = res.data;
    const items: TrendItem[] = [];

    const itemRegex = /<item>([\s\S]*?)<\/item>/g;
    let match;
    let rank = 100;

    while ((match = itemRegex.exec(xml)) !== null && items.length < 15) {
      const block = match[1];
      const title = block.match(/<title><!\[CDATA\[(.*?)\]\]><\/title>/)?.[1]
        ?? block.match(/<title>(.*?)<\/title>/)?.[1]
        ?? "";
      const link = block.match(/<link>(.*?)<\/link>/)?.[1] ?? "";
      const approxTraffic =
        block.match(/<ht:approx_traffic>(.*?)<\/ht:approx_traffic>/)?.[1] ?? "";

      if (title) {
        items.push({
          titulo: title,
          url: link || undefined,
          descricao: approxTraffic ? `~${approxTraffic} buscas` : undefined,
          interesse: rank,
        });
        rank = Math.max(10, rank - 6);
      }
    }

    return items;
  } catch {
    return [];
  }
}
