import axios from "axios";
import type { TrendItem } from "./types";

export type { TrendItem } from "./types";

function decodeEntities(s: string): string {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;|&#39;/g, "'");
}

function tagContent(block: string, tag: string): string | undefined {
  const valor =
    block.match(new RegExp(`<${tag}><!\\[CDATA\\[(.*?)\\]\\]></${tag}>`))?.[1] ??
    block.match(new RegExp(`<${tag}>(.*?)</${tag}>`))?.[1];
  return valor ? decodeEntities(valor) : undefined;
}

export async function fetchGoogleTrends(geo = "BR"): Promise<TrendItem[]> {
  const regiao = geo === "GLOBAL" ? "US" : geo;
  const res = await axios.get(
    `https://trends.google.com/trending/rss?geo=${regiao}`,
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
    const title = tagContent(block, "title") ?? "";
    if (!title) continue;

    const link = tagContent(block, "link");
    const approxTraffic = tagContent(block, "ht:approx_traffic");
    const picture = tagContent(block, "ht:picture");
    const newsTitle = tagContent(block, "ht:news_item_title");
    const newsUrl = tagContent(block, "ht:news_item_url");

    const partes = [
      approxTraffic ? `~${approxTraffic} buscas` : null,
      newsTitle ? `Na mídia: ${newsTitle}` : null,
    ].filter(Boolean);

    items.push({
      titulo: title,
      url: link || newsUrl || undefined,
      descricao: partes.length ? partes.join(" • ") : undefined,
      thumbnail: picture || undefined,
      interesse: rank,
      metadata: newsTitle ? { noticia: newsTitle, noticiaUrl: newsUrl } : undefined,
    });
    rank = Math.max(10, rank - 6);
  }

  if (!items.length) {
    throw new Error("Google Trends não retornou itens (RSS vazio ou formato mudou)");
  }

  return items;
}
