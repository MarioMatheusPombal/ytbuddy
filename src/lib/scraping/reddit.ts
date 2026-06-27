import axios from "axios";
import type { TrendItem } from "./googleTrends";

export async function fetchReddit(subreddits: string[]): Promise<TrendItem[]> {
  if (!subreddits.length) return [];

  const results: TrendItem[] = [];

  for (const sub of subreddits.slice(0, 3)) {
    try {
      const res = await axios.get(
        `https://www.reddit.com/r/${sub}/hot.json?limit=5`,
        {
          headers: {
            "User-Agent": "ytchannel-system/0.1 (by /u/ytcreator)",
          },
          timeout: 8000,
        }
      );

      const posts = res.data?.data?.children ?? [];
      for (const p of posts) {
        const d = p.data;
        if (d?.stickied) continue;
        results.push({
          titulo: d.title,
          descricao: `r/${sub} • ${d.ups?.toLocaleString("pt-BR")} upvotes`,
          url: `https://reddit.com${d.permalink}`,
          thumbnail:
            d.thumbnail?.startsWith("http") ? d.thumbnail : undefined,
          interesse: Math.min(100, Math.round((d.ups / 1000) * 10)),
          metadata: { subreddit: sub, ups: d.ups, comments: d.num_comments },
        });
      }
    } catch {
      continue;
    }
  }

  return results.sort((a, b) => (b.interesse ?? 0) - (a.interesse ?? 0)).slice(0, 15);
}

export function sugerirSubreddits(nicho: string): string[] {
  const mapa: Record<string, string[]> = {
    tecnologia: ["technology", "programming", "brasil_tecnologia", "artificial"],
    games: ["gaming", "brasil", "gamesEcultura"],
    financas: ["financaspessoais", "investimentos", "personalfinance"],
    saude: ["fitness", "saudemental", "nutrition"],
    educacao: ["learnprogramming", "edtech", "brasil"],
    entretenimento: ["brasil", "movies", "television", "pop"],
    culinaria: ["cooking", "brasil", "food"],
    esportes: ["soccer", "futebol", "sports"],
    viagem: ["travel", "brasil", "backpacking"],
    musica: ["music", "brasil", "makinghiphop"],
  };

  const nichoLower = nicho.toLowerCase();
  for (const [key, subs] of Object.entries(mapa)) {
    if (nichoLower.includes(key)) return subs;
  }
  return ["brasil", "popular"];
}
