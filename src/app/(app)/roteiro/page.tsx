"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Copy, Check, FileText, Trash2, Image } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";

interface Roteiro {
  id: number;
  titulo: string;
  tema: string;
  duracao: number;
  framework: string;
  promptGerado?: string;
  gancho?: string;
  corpo?: string;
  payoff?: string;
  status: string;
  criadoEm: string;
}

const FRAMEWORKS = [
  { id: "PAS", label: "PAS — Problema → Agitação → Solução" },
  { id: "HEROI", label: "Jornada do Herói" },
  { id: "LISTICLE", label: "Listicle — Top N itens" },
  { id: "TUTORIAL", label: "Tutorial Passo a Passo" },
];

const DURACOES = [5, 8, 10, 15, 20];

function RoteiroContent() {
  const searchParams = useSearchParams();
  const [roteiros, setRoteiros] = useState<Roteiro[]>([]);
  const [ativo, setAtivo] = useState<Roteiro | null>(null);
  const [form, setForm] = useState({
    tema: searchParams.get("tema") ?? "",
    duracao: 10,
    framework: "PAS" as const,
    contextoTendencia: searchParams.get("contexto") ?? "",
  });
  const [gerando, setGerando] = useState(false);
  const [copiado, setCopiado] = useState(false);
  const [copiadoMiniatura, setCopiadoMiniatura] = useState(false);
  const [textoIA, setTextoIA] = useState("");
  const [promptMiniatura, setPromptMiniatura] = useState("");

  const carregar = async () => {
    const res = await fetch("/api/roteiro");
    setRoteiros(await res.json());
  };

  useEffect(() => { carregar(); }, []);

  const gerar = async () => {
    if (!form.tema.trim()) return;
    setGerando(true);
    try {
      const res = await fetch("/api/roteiro", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, titulo: form.tema, apenas_prompt: false }),
      });
      const data = await res.json();
      setAtivo(data);
      await carregar();
    } finally {
      setGerando(false);
    }
  };

  const copiarPrompt = async () => {
    if (!ativo?.promptGerado) return;
    await navigator.clipboard.writeText(ativo.promptGerado);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2000);
  };

  const gerarPromptMiniatura = async () => {
    if (!ativo) return;
    const res = await fetch("/api/roteiro", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tipo: "miniatura", titulo: ativo.titulo }),
    });
    const data = await res.json();
    setPromptMiniatura(data.prompt);
  };

  const copiarMiniatura = async () => {
    await navigator.clipboard.writeText(promptMiniatura);
    setCopiadoMiniatura(true);
    setTimeout(() => setCopiadoMiniatura(false), 2000);
  };

  const salvarTextoIA = async () => {
    if (!ativo || !textoIA.trim()) return;
    await fetch("/api/roteiro", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: ativo.id, corpo: textoIA }),
    });
    setAtivo((r) => r ? { ...r, corpo: textoIA } : r);
  };

  const excluir = async (id: number) => {
    await fetch(`/api/roteiro?id=${id}`, { method: "DELETE" });
    if (ativo?.id === id) setAtivo(null);
    await carregar();
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-white">Gerador de Roteiros</h1>

      <div className="grid grid-cols-3 gap-6">
        {/* Painel esquerdo — formulário */}
        <div className="col-span-1 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Novo roteiro</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <label className="text-xs text-gray-400 mb-1 block">Tema / Título</label>
                <Input
                  placeholder="Ex: Como usar IA para dobrar produtividade"
                  value={form.tema}
                  onChange={(e) => setForm((f) => ({ ...f, tema: e.target.value }))}
                />
              </div>
              {form.contextoTendencia && (
                <div>
                  <label className="text-xs text-gray-400 mb-1 block">Contexto de tendência</label>
                  <Input value={form.contextoTendencia} onChange={(e) => setForm((f) => ({ ...f, contextoTendencia: e.target.value }))} />
                </div>
              )}
              <div>
                <label className="text-xs text-gray-400 mb-1 block">Duração alvo</label>
                <div className="flex gap-2 flex-wrap">
                  {DURACOES.map((d) => (
                    <button key={d} onClick={() => setForm((f) => ({ ...f, duracao: d }))}
                      className={`px-2.5 py-1 rounded text-xs border transition-colors ${form.duracao === d ? "border-red-600 bg-red-600/10 text-red-400" : "border-gray-700 text-gray-400"}`}>
                      {d} min
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-xs text-gray-400 mb-1 block">Framework narrativo</label>
                <Select value={form.framework} onChange={(e) => setForm((f) => ({ ...f, framework: e.target.value as "PAS" }))}>
                  {FRAMEWORKS.map((fw) => <option key={fw.id} value={fw.id}>{fw.label}</option>)}
                </Select>
              </div>
              <Button onClick={gerar} disabled={gerando || !form.tema.trim()} className="w-full">
                {gerando ? "Gerando prompt..." : "Gerar Prompt para IA"}
              </Button>
            </CardContent>
          </Card>

          {/* Lista de roteiros salvos */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Roteiros salvos</CardTitle>
            </CardHeader>
            <CardContent>
              {roteiros.length === 0 ? (
                <p className="text-xs text-gray-500 text-center py-4">Nenhum roteiro ainda</p>
              ) : (
                <div className="space-y-2">
                  {roteiros.map((r) => (
                    <div key={r.id}
                      className={`p-2.5 rounded-lg border cursor-pointer transition-colors flex items-start gap-2 ${ativo?.id === r.id ? "border-red-600/50 bg-red-600/5" : "border-gray-800 hover:border-gray-700"}`}
                      onClick={() => setAtivo(r)}
                    >
                      <FileText className="w-3.5 h-3.5 text-gray-500 shrink-0 mt-0.5" />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-gray-200 truncate">{r.titulo}</p>
                        <p className="text-xs text-gray-500">{formatDate(r.criadoEm)} · {r.duracao}min</p>
                      </div>
                      <button onClick={(e) => { e.stopPropagation(); excluir(r.id); }}
                        className="text-gray-600 hover:text-red-400 transition-colors">
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Painel direito — prompt e roteiro */}
        <div className="col-span-2 space-y-4">
          {!ativo ? (
            <div className="flex items-center justify-center h-64 bg-gray-900 rounded-xl border border-gray-800">
              <div className="text-center">
                <FileText className="w-10 h-10 text-gray-700 mx-auto mb-3" />
                <p className="text-gray-500 text-sm">Crie um novo roteiro ou selecione um salvo</p>
              </div>
            </div>
          ) : (
            <>
              {/* Prompt para copiar */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between text-sm">
                    <span>Prompt para IA (copie e cole no Claude.ai ou ChatGPT)</span>
                    <Badge variant="secondary">{ativo.framework} · {ativo.duracao}min</Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="relative">
                    <pre className="text-xs text-gray-300 bg-gray-950 rounded-lg p-4 overflow-auto max-h-48 whitespace-pre-wrap font-mono">
                      {ativo.promptGerado}
                    </pre>
                  </div>
                  <Button onClick={copiarPrompt} className="w-full" variant={copiado ? "secondary" : "default"}>
                    {copiado ? <><Check className="w-4 h-4" /> Copiado!</> : <><Copy className="w-4 h-4" /> Copiar Prompt Completo</>}
                  </Button>
                  <p className="text-xs text-gray-500 text-center">
                    Cole em <strong className="text-gray-400">claude.ai</strong>, <strong className="text-gray-400">chat.openai.com</strong> ou qualquer IA de sua escolha
                  </p>
                </CardContent>
              </Card>

              {/* Colar resultado da IA */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Cole aqui o roteiro gerado pela IA</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Textarea
                    placeholder="Cole aqui o roteiro que a IA gerou..."
                    value={textoIA || ativo.corpo || ""}
                    onChange={(e) => setTextoIA(e.target.value)}
                    className="min-h-[200px] font-mono text-xs"
                  />
                  <Button onClick={salvarTextoIA} variant="secondary" size="sm">
                    Salvar roteiro
                  </Button>
                </CardContent>
              </Card>

              {/* Prompt de miniatura */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-sm">
                    <Image className="w-4 h-4 text-purple-400" />
                    Prompt para Miniatura (Thumbnail)
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {!promptMiniatura ? (
                    <Button onClick={gerarPromptMiniatura} variant="outline" size="sm" className="w-full">
                      Gerar prompt de miniatura para Midjourney / DALL-E
                    </Button>
                  ) : (
                    <>
                      <pre className="text-xs text-gray-300 bg-gray-950 rounded-lg p-4 overflow-auto max-h-36 whitespace-pre-wrap font-mono">
                        {promptMiniatura}
                      </pre>
                      <Button onClick={copiarMiniatura} size="sm" variant={copiadoMiniatura ? "secondary" : "outline"} className="w-full">
                        {copiadoMiniatura ? <><Check className="w-3 h-3" /> Copiado!</> : <><Copy className="w-3 h-3" /> Copiar prompt de miniatura</>}
                      </Button>
                    </>
                  )}
                </CardContent>
              </Card>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function RoteiroPage() {
  return (
    <Suspense>
      <RoteiroContent />
    </Suspense>
  );
}
