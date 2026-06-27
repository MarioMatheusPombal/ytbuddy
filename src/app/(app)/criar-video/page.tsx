"use client";

import { useEffect, useState, useCallback } from "react";
import {
  Lightbulb, Search, FileText, Image, CalendarDays,
  ChevronRight, ChevronLeft, Copy, Check, X, Plus, Loader2
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { buildPromptRoteiro, buildPromptTitulos } from "@/lib/promptBuilder";

// ─── Tipos ────────────────────────────────────────────────────────────────────

interface CanalConfig {
  nome: string; nicho: string; keywords: string[]; publico: string;
  regiao: string; tom: string; estilo: string; frequencia: string; diasSemana: string[];
}

interface Postagem { id: number; dataAlvo: string; status: string; titulo?: string; tipoVideo?: string; }

interface VideoData {
  // Etapa 1
  tituloPreliminar: string;
  descricao: string;
  keywordsIniciais: string;
  // Etapa 2
  keywordsSelecionadas: string[];
  // Etapa 3
  framework: "PAS" | "HEROI" | "LISTICLE" | "TUTORIAL";
  duracao: number;
  promptRoteiro: string;
  textoRoteiro: string;
  // Etapa 4
  promptTitulos: string;
  tituloEscolhido: string;
  promptMiniatura: string;
  // Etapa 5
  postagemId: number | null;
  dataAgendada: string;
}

const FRAMEWORKS = [
  { id: "PAS", label: "PAS — Problema → Agitação → Solução", desc: "Ideal para tutoriais e resolução de problemas" },
  { id: "HEROI", label: "Jornada do Herói", desc: "Ideal para histórias e documentários" },
  { id: "LISTICLE", label: "Listicle — Top N itens", desc: "Alto CTR, fácil de consumir" },
  { id: "TUTORIAL", label: "Tutorial Passo a Passo", desc: "Passo a passo numerado e claro" },
] as const;

const DURACOES = [5, 8, 10, 15, 20];

const ETAPAS = [
  { id: 1, label: "Ideia", icon: Lightbulb },
  { id: 2, label: "Keywords", icon: Search },
  { id: 3, label: "Roteiro", icon: FileText },
  { id: 4, label: "Título & Capa", icon: Image },
  { id: 5, label: "Agendar", icon: CalendarDays },
];

// ─── Componente Principal ─────────────────────────────────────────────────────

export default function CriarVideoPage() {
  const [etapa, setEtapa] = useState(1);
  const [canal, setCanal] = useState<CanalConfig | null>(null);
  const [postagens, setPostagens] = useState<Postagem[]>([]);
  const [sugestoes, setSugestoes] = useState<string[]>([]);
  const [buscandoKw, setBuscandoKw] = useState(false);
  const [copiado, setCopiadoKey] = useState<string | null>(null);
  const [salvo, setSalvo] = useState(false);
  const [salvando, setSalvando] = useState(false);

  const [video, setVideo] = useState<VideoData>({
    tituloPreliminar: "", descricao: "", keywordsIniciais: "",
    keywordsSelecionadas: [],
    framework: "PAS", duracao: 10, promptRoteiro: "", textoRoteiro: "",
    promptTitulos: "", tituloEscolhido: "", promptMiniatura: "",
    postagemId: null, dataAgendada: "",
  });

  const set = useCallback(<K extends keyof VideoData>(field: K, value: VideoData[K]) =>
    setVideo((v) => ({ ...v, [field]: value })), []);

  useEffect(() => {
    Promise.all([
      fetch("/api/canal").then((r) => r.json()),
      fetch("/api/calendario").then((r) => r.json()),
    ]).then(([c, p]) => {
      setCanal(c);
      const semAgendar = (p as Postagem[]).filter(
        (x) => !x.titulo && new Date(x.dataAlvo) >= new Date()
      );
      setPostagens(semAgendar.slice(0, 8));
    });
  }, []);

  // ── Etapa 2: buscar keyword suggestions ────────────────────────────────────
  const buscarKeywords = async () => {
    if (!video.tituloPreliminar.trim()) return;
    setBuscandoKw(true);
    try {
      const params = new URLSearchParams({
        q: video.tituloPreliminar,
        nicho: canal?.nicho ?? "",
        keywords: [...(canal?.keywords ?? []), ...video.keywordsIniciais.split(",").map((k) => k.trim())].join(","),
      });
      const res = await fetch(`/api/keywords?${params}`);
      const data = await res.json();
      setSugestoes(data.sugestoes ?? []);
    } finally {
      setBuscandoKw(false);
    }
  };

  const toggleKeyword = (kw: string) => {
    set(
      "keywordsSelecionadas",
      video.keywordsSelecionadas.includes(kw)
        ? video.keywordsSelecionadas.filter((k) => k !== kw)
        : [...video.keywordsSelecionadas, kw]
    );
  };

  const adicionarKeywordCustom = (kw: string) => {
    if (!kw.trim() || video.keywordsSelecionadas.includes(kw.trim())) return;
    set("keywordsSelecionadas", [...video.keywordsSelecionadas, kw.trim()]);
  };

  // ── Etapa 3: gerar prompt de roteiro ───────────────────────────────────────
  const gerarPromptRoteiro = useCallback(() => {
    if (!canal) return;
    const prompt = buildPromptRoteiro(canal, {
      tema: video.tituloPreliminar,
      duracao: video.duracao,
      framework: video.framework,
      contextoTendencia: video.keywordsSelecionadas.join(", "),
    });
    set("promptRoteiro", prompt);
  }, [canal, video.tituloPreliminar, video.duracao, video.framework, video.keywordsSelecionadas, set]);

  useEffect(() => {
    if (etapa === 3 && canal && !video.promptRoteiro) gerarPromptRoteiro();
  }, [etapa, canal, video.promptRoteiro, gerarPromptRoteiro]);

  // ── Etapa 4: gerar prompt de títulos ───────────────────────────────────────
  const gerarPromptTitulos = useCallback(() => {
    if (!canal) return;
    const prompt = buildPromptTitulos(
      canal,
      video.tituloPreliminar,
      video.keywordsSelecionadas,
      video.duracao
    );
    set("promptTitulos", prompt);
  }, [canal, video.tituloPreliminar, video.keywordsSelecionadas, video.duracao, set]);

  useEffect(() => {
    if (etapa === 4 && canal && !video.promptTitulos) gerarPromptTitulos();
  }, [etapa, canal, video.promptTitulos, gerarPromptTitulos]);

  // ── Etapa 5: salvar ────────────────────────────────────────────────────────
  const salvar = async () => {
    setSalvando(true);
    try {
      // Criar roteiro
      const roteiroRes = await fetch("/api/roteiro", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          titulo: video.tituloEscolhido || video.tituloPreliminar,
          tema: video.tituloPreliminar,
          duracao: video.duracao,
          framework: video.framework,
          corpo: video.textoRoteiro || undefined,
          promptGerado: video.promptRoteiro,
          apenas_prompt: false,
        }),
      });
      const roteiro = await roteiroRes.json();

      // Vincular ao calendário
      if (video.postagemId) {
        await fetch("/api/calendario", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: video.postagemId,
            titulo: video.tituloEscolhido || video.tituloPreliminar,
            status: "roteiro",
            roteiroId: roteiro.id,
          }),
        });
      } else if (video.dataAgendada) {
        await fetch("/api/calendario", {
          method: "POST",
        });
        // Criar postagem manual se não houver slot
        await fetch("/api/roteiro", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: roteiro.id }),
        });
      }

      setSalvo(true);
    } finally {
      setSalvando(false);
    }
  };

  const copiar = async (texto: string, key: string) => {
    await navigator.clipboard.writeText(texto);
    setCopiadoKey(key);
    setTimeout(() => setCopiadoKey(null), 2000);
  };

  const avancar = () => {
    if (etapa === 2 && sugestoes.length === 0) buscarKeywords();
    setEtapa((e) => Math.min(5, e + 1));
  };
  const voltar = () => setEtapa((e) => Math.max(1, e - 1));

  const podeAvancar = () => {
    if (etapa === 1) return video.tituloPreliminar.trim().length > 0;
    if (etapa === 2) return video.keywordsSelecionadas.length > 0;
    if (etapa === 3) return true;
    if (etapa === 4) return true;
    return true;
  };

  // ─── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-white">Criar Vídeo</h1>
        <p className="text-gray-400 text-sm mt-1">Fluxo completo: ideia → keywords → roteiro → título → agendar</p>
      </div>

      {/* Progress steps */}
      <div className="flex items-center gap-0">
        {ETAPAS.map((e, i) => {
          const Icon = e.icon;
          const ativo = etapa === e.id;
          const concluido = etapa > e.id;
          return (
            <div key={e.id} className="flex items-center flex-1 last:flex-none">
              <button
                onClick={() => etapa > e.id && setEtapa(e.id)}
                disabled={etapa <= e.id && etapa !== e.id}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${ativo ? "bg-red-600/20 text-red-400 border border-red-600/40" : concluido ? "text-green-400 cursor-pointer hover:text-green-300" : "text-gray-600"}`}
              >
                <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold border ${ativo ? "bg-red-600 border-red-600 text-white" : concluido ? "bg-green-600 border-green-600 text-white" : "border-gray-700 text-gray-600"}`}>
                  {concluido ? "✓" : e.id}
                </div>
                <Icon className="w-3.5 h-3.5" />
                {e.label}
              </button>
              {i < ETAPAS.length - 1 && (
                <div className={`flex-1 h-px mx-1 ${concluido ? "bg-green-700" : "bg-gray-800"}`} />
              )}
            </div>
          );
        })}
      </div>

      {/* ── Etapa 1: Ideia ────────────────────────────────────────────────────── */}
      {etapa === 1 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Lightbulb className="w-4 h-4 text-yellow-400" />
              Qual é a ideia do vídeo?
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="text-xs text-gray-400 mb-1.5 block">Título preliminar ou tema *</label>
              <Input
                placeholder="Ex: Como usar IA para criar roteiros de vídeo"
                value={video.tituloPreliminar}
                onChange={(e) => set("tituloPreliminar", e.target.value)}
                className="text-base"
              />
              <p className="text-xs text-gray-600 mt-1">Não precisa ser o título final — é só um ponto de partida.</p>
            </div>
            <div>
              <label className="text-xs text-gray-400 mb-1.5 block">O que você vai abordar neste vídeo?</label>
              <Textarea
                placeholder="Descreva brevemente os principais pontos, o problema que resolve, o que o espectador vai aprender..."
                value={video.descricao}
                onChange={(e) => set("descricao", e.target.value)}
                className="min-h-[100px]"
              />
            </div>
            <div>
              <label className="text-xs text-gray-400 mb-1.5 block">Keywords iniciais (opcional — separadas por vírgula)</label>
              <Input
                placeholder="Ex: produtividade, inteligência artificial, ferramentas"
                value={video.keywordsIniciais}
                onChange={(e) => set("keywordsIniciais", e.target.value)}
              />
              <p className="text-xs text-gray-600 mt-1">Usadas para enriquecer as sugestões de keywords na próxima etapa.</p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* ── Etapa 2: Keywords ─────────────────────────────────────────────────── */}
      {etapa === 2 && (
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <Search className="w-4 h-4 text-blue-400" />
                  Selecione as keywords do vídeo
                </span>
                <Button size="sm" variant="outline" onClick={buscarKeywords} disabled={buscandoKw}>
                  {buscandoKw ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                  {buscandoKw ? "Buscando..." : "Buscar mais"}
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="bg-gray-800/50 rounded-lg px-3 py-2 text-xs text-gray-400">
                Tema: <span className="text-white font-medium">{video.tituloPreliminar}</span>
              </div>

              {buscandoKw ? (
                <div className="flex items-center justify-center py-8 gap-3 text-gray-400">
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Buscando sugestões no YouTube...
                </div>
              ) : sugestoes.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-gray-500 text-sm mb-3">Nenhuma sugestão carregada ainda.</p>
                  <Button size="sm" onClick={buscarKeywords}>Buscar keywords agora</Button>
                </div>
              ) : (
                <div>
                  <p className="text-xs text-gray-500 mb-3">Clique nas keywords que fazem sentido para o seu vídeo:</p>
                  <div className="flex flex-wrap gap-2">
                    {sugestoes.map((kw) => {
                      const sel = video.keywordsSelecionadas.includes(kw);
                      return (
                        <button
                          key={kw}
                          onClick={() => toggleKeyword(kw)}
                          className={`px-3 py-1.5 rounded-full text-xs border transition-all ${sel
                            ? "bg-red-600/20 border-red-600/60 text-red-300 font-medium"
                            : "border-gray-700 text-gray-400 hover:border-gray-500 hover:text-gray-200"
                            }`}
                        >
                          {sel && <span className="mr-1">✓</span>}{kw}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Adicionar keyword manual */}
              <KeywordInput onAdd={adicionarKeywordCustom} />
            </CardContent>
          </Card>

          {/* Keywords selecionadas */}
          {video.keywordsSelecionadas.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">
                  Keywords selecionadas ({video.keywordsSelecionadas.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {video.keywordsSelecionadas.map((kw) => (
                    <span key={kw} className="flex items-center gap-1.5 px-2.5 py-1 bg-red-600/10 border border-red-600/30 text-red-300 rounded-full text-xs">
                      {kw}
                      <button onClick={() => toggleKeyword(kw)} className="hover:text-white">
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* ── Etapa 3: Roteiro ──────────────────────────────────────────────────── */}
      {etapa === 3 && (
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-green-400" />
                Configurar roteiro
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-xs text-gray-400 mb-2 block">Framework narrativo</label>
                <div className="space-y-2">
                  {FRAMEWORKS.map((fw) => (
                    <label key={fw.id} className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${video.framework === fw.id ? "border-red-600/50 bg-red-600/5" : "border-gray-800 hover:border-gray-700"}`}>
                      <input type="radio" name="fw" value={fw.id} checked={video.framework === fw.id}
                        onChange={() => { set("framework", fw.id as VideoData["framework"]); set("promptRoteiro", ""); }}
                        className="mt-0.5" />
                      <div>
                        <p className="text-sm text-gray-200 font-medium">{fw.label}</p>
                        <p className="text-xs text-gray-500">{fw.desc}</p>
                      </div>
                    </label>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-xs text-gray-400 mb-2 block">Duração alvo</label>
                <div className="flex gap-2">
                  {DURACOES.map((d) => (
                    <button key={d} onClick={() => { set("duracao", d); set("promptRoteiro", ""); }}
                      className={`px-3 py-1.5 rounded text-xs border transition-colors ${video.duracao === d ? "border-red-600 bg-red-600/10 text-red-400" : "border-gray-700 text-gray-400"}`}>
                      {d} min
                    </button>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          {video.promptRoteiro && (
            <>
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between text-sm">
                    <span>Prompt para gerar o roteiro</span>
                    <Badge variant="secondary">{video.framework} · {video.duracao}min · ~{video.duracao * 140} palavras</Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <pre className="text-xs text-gray-300 bg-gray-950 rounded-lg p-4 overflow-auto max-h-48 whitespace-pre-wrap font-mono">
                    {video.promptRoteiro}
                  </pre>
                  <div className="flex gap-2">
                    <Button onClick={() => copiar(video.promptRoteiro, "roteiro")} className="flex-1"
                      variant={copiado === "roteiro" ? "secondary" : "default"}>
                      {copiado === "roteiro" ? <><Check className="w-4 h-4" /> Copiado!</> : <><Copy className="w-4 h-4" /> Copiar prompt</>}
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => { set("promptRoteiro", ""); gerarPromptRoteiro(); }}>
                      Regenerar
                    </Button>
                  </div>
                  <p className="text-xs text-gray-500 text-center">
                    Cole em <strong className="text-gray-400">claude.ai</strong> ou <strong className="text-gray-400">chatgpt.com</strong> — depois cole o roteiro gerado abaixo
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Cole o roteiro gerado pela IA (opcional)</CardTitle>
                </CardHeader>
                <CardContent>
                  <Textarea
                    placeholder="Cole aqui o roteiro que a IA gerou... (pode pular e fazer depois na página de Roteiros)"
                    value={video.textoRoteiro}
                    onChange={(e) => set("textoRoteiro", e.target.value)}
                    className="min-h-[140px] font-mono text-xs"
                  />
                </CardContent>
              </Card>
            </>
          )}

          {!video.promptRoteiro && (
            <Button onClick={gerarPromptRoteiro} className="w-full">
              Gerar Prompt de Roteiro
            </Button>
          )}
        </div>
      )}

      {/* ── Etapa 4: Título & Thumbnail ───────────────────────────────────────── */}
      {etapa === 4 && (
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Image className="w-4 h-4 text-purple-400" />
                Título & Thumbnail
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {video.promptTitulos && (
                <>
                  <p className="text-xs text-gray-400">
                    Copie o prompt abaixo e cole em uma IA para gerar 5 opções de título + descrição da thumbnail + tags:
                  </p>
                  <pre className="text-xs text-gray-300 bg-gray-950 rounded-lg p-4 overflow-auto max-h-52 whitespace-pre-wrap font-mono">
                    {video.promptTitulos}
                  </pre>
                  <div className="flex gap-2">
                    <Button onClick={() => copiar(video.promptTitulos, "titulos")} className="flex-1"
                      variant={copiado === "titulos" ? "secondary" : "default"}>
                      {copiado === "titulos" ? <><Check className="w-4 h-4" /> Copiado!</> : <><Copy className="w-4 h-4" /> Copiar prompt de títulos</>}
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => { set("promptTitulos", ""); gerarPromptTitulos(); }}>
                      Regenerar
                    </Button>
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Título escolhido</CardTitle>
            </CardHeader>
            <CardContent>
              <Input
                placeholder="Cole aqui o título final que você escolheu..."
                value={video.tituloEscolhido}
                onChange={(e) => set("tituloEscolhido", e.target.value)}
              />
              <p className="text-xs text-gray-600 mt-1.5">Se deixar em branco, usaremos o título preliminar: &ldquo;{video.tituloPreliminar}&rdquo;</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* ── Etapa 5: Agendar ──────────────────────────────────────────────────── */}
      {etapa === 5 && (
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CalendarDays className="w-4 h-4 text-blue-400" />
                Vincular ao Calendário
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Resumo */}
              <div className="bg-gray-800/50 rounded-lg p-4 space-y-2 text-xs">
                <p className="text-gray-400">Resumo do vídeo:</p>
                <p className="text-white font-medium">{video.tituloEscolhido || video.tituloPreliminar}</p>
                <p className="text-gray-500">Framework: {video.framework} · Duração: {video.duracao} min</p>
                {video.keywordsSelecionadas.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-1">
                    {video.keywordsSelecionadas.map((k) => (
                      <Badge key={k} variant="outline" className="text-xs">{k}</Badge>
                    ))}
                  </div>
                )}
              </div>

              {/* Vincular a slot existente */}
              {postagens.length > 0 && (
                <div>
                  <label className="text-xs text-gray-400 mb-2 block">Vincular a um slot do calendário existente:</label>
                  <div className="space-y-2">
                    {postagens.map((p) => (
                      <label key={p.id} className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${video.postagemId === p.id ? "border-red-600/50 bg-red-600/5" : "border-gray-800 hover:border-gray-700"}`}>
                        <input type="radio" name="postagem" checked={video.postagemId === p.id}
                          onChange={() => set("postagemId", p.id)} />
                        <div>
                          <p className="text-sm text-gray-200">
                            {new Date(p.dataAlvo).toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "long" })}
                          </p>
                          <p className="text-xs text-gray-500">{p.tipoVideo ?? "Slot disponível"}</p>
                        </div>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {postagens.length === 0 && (
                <p className="text-xs text-gray-500 text-center py-2">
                  Nenhum slot disponível no calendário. Salve mesmo assim — o roteiro ficará salvo na seção Roteiros.
                </p>
              )}
            </CardContent>
          </Card>

          {salvo ? (
            <div className="bg-green-900/20 border border-green-700/40 rounded-xl p-6 text-center">
              <div className="text-3xl mb-3">🎬</div>
              <h3 className="text-lg font-bold text-green-400">Vídeo criado com sucesso!</h3>
              <p className="text-sm text-gray-400 mt-2">O roteiro foi salvo e vinculado ao calendário.</p>
              <div className="flex gap-3 justify-center mt-4">
                <Button variant="outline" size="sm" onClick={() => window.location.href = "/roteiro"}>Ver Roteiros</Button>
                <Button variant="outline" size="sm" onClick={() => window.location.href = "/calendario"}>Ver Calendário</Button>
                <Button size="sm" onClick={() => { setEtapa(1); setVideo({ tituloPreliminar: "", descricao: "", keywordsIniciais: "", keywordsSelecionadas: [], framework: "PAS", duracao: 10, promptRoteiro: "", textoRoteiro: "", promptTitulos: "", tituloEscolhido: "", promptMiniatura: "", postagemId: null, dataAgendada: "" }); setSalvo(false); setSugestoes([]); }}>
                  Criar novo vídeo
                </Button>
              </div>
            </div>
          ) : (
            <Button onClick={salvar} disabled={salvando} className="w-full" size="lg">
              {salvando ? <><Loader2 className="w-4 h-4 animate-spin" /> Salvando...</> : "Salvar Vídeo"}
            </Button>
          )}
        </div>
      )}

      {/* ── Navegação ─────────────────────────────────────────────────────────── */}
      {!salvo && (
        <div className="flex justify-between pt-2">
          <Button variant="outline" onClick={voltar} disabled={etapa === 1}>
            <ChevronLeft className="w-4 h-4" /> Voltar
          </Button>
          {etapa < 5 && (
            <Button onClick={avancar} disabled={!podeAvancar()}>
              {etapa === 1 && sugestoes.length === 0 && "Buscar Keywords"}
              {etapa === 1 && sugestoes.length > 0 && "Próximo"}
              {etapa > 1 && etapa < 5 && "Próximo"}
              <ChevronRight className="w-4 h-4" />
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

// ── Sub-componente para adicionar keyword manualmente ────────────────────────
function KeywordInput({ onAdd }: { onAdd: (kw: string) => void }) {
  const [val, setVal] = useState("");
  const submit = () => { if (val.trim()) { onAdd(val.trim()); setVal(""); } };
  return (
    <div>
      <label className="text-xs text-gray-500 mb-1.5 block">Adicionar keyword manualmente:</label>
      <div className="flex gap-2">
        <Input
          placeholder="Ex: roteiro para youtube"
          value={val}
          onChange={(e) => setVal(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && submit()}
          className="text-sm"
        />
        <Button variant="secondary" size="sm" onClick={submit}>
          <Plus className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
}
