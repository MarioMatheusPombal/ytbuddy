"use client";

import { useEffect, useState, useCallback } from "react";
import { Sparkles, Copy, Check, RefreshCw, FileText, CalendarDays, TrendingUp } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

interface EstrategiaResponse {
  prompt: string;
  stats: { roteiros: number; postagens: number; tendencias: number };
}

export default function EstrategiaPage() {
  const [dados, setDados] = useState<EstrategiaResponse | null>(null);
  const [erro, setErro] = useState<string>("");
  const [copiado, setCopiado] = useState(false);
  const [atualizando, setAtualizando] = useState(false);

  const carregar = useCallback(async () => {
    setErro("");
    const res = await fetch("/api/estrategia");
    const json = await res.json();
    if (!res.ok) {
      setErro(json.error ?? "Erro ao gerar o prompt");
      return;
    }
    setDados(json);
  }, []);

  useEffect(() => { carregar(); }, [carregar]);

  const atualizarTendencias = async () => {
    setAtualizando(true);
    await fetch("/api/tendencias/atualizar", { method: "POST" });
    await carregar();
    setAtualizando(false);
  };

  const copiar = async () => {
    if (!dados) return;
    await navigator.clipboard.writeText(dados.prompt);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2500);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-yellow-400" />
            Estratégia com IA
          </h1>
          <p className="text-gray-400 text-sm mt-1">
            Prompt completo com o perfil do canal, vídeos já feitos e tendências de hoje —
            copie e cole no Claude, ChatGPT ou Gemini para receber 10 ideias de vídeos estratégicas.
          </p>
        </div>
        <div className="flex gap-2 shrink-0">
          <Button variant="outline" size="sm" onClick={atualizarTendencias} disabled={atualizando}>
            <RefreshCw className={`w-4 h-4 ${atualizando ? "animate-spin" : ""}`} />
            {atualizando ? "Atualizando..." : "Atualizar tendências"}
          </Button>
          <Button size="sm" onClick={copiar} disabled={!dados}>
            {copiado ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            {copiado ? "Copiado!" : "Copiar prompt"}
          </Button>
        </div>
      </div>

      {/* O que o prompt inclui */}
      {dados && (
        <div className="grid grid-cols-3 gap-4">
          {[
            { icon: FileText, label: "Roteiros no histórico", valor: dados.stats.roteiros, cor: "text-blue-400" },
            { icon: CalendarDays, label: "Postagens no calendário", valor: dados.stats.postagens, cor: "text-green-400" },
            { icon: TrendingUp, label: "Tendências incluídas", valor: dados.stats.tendencias, cor: "text-red-400" },
          ].map(({ icon: Icon, label, valor, cor }) => (
            <Card key={label}>
              <CardContent className="pt-5">
                <div className="flex items-center gap-3">
                  <Icon className={`w-8 h-8 ${cor}`} />
                  <div>
                    <p className="text-2xl font-bold text-white">{valor}</p>
                    <p className="text-xs text-gray-400">{label}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {dados && dados.stats.tendencias === 0 && (
        <div className="p-3 rounded-lg border border-yellow-600/30 bg-yellow-600/10 text-yellow-400 text-sm">
          Nenhuma tendência no banco — clique em &quot;Atualizar tendências&quot; antes de copiar
          para o prompt sair completo.
        </div>
      )}

      {erro && (
        <div className="p-3 rounded-lg border border-red-600/30 bg-red-600/10 text-red-400 text-sm">
          {erro}
        </div>
      )}

      {/* Prompt */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Prompt gerado</CardTitle>
        </CardHeader>
        <CardContent>
          {!dados ? (
            <p className="text-sm text-gray-500 py-8 text-center">Gerando prompt...</p>
          ) : (
            <pre className="text-xs text-gray-300 bg-gray-950 border border-gray-800 rounded-lg p-4 whitespace-pre-wrap max-h-[60vh] overflow-y-auto font-mono leading-relaxed">
              {dados.prompt}
            </pre>
          )}
        </CardContent>
      </Card>

      {/* Como usar */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Como usar</CardTitle>
        </CardHeader>
        <CardContent>
          <ol className="text-sm text-gray-400 space-y-2 list-decimal list-inside">
            <li>Clique em <span className="text-gray-200">&quot;Atualizar tendências&quot;</span> para incluir os dados de hoje.</li>
            <li>Copie o prompt e cole no <span className="text-gray-200">Claude.ai, ChatGPT ou Gemini</span>.</li>
            <li>Opcional: antes de enviar, cole no final os dados do <span className="text-gray-200">YouTube Studio</span> (views, CTR, retenção) para uma análise muito mais precisa.</li>
            <li>Escolha as ideias sugeridas e crie os roteiros em <span className="text-gray-200">Criar Vídeo</span>.</li>
          </ol>
        </CardContent>
      </Card>
    </div>
  );
}
