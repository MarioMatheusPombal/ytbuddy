import { NextRequest, NextResponse } from "next/server";
import axios from "axios";

async function youtubeAutocomplete(query: string): Promise<string[]> {
  try {
    const res = await axios.get(
      `https://suggestqueries.google.com/complete/search`,
      {
        params: { client: "youtube", ds: "yt", q: query, hl: "pt-BR" },
        headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)" },
        timeout: 6000,
      }
    );
    // Resposta é JSONP: window.google.ac.h(["query",[["sug1",0],...]])
    const text: string = typeof res.data === "string" ? res.data : JSON.stringify(res.data);
    const match = text.match(/\[["']([^"']+)["'],0\]/g);
    if (!match) return [];
    return match
      .map((m) => m.replace(/\[["']|["'],0\]/g, ""))
      .filter((s) => s.length > 2)
      .slice(0, 8);
  } catch {
    return [];
  }
}

function expandirVariacoes(query: string, nicho: string): string[] {
  const q = query.toLowerCase();
  const n = nicho.toLowerCase();
  return [
    `como ${q}`,
    `${q} para iniciantes`,
    `${q} tutorial`,
    `${q} 2025`,
    `${q} ${n}`,
    `melhor ${q}`,
    `${q} passo a passo`,
    `${q} dicas`,
  ].filter((v) => v !== q && v.length < 60);
}

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q") ?? "";
  const nicho = req.nextUrl.searchParams.get("nicho") ?? "";
  const keywordsBase = req.nextUrl.searchParams.get("keywords") ?? "";

  if (!q) return NextResponse.json({ sugestoes: [] });

  const variacoes = expandirVariacoes(q, nicho);

  // Busca autocomplete para o query principal e mais 2 variações
  const [principal, var1, var2] = await Promise.all([
    youtubeAutocomplete(q),
    youtubeAutocomplete(variacoes[0]),
    youtubeAutocomplete(`${q} ${nicho}`),
  ]);

  const keywordsCanal = keywordsBase
    .split(",")
    .map((k) => k.trim())
    .filter(Boolean);

  const todas = [
    ...new Set([
      ...principal,
      ...var1,
      ...var2,
      ...variacoes,
      ...keywordsCanal.map((k) => `${q} ${k}`).slice(0, 4),
    ]),
  ].filter((s) => s.toLowerCase() !== q.toLowerCase());

  return NextResponse.json({ sugestoes: todas.slice(0, 24) });
}
