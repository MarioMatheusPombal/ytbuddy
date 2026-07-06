"use client";

import { useEffect, useState } from "react";
import { Save, RotateCcw, Download, Search } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

interface CanalConfig {
  nome: string;
  nicho: string;
  keywords: string[];
  publico: string;
  regiao: string;
  tom: string;
  estilo: string;
  frequencia: string;
  diasSemana: string[];
  subreddits: string[];
  ytApiKey?: string;
  iaApiKey?: string;
  iaProvider?: string;
}

const DIAS = ["Segunda", "Terca", "Quarta", "Quinta", "Sexta", "Sabado", "Domingo"];

interface SubredditInfo {
  nome: string;
  titulo: string;
  descricao: string;
  inscritos: number;
}

export default function ConfiguracoesPage() {
  const [config, setConfig] = useState<CanalConfig | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [salvo, setSalvo] = useState(false);
  const [novoSub, setNovoSub] = useState("");
  const [buscaSub, setBuscaSub] = useState("");
  const [buscandoSubs, setBuscandoSubs] = useState(false);
  const [resultadosSub, setResultadosSub] = useState<SubredditInfo[]>([]);
  const [erroBusca, setErroBusca] = useState("");

  useEffect(() => {
    fetch("/api/canal").then((r) => r.json()).then(setConfig);
  }, []);

  const set = (field: keyof CanalConfig, value: unknown) =>
    setConfig((c) => c ? { ...c, [field]: value } : c);

  const toggleDia = (dia: string) => {
    if (!config) return;
    set(
      "diasSemana",
      config.diasSemana.includes(dia)
        ? config.diasSemana.filter((d) => d !== dia)
        : [...config.diasSemana, dia]
    );
  };

  const adicionarSub = () => {
    if (!novoSub.trim() || !config) return;
    set("subreddits", [...config.subreddits, novoSub.trim()]);
    setNovoSub("");
  };

  const removerSub = (sub: string) => {
    if (!config) return;
    set("subreddits", config.subreddits.filter((s) => s !== sub));
  };

  const buscarSubs = async () => {
    if (!buscaSub.trim()) return;
    setBuscandoSubs(true);
    setErroBusca("");
    try {
      const res = await fetch(`/api/subreddits?q=${encodeURIComponent(buscaSub)}`);
      const json = await res.json();
      setResultadosSub(json.subreddits ?? []);
      if (!res.ok) setErroBusca("O Reddit não respondeu. Tente novamente em instantes.");
      else if (!json.subreddits?.length) setErroBusca("Nenhuma comunidade encontrada para essa busca.");
    } catch {
      setErroBusca("Falha ao buscar no Reddit.");
    }
    setBuscandoSubs(false);
  };

  const adicionarSubBusca = (nome: string) => {
    if (!config || config.subreddits.includes(nome)) return;
    set("subreddits", [...config.subreddits, nome]);
  };

  const salvar = async () => {
    if (!config) return;
    setSalvando(true);
    await fetch("/api/canal", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...config, configurado: true }),
    });
    setSalvando(false);
    setSalvo(true);
    setTimeout(() => setSalvo(false), 2000);
  };

  const exportar = async () => {
    const res = await fetch("/api/canal");
    const data = await res.json();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "ytchannel-config.json";
    a.click();
  };

  if (!config) {
    return <div className="text-gray-400 text-sm">Carregando configurações...</div>;
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">Configurações</h1>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={exportar}>
            <Download className="w-4 h-4" /> Exportar JSON
          </Button>
          <Button onClick={salvar} disabled={salvando} size="sm">
            <Save className="w-4 h-4" />
            {salvo ? "Salvo!" : salvando ? "Salvando..." : "Salvar"}
          </Button>
        </div>
      </div>

      {/* Informações do canal */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Informações do Canal</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs text-gray-400 mb-1 block">Nome do canal</label>
              <Input value={config.nome} onChange={(e) => set("nome", e.target.value)} />
            </div>
            <div>
              <label className="text-xs text-gray-400 mb-1 block">Nicho</label>
              <Input value={config.nicho} onChange={(e) => set("nicho", e.target.value)} />
            </div>
          </div>
          <div>
            <label className="text-xs text-gray-400 mb-1 block">Palavras-chave (separadas por vírgula)</label>
            <Input
              value={config.keywords.join(", ")}
              onChange={(e) => set("keywords", e.target.value.split(",").map((k) => k.trim()))}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs text-gray-400 mb-1 block">Público-alvo</label>
              <Input value={config.publico} onChange={(e) => set("publico", e.target.value)} />
            </div>
            <div>
              <label className="text-xs text-gray-400 mb-1 block">Região</label>
              <Select value={config.regiao} onChange={(e) => set("regiao", e.target.value)}>
                <option value="BR">Brasil</option>
                <option value="PT">Portugal</option>
                <option value="US">EUA</option>
                <option value="GLOBAL">Global</option>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Estilo */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Tom & Estilo</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs text-gray-400 mb-1 block">Tom de voz</label>
              <Input value={config.tom} onChange={(e) => set("tom", e.target.value)} />
            </div>
            <div>
              <label className="text-xs text-gray-400 mb-1 block">Estilo do conteúdo</label>
              <Input value={config.estilo} onChange={(e) => set("estilo", e.target.value)} />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Frequência */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Plano de Postagens</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="text-xs text-gray-400 mb-1 block">Frequência</label>
            <Select value={config.frequencia} onChange={(e) => set("frequencia", e.target.value)}>
              {["1/semana", "2/semana", "3/semana", "Diário"].map((f) => <option key={f} value={f}>{f}</option>)}
            </Select>
          </div>
          <div>
            <label className="text-xs text-gray-400 mb-2 block">Dias da semana</label>
            <div className="flex flex-wrap gap-2">
              {DIAS.map((d) => (
                <button key={d} onClick={() => toggleDia(d)}
                  className={`px-3 py-1.5 rounded-full text-xs border transition-colors ${config.diasSemana.includes(d) ? "border-red-600 bg-red-600/10 text-red-400" : "border-gray-700 text-gray-400"}`}>
                  {d}
                </button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Subreddits */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Subreddits Monitorados</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {config.subreddits.map((s) => (
              <span key={s} className="flex items-center gap-1 px-2.5 py-1 bg-orange-500/10 text-orange-400 border border-orange-500/20 rounded-full text-xs">
                r/{s}
                <button onClick={() => removerSub(s)} className="hover:text-red-400 ml-1">✕</button>
              </span>
            ))}
          </div>
          <div className="flex gap-2">
            <Input placeholder="adicionar manualmente (ex: brdev)" value={novoSub} onChange={(e) => setNovoSub(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && adicionarSub()} />
            <Button variant="secondary" size="sm" onClick={adicionarSub}>Adicionar</Button>
          </div>

          <div className="pt-3 border-t border-gray-800">
            <label className="text-xs text-gray-400 mb-1.5 block">
              Buscar comunidades reais no Reddit (por tema)
            </label>
            <div className="flex gap-2">
              <Input placeholder="Ex: inteligência artificial, futebol, investimentos..." value={buscaSub}
                onChange={(e) => setBuscaSub(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && buscarSubs()} />
              <Button variant="secondary" size="sm" onClick={buscarSubs} disabled={buscandoSubs}>
                <Search className="w-4 h-4" />
                {buscandoSubs ? "Buscando..." : "Buscar"}
              </Button>
            </div>
            {erroBusca && <p className="text-xs text-yellow-500 mt-2">{erroBusca}</p>}
            {resultadosSub.length > 0 && (
              <div className="mt-3 space-y-2 max-h-64 overflow-y-auto">
                {resultadosSub.map((r) => {
                  const jaAdicionado = config.subreddits.includes(r.nome);
                  return (
                    <div key={r.nome} className="flex items-center gap-3 p-2.5 bg-gray-800/50 rounded-lg">
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-gray-200">
                          r/{r.nome}
                          <span className="text-gray-500 font-normal ml-2">
                            {r.inscritos.toLocaleString("pt-BR")} membros
                          </span>
                        </p>
                        {r.descricao && <p className="text-xs text-gray-500 truncate">{r.descricao}</p>}
                      </div>
                      <Button size="sm" variant={jaAdicionado ? "ghost" : "secondary"}
                        disabled={jaAdicionado} onClick={() => adicionarSubBusca(r.nome)}>
                        {jaAdicionado ? "Adicionado" : "+ Adicionar"}
                      </Button>
                    </div>
                  );
                })}
              </div>
            )}
            <p className="text-xs text-gray-600 mt-2">
              Lembre de clicar em <span className="text-gray-400">Salvar</span> após adicionar.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* APIs */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Integrações & Chaves de API</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="text-xs text-gray-400 mb-1 block">YouTube Data API v3</label>
            <Input type="password" placeholder="AIzaSy..." value={config.ytApiKey ?? ""}
              onChange={(e) => set("ytApiKey", e.target.value || null)} />
            <p className="text-xs text-gray-600 mt-1">Opcional. Melhora qualidade das tendências do YouTube.</p>
          </div>
          <div>
            <label className="text-xs text-gray-400 mb-1 block">Chave de IA</label>
            <div className="flex gap-2 mb-2">
              {["claude", "openai"].map((p) => (
                <button key={p} onClick={() => set("iaProvider", p)}
                  className={`px-3 py-1 rounded text-xs border ${config.iaProvider === p ? "border-red-600 text-red-400 bg-red-600/10" : "border-gray-700 text-gray-400"}`}>
                  {p === "claude" ? "Claude" : "OpenAI"}
                </button>
              ))}
            </div>
            <Input type="password" placeholder="sk-..." value={config.iaApiKey ?? ""}
              onChange={(e) => set("iaApiKey", e.target.value || null)} />
            <p className="text-xs text-gray-600 mt-1">Opcional. Sem chave, o sistema gera prompts para copiar gratuitamente.</p>
          </div>
        </CardContent>
      </Card>

      {/* Zona de perigo */}
      <Card className="border-red-900/50">
        <CardHeader>
          <CardTitle className="text-sm text-red-400">Zona de Perigo</CardTitle>
        </CardHeader>
        <CardContent>
          <Button
            variant="destructive"
            size="sm"
            onClick={() => {
              if (confirm("Isso redefinirá toda a configuração. Tem certeza?")) {
                fetch("/api/canal", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ configurado: false }),
                }).then(() => window.location.href = "/setup");
              }
            }}
          >
            <RotateCcw className="w-4 h-4" />
            Redefinir e reconfigurar canal
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
