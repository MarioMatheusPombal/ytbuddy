"use client";

import { useEffect, useState, useCallback } from "react";
import { Globe, Youtube, MessageSquare, RefreshCw, ExternalLink } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface Tendencia {
  id: number;
  titulo: string;
  descricao?: string;
  fonte: string;
  interesse?: number;
  url?: string;
  thumbnail?: string;
  criadoEm: string;
}

const FONTES = [
  { id: "all", label: "Todas" },
  { id: "google", label: "Google Trends", icon: Globe },
  { id: "youtube", label: "YouTube", icon: Youtube },
  { id: "reddit", label: "Reddit", icon: MessageSquare },
];

const FONTE_COLORS: Record<string, string> = {
  google: "bg-blue-500/10 text-blue-400 border-blue-500/20",
  youtube: "bg-red-500/10 text-red-400 border-red-500/20",
  reddit: "bg-orange-500/10 text-orange-400 border-orange-500/20",
};

export default function TendenciasPage() {
  const [tendencias, setTendencias] = useState<Tendencia[]>([]);
  const [fonte, setFonte] = useState("all");
  const [atualizando, setAtualizando] = useState(false);
  const [errosFontes, setErrosFontes] = useState<Record<string, string>>({});

  const carregar = useCallback(async () => {
    const url = fonte === "all" ? "/api/tendencias?limit=50" : `/api/tendencias?fonte=${fonte}&limit=30`;
    const res = await fetch(url);
    setTendencias(await res.json());
  }, [fonte]);

  useEffect(() => { carregar(); }, [carregar]);

  const atualizar = async () => {
    setAtualizando(true);
    const res = await fetch("/api/tendencias/atualizar", { method: "POST" });
    const json = await res.json().catch(() => ({}));
    setErrosFontes(json.erros ?? {});
    await carregar();
    setAtualizando(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">Explorador de Tendências</h1>
        <Button onClick={atualizar} disabled={atualizando} variant="outline" size="sm">
          <RefreshCw className={`w-4 h-4 ${atualizando ? "animate-spin" : ""}`} />
          {atualizando ? "Buscando..." : "Atualizar"}
        </Button>
      </div>

      {Object.keys(errosFontes).length > 0 && (
        <div className="p-3 rounded-lg border border-yellow-600/30 bg-yellow-600/10 text-sm space-y-1">
          {Object.entries(errosFontes).map(([f, msg]) => (
            <p key={f} className="text-yellow-400">
              <span className="font-medium capitalize">{f}:</span> {msg}
            </p>
          ))}
        </div>
      )}

      {/* Filtros de fonte */}
      <div className="flex gap-2">
        {FONTES.map((f) => (
          <button
            key={f.id}
            onClick={() => setFonte(f.id)}
            className={`px-4 py-2 rounded-lg text-sm font-medium border transition-colors ${fonte === f.id ? "border-red-600 bg-red-600/10 text-red-400" : "border-gray-700 text-gray-400 hover:border-gray-600"}`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Lista de tendências */}
      {tendencias.length === 0 ? (
        <Card>
          <CardContent className="text-center py-12">
            <Globe className="w-12 h-12 text-gray-700 mx-auto mb-4" />
            <p className="text-gray-400">Nenhuma tendência encontrada.</p>
            <p className="text-sm text-gray-600 mt-1">Clique em &quot;Atualizar&quot; para buscar as tendências do dia.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3">
          {tendencias.map((t, i) => (
            <div
              key={t.id}
              className="flex items-start gap-4 p-4 bg-gray-900 rounded-xl border border-gray-800 hover:border-gray-700 transition-colors"
            >
              <div className="flex items-center justify-center w-8 h-8 bg-gray-800 rounded-lg shrink-0 text-sm font-bold text-gray-400">
                {i + 1}
              </div>

              {t.thumbnail && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={t.thumbnail} alt="" className="w-16 h-10 object-cover rounded shrink-0" />
              )}

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${FONTE_COLORS[t.fonte] ?? ""}`}>
                    {t.fonte}
                  </span>
                  {t.interesse && (
                    <div className="flex items-center gap-1">
                      <div className="h-1.5 bg-gray-800 rounded-full w-16">
                        <div className="h-full bg-red-500 rounded-full" style={{ width: `${t.interesse}%` }} />
                      </div>
                      <span className="text-xs text-gray-500">{t.interesse}</span>
                    </div>
                  )}
                </div>
                {t.url ? (
                  <a href={t.url} target="_blank" rel="noopener noreferrer" className="text-sm text-gray-100 hover:text-white font-medium flex items-center gap-1 group">
                    {t.titulo}
                    <ExternalLink className="w-3 h-3 text-gray-600 group-hover:text-gray-400 shrink-0" />
                  </a>
                ) : (
                  <p className="text-sm text-gray-100 font-medium">{t.titulo}</p>
                )}
                {t.descricao && <p className="text-xs text-gray-500 mt-0.5">{t.descricao}</p>}
              </div>

              <Button
                size="sm"
                variant="ghost"
                className="shrink-0 text-xs"
                onClick={() => {
                  const url = `/roteiro?tema=${encodeURIComponent(t.titulo)}&contexto=${encodeURIComponent(t.descricao ?? "")}`;
                  window.location.href = url;
                }}
              >
                Criar roteiro
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
