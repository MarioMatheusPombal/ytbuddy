import axios from "axios";
import type { TrendItem } from "./googleTrends";

export async function fetchYoutubeTrending(
  apiKey: string,
  regionCode = "BR",
  keywords: string[] = []
): Promise<TrendItem[]> {
  if (!apiKey) return [];

  try {
    const query = keywords.slice(0, 3).join("|");
    const url = query
      ? `https://www.googleapis.com/youtube/v3/search?part=snippet&q=${encodeURIComponent(query)}&type=video&order=viewCount&regionCode=${regionCode}&maxResults=10&key=${apiKey}`
      : `https://www.googleapis.com/youtube/v3/videos?part=snippet,statistics&chart=mostPopular&regionCode=${regionCode}&maxResults=10&key=${apiKey}`;

    const res = await axios.get(url, { timeout: 10000 });
    const data = res.data;

    const rawItems = query
      ? data.items
      : data.items;

    return rawItems.map((item: Record<string, unknown>, i: number) => {
      const snippet = item.snippet as Record<string, unknown>;
      const stats = item.statistics as Record<string, unknown> | undefined;
      const videoId = query
        ? (item.id as Record<string, unknown>)?.videoId
        : item.id;

      return {
        titulo: snippet?.title as string ?? "",
        descricao: snippet?.channelTitle as string ?? "",
        url: `https://www.youtube.com/watch?v=${videoId}`,
        thumbnail:
          (snippet?.thumbnails as Record<string, unknown>)?.medium
            ? ((snippet.thumbnails as Record<string, Record<string, string>>).medium.url)
            : undefined,
        interesse: Math.max(10, 100 - i * 8),
        metadata: stats
          ? { views: stats.viewCount, likes: stats.likeCount }
          : undefined,
      };
    });
  } catch {
    return [];
  }
}

export async function fetchYoutubePublic(keywords: string[]): Promise<TrendItem[]> {
  try {
    const query = keywords.slice(0, 2).join(" ") || "tendências";
    const res = await axios.get(
      `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}&sp=CAMSAhAB`,
      {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        },
        timeout: 10000,
      }
    );

    const html: string = res.data;
    const match = html.match(/var ytInitialData = (\{[\s\S]*?\});<\/script>/);
    if (!match) return [];

    const ytData = JSON.parse(match[1]);
    const contents =
      ytData?.contents?.twoColumnSearchResultsRenderer?.primaryContents
        ?.sectionListRenderer?.contents?.[0]?.itemSectionRenderer?.contents ?? [];

    const items: TrendItem[] = [];
    for (const c of contents) {
      const v = c?.videoRenderer;
      if (!v || items.length >= 8) continue;
      items.push({
        titulo: v.title?.runs?.[0]?.text ?? "",
        descricao: v.ownerText?.runs?.[0]?.text ?? "",
        url: `https://www.youtube.com/watch?v=${v.videoId}`,
        thumbnail: v.thumbnail?.thumbnails?.[0]?.url,
        interesse: Math.max(10, 80 - items.length * 8),
      });
    }
    return items;
  } catch {
    return [];
  }
}
