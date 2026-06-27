"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Youtube, ChevronRight, ChevronLeft, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { sugerirSubreddits } from "@/lib/scraping/reddit";

const ETAPAS = [
  "Canal", "Palavras-chave", "Tom & Estilo", "Postagens", "Integrações"
];

const NICHOS = [
  "Tecnologia", "Games", "Finanças", "Saúde & Fitness", "Educação",
  "Entretenimento", "Culinária", "Esportes", "Viagem", "Música", "Outro",
];

const TONS = ["Informal e descontraído", "Educativo e didático", "Profissional e sério", "Motivacional", "Humorístico"];
const ESTILOS = ["Entretenimento", "Educativo", "Misto (info-entretenimento)", "Tutorial/How-to", "Vlog/Bastidores"];
const FREQUENCIAS = ["1/semana", "2/semana", "3/semana", "Diário"];
const DIAS = ["Segunda", "Terca", "Quarta", "Quinta", "Sexta", "Sabado", "Domingo"];

interface FormData {
  nome: string;
  nicho: string;
  nichoCustom: string;
  keywords: string;
  publico: string;
  regiao: string;
  tom: string;
  estilo: string;
  frequencia: string;
  diasSemana: string[];
  subreddits: string;
  ytApiKey: string;
  iaApiKey: string;
  iaProvider: string;
}

export default function SetupPage() {
  const router = useRouter();
  const [etapa, setEtapa] = useState(0);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState<FormData>({
    nome: "", nicho: "", nichoCustom: "", keywords: "", publico: "",
    regiao: "BR", tom: TONS[0], estilo: ESTILOS[0], frequencia: "1/semana",
    diasSemana: ["Quarta"], subreddits: "", ytApiKey: "", iaApiKey: "", iaProvider: "claude",
  });

  const set = (field: keyof FormData, value: string | string[]) =>
    setForm((f) => ({ ...f, [field]: value }));

  const toggleDia = (dia: string) => {
    set(
      "diasSemana",
      form.diasSemana.includes(dia)
        ? form.diasSemana.filter((d) => d !== dia)
        : [...form.diasSemana, dia]
    );
  };

  const handleNichoChange = (nicho: string) => {
    set("nicho", nicho);
    if (nicho !== "Outro") {
      const subs = sugerirSubreddits(nicho).join(", ");
      set("subreddits", subs);
    }
  };

  const avancar = () => {
    if (etapa < ETAPAS.length - 1) setEtapa((e) => e + 1);
  };
  const voltar = () => {
    if (etapa > 0) setEtapa((e) => e - 1);
  };

  const concluir = async () => {
    setLoading(true);
    try {
      const nichoFinal = form.nicho === "Outro" ? form.nichoCustom : form.nicho;
      const payload = {
        nome: form.nome,
        nicho: nichoFinal,
        keywords: form.keywords.split(",").map((k) => k.trim()).filter(Boolean),
        publico: form.publico,
        regiao: form.regiao,
        tom: form.tom,
        estilo: form.estilo,
        frequencia: form.frequencia,
        diasSemana: form.diasSemana,
        subreddits: form.subreddits.split(",").map((s) => s.trim()).filter(Boolean),
        ytApiKey: form.ytApiKey || null,
        iaApiKey: form.iaApiKey || null,
        iaProvider: form.iaProvider || null,
        configurado: true,
      };

      await fetch("/api/canal", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      await fetch("/api/calendario", { method: "POST" });
      await fetch("/api/tendencias/atualizar", { method: "POST" });
      router.push("/dashboard");
    } catch {
      setLoading(false);
    }
  };

  const progresso = ((etapa + 1) / ETAPAS.length) * 100;

  return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center p-4">
      <div className="w-full max-w-xl">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-12 h-12 bg-red-600 rounded-xl mb-4">
            <Youtube className="w-7 h-7 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-white">YT Channel System</h1>
          <p className="text-gray-400 text-sm mt-1">Configure seu canal para começar</p>
        </div>

        {/* Progress */}
        <div className="mb-6">
          <div className="flex justify-between text-xs text-gray-500 mb-2">
            {ETAPAS.map((e, i) => (
              <span key={e} className={i === etapa ? "text-red-400 font-medium" : i < etapa ? "text-green-400" : ""}>{e}</span>
            ))}
          </div>
          <div className="h-1.5 bg-gray-800 rounded-full">
            <div className="h-full bg-red-600 rounded-full transition-all duration-300" style={{ width: `${progresso}%` }} />
          </div>
        </div>

        {/* Card */}
        <div className="bg-gray-900 rounded-2xl border border-gray-800 p-6">
          {etapa === 0 && (
            <div className="space-y-4">
              <h2 className="text-lg font-semibold">Sobre o canal</h2>
              <div>
                <label className="text-sm text-gray-400 mb-1.5 block">Nome do canal *</label>
                <Input placeholder="Ex: TechBrasil" value={form.nome} onChange={(e) => set("nome", e.target.value)} />
              </div>
              <div>
                <label className="text-sm text-gray-400 mb-1.5 block">Nicho principal *</label>
                <Select value={form.nicho} onChange={(e) => handleNichoChange(e.target.value)}>
                  <option value="">Selecione...</option>
                  {NICHOS.map((n) => <option key={n} value={n}>{n}</option>)}
                </Select>
              </div>
              {form.nicho === "Outro" && (
                <div>
                  <label className="text-sm text-gray-400 mb-1.5 block">Descreva o nicho *</label>
                  <Input placeholder="Ex: Cosplay e cultura nerd" value={form.nichoCustom} onChange={(e) => set("nichoCustom", e.target.value)} />
                </div>
              )}
              <div>
                <label className="text-sm text-gray-400 mb-1.5 block">Público-alvo *</label>
                <Input placeholder="Ex: Jovens de 18-30 anos interessados em tecnologia" value={form.publico} onChange={(e) => set("publico", e.target.value)} />
              </div>
              <div>
                <label className="text-sm text-gray-400 mb-1.5 block">Região do público</label>
                <Select value={form.regiao} onChange={(e) => set("regiao", e.target.value)}>
                  <option value="BR">Brasil</option>
                  <option value="PT">Portugal</option>
                  <option value="US">EUA</option>
                  <option value="GLOBAL">Global</option>
                </Select>
              </div>
            </div>
          )}

          {etapa === 1 && (
            <div className="space-y-4">
              <h2 className="text-lg font-semibold">Palavras-chave</h2>
              <div>
                <label className="text-sm text-gray-400 mb-1.5 block">Keywords principais (separadas por vírgula) *</label>
                <Input placeholder="Ex: inteligência artificial, automação, produtividade" value={form.keywords} onChange={(e) => set("keywords", e.target.value)} />
                <p className="text-xs text-gray-600 mt-1">Até 10 palavras-chave. Usadas para filtrar tendências relevantes.</p>
              </div>
              <div>
                <label className="text-sm text-gray-400 mb-1.5 block">Subreddits para monitorar (separados por vírgula)</label>
                <Input placeholder="Ex: brasil, technology, artificial" value={form.subreddits} onChange={(e) => set("subreddits", e.target.value)} />
                <p className="text-xs text-gray-600 mt-1">Sugeridos automaticamente com base no nicho. Pode editar.</p>
              </div>
            </div>
          )}

          {etapa === 2 && (
            <div className="space-y-4">
              <h2 className="text-lg font-semibold">Tom & Estilo</h2>
              <div>
                <label className="text-sm text-gray-400 mb-1.5 block">Tom de voz *</label>
                <div className="space-y-2">
                  {TONS.map((t) => (
                    <label key={t} className="flex items-center gap-3 p-3 rounded-lg border border-gray-800 cursor-pointer hover:border-gray-700 transition-colors">
                      <input type="radio" name="tom" value={t} checked={form.tom === t} onChange={() => set("tom", t)} className="text-red-600" />
                      <span className="text-sm text-gray-300">{t}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-sm text-gray-400 mb-1.5 block">Estilo do conteúdo *</label>
                <Select value={form.estilo} onChange={(e) => set("estilo", e.target.value)}>
                  {ESTILOS.map((e) => <option key={e} value={e}>{e}</option>)}
                </Select>
              </div>
            </div>
          )}

          {etapa === 3 && (
            <div className="space-y-4">
              <h2 className="text-lg font-semibold">Plano de postagens</h2>
              <div>
                <label className="text-sm text-gray-400 mb-1.5 block">Frequência de postagem *</label>
                <div className="grid grid-cols-2 gap-2">
                  {FREQUENCIAS.map((f) => (
                    <button
                      key={f}
                      onClick={() => set("frequencia", f)}
                      className={`p-3 rounded-lg border text-sm transition-colors ${form.frequencia === f ? "border-red-600 bg-red-600/10 text-red-400" : "border-gray-700 text-gray-400 hover:border-gray-600"}`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-sm text-gray-400 mb-1.5 block">Dias preferidos para postar *</label>
                <div className="flex flex-wrap gap-2">
                  {DIAS.map((d) => (
                    <button
                      key={d}
                      onClick={() => toggleDia(d)}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${form.diasSemana.includes(d) ? "border-red-600 bg-red-600/10 text-red-400" : "border-gray-700 text-gray-400 hover:border-gray-600"}`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {etapa === 4 && (
            <div className="space-y-4">
              <h2 className="text-lg font-semibold">Integrações opcionais</h2>
              <p className="text-sm text-gray-400">Todos os campos são opcionais. O sistema funciona sem eles.</p>
              <div>
                <label className="text-sm text-gray-400 mb-1.5 block">Chave YouTube Data API v3</label>
                <Input type="password" placeholder="AIzaSy..." value={form.ytApiKey} onChange={(e) => set("ytApiKey", e.target.value)} />
                <p className="text-xs text-gray-600 mt-1">Melhora a busca de tendências no YouTube. Obter em console.cloud.google.com</p>
              </div>
              <div>
                <label className="text-sm text-gray-400 mb-1.5 block">Chave API de IA (para geração direta)</label>
                <div className="flex gap-2 mb-2">
                  {["claude", "openai"].map((p) => (
                    <button key={p} onClick={() => set("iaProvider", p)}
                      className={`px-3 py-1 rounded text-xs border ${form.iaProvider === p ? "border-red-600 text-red-400 bg-red-600/10" : "border-gray-700 text-gray-400"}`}>
                      {p === "claude" ? "Claude (Anthropic)" : "OpenAI / ChatGPT"}
                    </button>
                  ))}
                </div>
                <Input type="password" placeholder="sk-ant-... ou sk-..." value={form.iaApiKey} onChange={(e) => set("iaApiKey", e.target.value)} />
                <p className="text-xs text-gray-600 mt-1">Se não informar, o sistema gera o prompt para você copiar para a IA gratuitamente.</p>
              </div>

              <div className="bg-gray-800/50 rounded-lg p-4 mt-4">
                <h3 className="text-sm font-medium text-white mb-3">Resumo da configuração</h3>
                <div className="space-y-1 text-xs text-gray-400">
                  <p>Canal: <span className="text-white">{form.nome}</span></p>
                  <p>Nicho: <span className="text-white">{form.nicho === "Outro" ? form.nichoCustom : form.nicho}</span></p>
                  <p>Tom: <span className="text-white">{form.tom}</span></p>
                  <p>Frequência: <span className="text-white">{form.frequencia}</span></p>
                  <p>Dias: <span className="text-white">{form.diasSemana.join(", ")}</span></p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Navigation */}
        <div className="flex justify-between mt-4">
          <Button variant="outline" onClick={voltar} disabled={etapa === 0}>
            <ChevronLeft className="w-4 h-4" /> Voltar
          </Button>
          {etapa < ETAPAS.length - 1 ? (
            <Button onClick={avancar} disabled={etapa === 0 && (!form.nome || !form.nicho || !form.publico)}>
              Próximo <ChevronRight className="w-4 h-4" />
            </Button>
          ) : (
            <Button onClick={concluir} disabled={loading}>
              {loading ? "Configurando..." : <><Check className="w-4 h-4" /> Concluir</>}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
