"use client";

import { useEffect, useState, useCallback } from "react";
import { CalendarDays, Plus, RefreshCw } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select } from "@/components/ui/select";
import { formatDate } from "@/lib/utils";

interface Postagem {
  id: number;
  titulo?: string;
  dataAlvo: string;
  status: string;
  tipoVideo?: string;
  temaSugerido?: string;
  notas?: string;
  roteiro?: { titulo: string; status: string } | null;
}

const STATUS_OPCOES = ["planejado", "roteiro", "gravado", "publicado"];
const STATUS_COLORS: Record<string, "default" | "secondary" | "success" | "warning" | "outline"> = {
  planejado: "secondary",
  roteiro: "warning",
  gravado: "default",
  publicado: "success",
};

const TIPO_ICONS: Record<string, string> = {
  tendencia: "🔥",
  tutorial: "📚",
  lista: "📋",
  analise: "🔍",
  bastidores: "🎬",
};

export default function CalendarioPage() {
  const [postagens, setPostagens] = useState<Postagem[]>([]);
  const [gerando, setGerando] = useState(false);

  const carregar = useCallback(async () => {
    const res = await fetch("/api/calendario");
    setPostagens(await res.json());
  }, []);

  useEffect(() => { carregar(); }, [carregar]);

  const gerarCalendario = async () => {
    setGerando(true);
    await fetch("/api/calendario", { method: "POST" });
    await carregar();
    setGerando(false);
  };

  const atualizarStatus = async (id: number, status: string) => {
    await fetch("/api/calendario", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    setPostagens((prev) => prev.map((p) => p.id === id ? { ...p, status } : p));
  };

  const excluir = async (id: number) => {
    await fetch(`/api/calendario?id=${id}`, { method: "DELETE" });
    await carregar();
  };

  // Agrupar por semana
  const postagensPorSemana = postagens.reduce<Record<string, Postagem[]>>((acc, p) => {
    const d = new Date(p.dataAlvo);
    const startOfWeek = new Date(d);
    startOfWeek.setDate(d.getDate() - d.getDay() + 1);
    const key = startOfWeek.toISOString().split("T")[0];
    if (!acc[key]) acc[key] = [];
    acc[key].push(p);
    return acc;
  }, {});

  const semanas = Object.entries(postagensPorSemana).sort(([a], [b]) => a.localeCompare(b));

  const stats = {
    total: postagens.length,
    planejados: postagens.filter((p) => p.status === "planejado").length,
    publicados: postagens.filter((p) => p.status === "publicado").length,
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">Calendário de Postagens</h1>
        <Button onClick={gerarCalendario} disabled={gerando} variant="outline" size="sm">
          <RefreshCw className={`w-4 h-4 ${gerando ? "animate-spin" : ""}`} />
          {gerando ? "Gerando..." : "Gerar/Atualizar Calendário"}
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: "Total planejado", value: stats.total, color: "text-white" },
          { label: "Pendentes", value: stats.planejados, color: "text-yellow-400" },
          { label: "Publicados", value: stats.publicados, color: "text-green-400" },
        ].map((s) => (
          <Card key={s.label}>
            <CardContent className="pt-4 pb-4">
              <p className={`text-3xl font-bold ${s.color}`}>{s.value}</p>
              <p className="text-xs text-gray-500 mt-1">{s.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Calendário por semana */}
      {semanas.length === 0 ? (
        <Card>
          <CardContent className="text-center py-16">
            <CalendarDays className="w-12 h-12 text-gray-700 mx-auto mb-4" />
            <p className="text-gray-400 mb-4">Nenhuma postagem planejada ainda.</p>
            <Button onClick={gerarCalendario} disabled={gerando}>
              <Plus className="w-4 h-4" />
              Gerar Calendário Estratégico
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {semanas.map(([semanaKey, posts]) => {
            const semanaDate = new Date(semanaKey + "T12:00:00");
            const fimSemana = new Date(semanaDate);
            fimSemana.setDate(semanaDate.getDate() + 6);
            return (
              <Card key={semanaKey}>
                <CardHeader>
                  <CardTitle className="text-sm flex items-center gap-2">
                    <CalendarDays className="w-4 h-4 text-blue-400" />
                    Semana de {formatDate(semanaDate)} a {formatDate(fimSemana)}
                    <Badge variant="secondary" className="ml-auto">{posts.length} vídeo{posts.length !== 1 ? "s" : ""}</Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {posts.map((p) => (
                      <div key={p.id} className="flex items-start gap-3 p-3 bg-gray-800/50 rounded-lg">
                        <div className="text-xl shrink-0">{TIPO_ICONS[p.tipoVideo ?? ""] ?? "📹"}</div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <p className="text-sm font-medium text-white truncate">
                              {p.titulo ?? p.temaSugerido ?? "Sem título"}
                            </p>
                            {p.roteiro && (
                              <Badge variant="success" className="text-xs shrink-0">
                                Roteiro: {p.roteiro.titulo}
                              </Badge>
                            )}
                          </div>
                          <div className="flex items-center gap-2 text-xs text-gray-500">
                            <span>{formatDate(p.dataAlvo)}</span>
                            {p.tipoVideo && <span className="capitalize">• {p.tipoVideo}</span>}
                          </div>
                          {p.temaSugerido && !p.titulo && (
                            <p className="text-xs text-gray-600 mt-1 italic">{p.temaSugerido}</p>
                          )}
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <Select
                            value={p.status}
                            onChange={(e) => atualizarStatus(p.id, e.target.value)}
                            className="h-7 text-xs py-0 w-28"
                          >
                            {STATUS_OPCOES.map((s) => (
                              <option key={s} value={s}>{s}</option>
                            ))}
                          </Select>
                          <Badge variant={STATUS_COLORS[p.status]}>
                            {p.status}
                          </Badge>
                          <button onClick={() => excluir(p.id)} className="text-gray-600 hover:text-red-400 text-xs transition-colors">✕</button>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
