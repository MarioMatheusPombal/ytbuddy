"use client";

import { useEffect, useState, useCallback } from "react";
import { TrendingUp, RefreshCw, CalendarDays, Youtube, MessageSquare, Globe } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";

interface Tendencia {
  id: number;
  titulo: string;
  descricao?: string;
  fonte: string;
  interesse?: number;
  url?: string;
  thumbnail?: string;
}

interface Postagem {
  id: number;
  titulo?: string;
  dataAlvo: string;
  status: string;
  tipoVideo?: string;
  temaSugerido?: string;
}

const FONTE_CONFIG: Record<string, { label: string; icon: React.ElementType; color: string }> = {
  google: { label: "Google", icon: Globe, color: "text-blue-400" },
  youtube: { label: "YouTube", icon: Youtube, color: "text-red-400" },
  reddit: { label: "Reddit", icon: MessageSquare, color: "text-orange-400" },
};

const STATUS_CONFIG: Record<string, string> = {
  planejado: "secondary",
  roteiro: "warning",
  gravado: "default",
  publicado: "success",
};

export default function DashboardPage() {
  const [tendencias, setTendencias] = useState<Tendencia[]>([]);
  const [postagens, setPostagens] = useState<Postagem[]>([]);
  const [canal, setCanal] = useState<{ nome: string; nicho: string } | null>(null);
  const [atualizando, setAtualizando] = useState(false);
  const [ultimaAt, setUltimaAt] = useState<string>("");
  const [errosFontes, setErrosFontes] = useState<Record<string, string>>({});

  const carregarDados = useCallback(async () => {
    const [tRes, pRes, cRes] = await Promise.all([
      fetch("/api/tendencias?limit=12"),
      fetch("/api/calendario"),
      fetch("/api/canal"),
    ]);
    setTendencias(await tRes.json());
    const posts: Postagem[] = await pRes.json();
    setPostagens(posts.slice(0, 4));
    setCanal(await cRes.json());
  }, []);

  useEffect(() => { carregarDados(); }, [carregarDados]);

  const atualizar = async () => {
    setAtualizando(true);
    const res = await fetch("/api/tendencias/atualizar", { method: "POST" });
    const json = await res.json().catch(() => ({}));
    setErrosFontes(json.erros ?? {});
    await carregarDados();
    setUltimaAt(new Date().toLocaleTimeString("pt-BR"));
    setAtualizando(false);
  };

  const googleItems = tendencias.filter((t) => t.fonte === "google").slice(0, 4);
  const youtubeItems = tendencias.filter((t) => t.fonte === "youtube").slice(0, 4);
  const redditItems = tendencias.filter((t) => t.fonte === "reddit").slice(0, 4);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">
            {canal ? `Canal: ${canal.nome}` : "Dashboard"}
          </h1>
          {canal && <p className="text-gray-400 text-sm mt-0.5">Nicho: {canal.nicho}</p>}
        </div>
        <div className="flex items-center gap-3">
          {ultimaAt && (
            <span className="text-xs text-gray-500">Atualizado às {ultimaAt}</span>
          )}
          <Button onClick={atualizar} disabled={atualizando} variant="outline" size="sm">
            <RefreshCw className={`w-4 h-4 ${atualizando ? "animate-spin" : ""}`} />
            {atualizando ? "Atualizando..." : "Atualizar Agora"}
          </Button>
        </div>
      </div>

      {Object.keys(errosFontes).length > 0 && (
        <div className="p-3 rounded-lg border border-yellow-600/30 bg-yellow-600/10 text-sm space-y-1">
          {Object.entries(errosFontes).map(([fonte, msg]) => (
            <p key={fonte} className="text-yellow-400">
              <span className="font-medium capitalize">{fonte}:</span> {msg}
            </p>
          ))}
        </div>
      )}

      {/* Stats rápidas */}
      <div className="grid grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center gap-3">
              <TrendingUp className="w-8 h-8 text-red-400" />
              <div>
                <p className="text-2xl font-bold text-white">{tendencias.length}</p>
                <p className="text-xs text-gray-400">Tendências encontradas</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center gap-3">
              <CalendarDays className="w-8 h-8 text-blue-400" />
              <div>
                <p className="text-2xl font-bold text-white">{postagens.filter(p => p.status === "planejado").length}</p>
                <p className="text-xs text-gray-400">Postagens planejadas</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center gap-3">
              <Globe className="w-8 h-8 text-green-400" />
              <div>
                <p className="text-2xl font-bold text-white">{googleItems.length + youtubeItems.length + redditItems.length}</p>
                <p className="text-xs text-gray-400">Fontes monitoradas</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tendências por fonte */}
      <div className="grid grid-cols-3 gap-4">
        {([["google", googleItems], ["youtube", youtubeItems], ["reddit", redditItems]] as [string, Tendencia[]][]).map(([fonte, items]) => {
          const cfg = FONTE_CONFIG[fonte];
          const Icon = cfg.icon;
          return (
            <Card key={fonte}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-sm">
                  <Icon className={`w-4 h-4 ${cfg.color}`} />
                  {cfg.label} Trends
                </CardTitle>
              </CardHeader>
              <CardContent>
                {items.length === 0 ? (
                  <p className="text-xs text-gray-500 text-center py-4">Nenhuma tendência. Clique em &quot;Atualizar Agora&quot;.</p>
                ) : (
                  <ul className="space-y-2">
                    {items.map((t) => (
                      <li key={t.id} className="flex items-start gap-2">
                        <div className="flex-1 min-w-0">
                          {t.url ? (
                            <a href={t.url} target="_blank" rel="noopener noreferrer" className="text-xs text-gray-200 hover:text-white line-clamp-2 leading-relaxed">{t.titulo}</a>
                          ) : (
                            <p className="text-xs text-gray-200 line-clamp-2 leading-relaxed">{t.titulo}</p>
                          )}
                          {t.descricao && <p className="text-xs text-gray-500 mt-0.5 truncate">{t.descricao}</p>}
                        </div>
                        {t.interesse && (
                          <span className="text-xs text-gray-600 shrink-0">{t.interesse}</span>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Próximas postagens */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CalendarDays className="w-4 h-4 text-blue-400" />
            Próximas postagens
          </CardTitle>
        </CardHeader>
        <CardContent>
          {postagens.length === 0 ? (
            <p className="text-sm text-gray-500 text-center py-4">Nenhuma postagem planejada. Configure o calendário.</p>
          ) : (
            <div className="space-y-3">
              {postagens.map((p) => (
                <div key={p.id} className="flex items-center gap-4 p-3 bg-gray-800/50 rounded-lg">
                  <div className="text-center shrink-0 w-14">
                    <p className="text-xs text-gray-500">
                      {new Date(p.dataAlvo).toLocaleDateString("pt-BR", { weekday: "short" })}
                    </p>
                    <p className="text-sm font-bold text-white">{formatDate(p.dataAlvo)}</p>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-gray-200 font-medium truncate">{p.titulo ?? p.temaSugerido ?? "Sem título"}</p>
                    {p.tipoVideo && <p className="text-xs text-gray-500 capitalize">{p.tipoVideo}</p>}
                  </div>
                  <Badge variant={STATUS_CONFIG[p.status] as "default" | "secondary" | "success" | "warning" | "outline"}>
                    {p.status}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
