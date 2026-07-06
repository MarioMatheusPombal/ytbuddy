import axios from "axios";
import type { TrendItem, SubredditInfo } from "./types";

const HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36",
};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// O Reddit costuma bloquear o endpoint JSON sem OAuth (403) e aplica rate-limit
// agressivo. Lembramos se o JSON está bloqueado para não desperdiçar requisições
// (o que derruba também o fallback RSS por excesso de chamadas).
let jsonDisponivel: boolean | null = null;

async function redditJson(path: string): Promise<any | null> {
  if (jsonDisponivel === false) return null;
  for (const host of ["www.reddit.com", "old.reddit.com"]) {
    try {
      const res = await axios.get(`https://${host}${path}`, {
        headers: { ...HEADERS, Accept: "application/json" },
        timeout: 8000,
      });
      if (res.data && typeof res.data === "object" && res.data.data) {
        jsonDisponivel = true;
        return res.data;
      }
    } catch {
      continue;
    }
  }
  jsonDisponivel = false;
  return null;
}

async function redditRss(path: string): Promise<string | null> {
  for (let tentativa = 0; tentativa < 3; tentativa++) {
    if (tentativa > 0) await sleep(tentativa * 2500); // 429: espera crescente
    try {
      const res = await axios.get(`https://www.reddit.com${path}`, {
        headers: { ...HEADERS, Accept: "application/atom+xml, application/xml" },
        timeout: 8000,
      });
      const xml = String(res.data);
      if (xml.includes("<entry>")) return xml;
    } catch {
      continue;
    }
  }
  return null;
}

function decodeEntities(s: string): string {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function parseAtomEntries(xml: string): { titulo: string; url?: string; thumbnail?: string }[] {
  const entries: { titulo: string; url?: string; thumbnail?: string }[] = [];
  const entryRegex = /<entry>([\s\S]*?)<\/entry>/g;
  let m;
  while ((m = entryRegex.exec(xml)) !== null) {
    const block = m[1];
    const titulo = block.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? "";
    const url = block.match(/<link[^>]*href="([^"]+)"/)?.[1];
    const thumbnail = block.match(/<media:thumbnail[^>]*url="([^"]+)"/)?.[1];
    if (titulo) {
      entries.push({
        titulo: decodeEntities(titulo),
        url: url ? decodeEntities(url) : undefined,
        thumbnail: thumbnail ? decodeEntities(thumbnail) : undefined,
      });
    }
  }
  return entries;
}

function normalizarSub(sub: string): string {
  return sub.trim().replace(/^\/?(r\/)?/i, "").replace(/\/+$/, "");
}

async function fetchSubHot(sub: string): Promise<TrendItem[]> {
  // 1ª tentativa: endpoint JSON (traz upvotes e comentários)
  const json = await redditJson(`/r/${sub}/hot.json?limit=8&raw_json=1`);
  if (json) {
    const items: TrendItem[] = [];
    for (const p of json.data?.children ?? []) {
      const d = p.data;
      if (!d?.title || d.stickied || d.over_18) continue;
      const ups: number = d.ups ?? 0;
      items.push({
        titulo: d.title,
        descricao: `r/${sub} • ${ups.toLocaleString("pt-BR")} upvotes • ${(d.num_comments ?? 0).toLocaleString("pt-BR")} comentários`,
        url: `https://reddit.com${d.permalink}`,
        thumbnail: d.thumbnail?.startsWith("http") ? d.thumbnail : undefined,
        // escala logarítmica: 100 ups ≈ 50, 1k ≈ 75, 10k+ = 100
        interesse: Math.min(100, Math.max(5, Math.round(Math.log10(ups + 1) * 25))),
        metadata: { subreddit: sub, ups, comments: d.num_comments },
      });
    }
    return items;
  }

  // 2ª tentativa: feed RSS (sem upvotes — interesse cai por posição)
  const xml = await redditRss(`/r/${sub}/hot.rss?limit=10`);
  if (!xml) throw new Error(`r/${sub} não respondeu`);

  // o RSS não marca posts fixados; corta megathreads/avisos recorrentes pelo título
  const fixadoRegex = /megathread|weekly thread|daily thread|thread for|promote your|share your|quarterly post|list[aã]o de|\[modera[cç][aã]o\]|regras d[oa]/i;

  return parseAtomEntries(xml)
    .filter((e) => !fixadoRegex.test(e.titulo))
    .slice(0, 8)
    .map((e, i) => ({
      titulo: e.titulo,
      descricao: `r/${sub} • em alta agora`,
      url: e.url,
      thumbnail: e.thumbnail,
      interesse: Math.max(10, 85 - i * 8),
      metadata: { subreddit: sub, via: "rss" },
    }));
}

export async function fetchReddit(subreddits: string[]): Promise<TrendItem[]> {
  const subs = [...new Set(subreddits.map(normalizarSub).filter(Boolean))].slice(0, 6);
  if (!subs.length) return [];

  // sequencial com pequeno intervalo — em paralelo o Reddit devolve 429
  const items: TrendItem[] = [];
  const falhas: string[] = [];
  for (const sub of subs) {
    try {
      items.push(...(await fetchSubHot(sub)));
    } catch {
      falhas.push(sub);
    }
    if (sub !== subs[subs.length - 1]) await sleep(400);
  }

  if (!items.length) {
    throw new Error(
      falhas.length
        ? `Nenhum subreddit respondeu (verifique se existem e se o Reddit está acessível): ${falhas.map((s) => `r/${s}`).join(", ")}`
        : "Reddit não retornou posts"
    );
  }

  return items.sort((a, b) => (b.interesse ?? 0) - (a.interesse ?? 0)).slice(0, 20);
}

/** Busca subreddits reais na API do Reddit (para validar/descobrir comunidades). */
export async function buscarSubreddits(query: string): Promise<SubredditInfo[]> {
  const q = encodeURIComponent(query);

  const json = await redditJson(`/subreddits/search.json?q=${q}&limit=15&raw_json=1`);
  if (json) {
    return (json.data?.children ?? [])
      .map((c: any) => c.data)
      .filter((d: any) => d && !d.over18 && (d.subscribers ?? 0) >= 1000)
      .map((d: any) => ({
        nome: d.display_name as string,
        titulo: (d.title as string) ?? "",
        descricao: ((d.public_description as string) ?? "").slice(0, 120),
        inscritos: (d.subscribers as number) ?? 0,
      }))
      .sort((a: SubredditInfo, b: SubredditInfo) => b.inscritos - a.inscritos)
      .slice(0, 10);
  }

  // fallback RSS: sem contagem de inscritos, mas confirma que a comunidade existe
  const xml = await redditRss(`/subreddits/search.rss?q=${q}&limit=15`);
  if (!xml) throw new Error("Reddit não respondeu à busca de comunidades");

  return parseAtomEntries(xml)
    .map((e) => {
      const nome = e.url?.match(/\/r\/([^/]+)/)?.[1];
      return nome
        ? { nome, titulo: e.titulo, descricao: "", inscritos: 0 }
        : null;
    })
    .filter((s): s is SubredditInfo => s !== null)
    .slice(0, 10);
}

function semAcentos(texto: string): string {
  return texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

/** Sugestão estática de subreddits reais e ativos por nicho (comparação sem acentos). */
export function sugerirSubreddits(nicho: string): string[] {
  const mapa: Record<string, string[]> = {
    empreendedor: ["Empreendedorismo", "startups", "smallbusiness"],
    negocios: ["Empreendedorismo", "startups", "investimentos"],
    tecnologia: ["technology", "brdev", "programming", "artificial"],
    games: ["gaming", "jogos", "pcgaming"],
    financas: ["investimentos", "farialimabets", "personalfinance"],
    saude: ["Maromba", "fitness", "nutrition"],
    fitness: ["Maromba", "fitness", "nutrition"],
    educacao: ["learnprogramming", "GetStudying", "conselhodecarreira"],
    entretenimento: ["movies", "television", "brasil"],
    culinaria: ["cooking", "food", "AskCulinary"],
    esportes: ["futebol", "soccer", "sports"],
    viagem: ["travel", "solotravel", "backpacking"],
    musica: ["Music", "listentothis", "WeAreTheMusicMakers"],
  };

  const nichoNorm = semAcentos(nicho);
  for (const [key, subs] of Object.entries(mapa)) {
    if (nichoNorm.includes(key)) return subs;
  }
  return ["brasil", "popular"];
}
