"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import {
  Mic, MicOff, ZoomIn, ZoomOut, FlipHorizontal, Maximize, Minimize, Play, Pause, RotateCcw
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

interface Roteiro {
  id: number;
  titulo: string;
  corpo?: string;
}

export default function TeleprompterPage() {
  const [roteiros, setRoteiros] = useState<Roteiro[]>([]);
  const [textoManual, setTextoManual] = useState("");
  const [roteiroId, setRoteiroId] = useState<number | null>(null);
  const [texto, setTexto] = useState("");
  const [ativo, setAtivo] = useState(false);
  const [espelho, setEspelho] = useState(false);
  const [telaCheia, setTelaCheia] = useState(false);
  const [tamanhoFonte, setTamanhoFonte] = useState(32);
  const [velocidade, setVelocidade] = useState(0);
  const [modoVoz, setModoVoz] = useState(false);
  const [reconhecendo, setReconhecendo] = useState(false);
  const [erroVoz, setErroVoz] = useState("");
  const [posicao, setPosicao] = useState(0);
  const [palavrasReconhecidas, setPalavrasReconhecidas] = useState("");

  const containerRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const recognitionRef = useRef<any>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    fetch("/api/roteiro").then((r) => r.json()).then(setRoteiros);
  }, []);

  // Scroll manual automático
  useEffect(() => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    if (ativo && velocidade > 0 && !modoVoz) {
      intervalRef.current = setInterval(() => {
        if (scrollRef.current) {
          scrollRef.current.scrollTop += velocidade * 0.5;
        }
      }, 50);
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [ativo, velocidade, modoVoz]);

  const iniciarVoz = useCallback(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) {
      setErroVoz("Reconhecimento de voz não suportado. Use Chrome ou Edge.");
      return;
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const recognition: any = new SR();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "pt-BR";

    const palavras = texto.toLowerCase().split(/\s+/).filter(Boolean);
    let idxAtual = 0;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    recognition.onresult = (event: any) => {
      const transcrito = Array.from(event.results)
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        .map((r: any) => r[0].transcript)
        .join(" ")
        .toLowerCase();

      setPalavrasReconhecidas(transcrito.split(" ").slice(-3).join(" "));

      const palavrasTranscritas = transcrito.split(/\s+/);
      for (const palavra of palavrasTranscritas.slice(-5)) {
        for (let i = idxAtual; i < Math.min(idxAtual + 20, palavras.length); i++) {
          const similares = levenshtein(palavra, palavras[i]) <= 2;
          if (similares || palavras[i].includes(palavra) || palavra.includes(palavras[i])) {
            idxAtual = i + 1;
            const progresso = (idxAtual / palavras.length);
            if (scrollRef.current) {
              const totalScroll = scrollRef.current.scrollHeight - scrollRef.current.clientHeight;
              scrollRef.current.scrollTop = totalScroll * progresso;
              setPosicao(Math.round(progresso * 100));
            }
            break;
          }
        }
      }
    };

    recognition.onerror = () => setErroVoz("Erro no microfone. Verifique as permissões.");
    recognition.onend = () => { setReconhecendo(false); };

    recognition.start();
    recognitionRef.current = recognition;
    setReconhecendo(true);
    setErroVoz("");
  }, [texto]);

  const pararVoz = useCallback(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (recognitionRef.current as any)?.stop();
    setReconhecendo(false);
  }, []);

  const toggleTelaCheia = () => {
    if (!telaCheia) {
      containerRef.current?.requestFullscreen?.();
    } else {
      document.exitFullscreen?.();
    }
    setTelaCheia((v) => !v);
  };

  const resetar = () => {
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
    setPosicao(0);
    setPalavrasReconhecidas("");
    pararVoz();
    setAtivo(false);
  };

  const carregarRoteiro = (id: number) => {
    const r = roteiros.find((r) => r.id === id);
    if (r?.corpo) {
      setTexto(r.corpo);
      setRoteiroId(id);
    }
  };

  const aplicarTextoManual = () => {
    if (textoManual.trim()) {
      setTexto(textoManual);
      setRoteiroId(null);
    }
  };

  const linhas = texto.split("\n");

  return (
    <div ref={containerRef} className={`space-y-4 ${telaCheia ? "fixed inset-0 z-50 bg-gray-950 p-6" : ""}`}>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">Teleprompter</h1>
        <div className="flex gap-2 flex-wrap justify-end">
          <Button variant="outline" size="sm" onClick={() => setEspelho((v) => !v)} className={espelho ? "border-red-500 text-red-400" : ""}>
            <FlipHorizontal className="w-4 h-4" />
            {espelho ? "Espelho ON" : "Espelho"}
          </Button>
          <Button variant="outline" size="sm" onClick={toggleTelaCheia}>
            {telaCheia ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
            {telaCheia ? "Sair" : "Tela Cheia"}
          </Button>
          <Button variant="outline" size="sm" onClick={resetar}>
            <RotateCcw className="w-4 h-4" /> Reset
          </Button>
        </div>
      </div>

      {/* Configuração do texto */}
      {!telaCheia && (
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-xs text-gray-400">Importar roteiro salvo</label>
            <select
              className="w-full h-9 rounded-lg border border-gray-700 bg-gray-800 px-3 text-sm text-gray-200"
              onChange={(e) => carregarRoteiro(Number(e.target.value))}
              value={roteiroId ?? ""}
            >
              <option value="">Selecionar roteiro...</option>
              {roteiros.map((r) => (
                <option key={r.id} value={r.id}>{r.titulo}</option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <label className="text-xs text-gray-400">Ou cole seu texto</label>
            <div className="flex gap-2">
              <Textarea
                placeholder="Cole o roteiro aqui..."
                value={textoManual}
                onChange={(e) => setTextoManual(e.target.value)}
                className="min-h-[36px] h-9 py-2"
              />
              <Button variant="secondary" size="sm" onClick={aplicarTextoManual}>Usar</Button>
            </div>
          </div>
        </div>
      )}

      {/* Controles */}
      <div className="flex items-center gap-3 flex-wrap">
        <Button
          variant="outline"
          size="sm"
          onClick={() => setTamanhoFonte((s) => Math.max(16, s - 4))}
        >
          <ZoomOut className="w-4 h-4" />
        </Button>
        <span className="text-xs text-gray-400">{tamanhoFonte}px</span>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setTamanhoFonte((s) => Math.min(72, s + 4))}
        >
          <ZoomIn className="w-4 h-4" />
        </Button>

        <div className="h-4 w-px bg-gray-700" />

        <span className="text-xs text-gray-400">Velocidade:</span>
        {[0, 1, 2, 3, 5].map((v) => (
          <button key={v}
            onClick={() => setVelocidade(v)}
            className={`px-2.5 py-1 rounded text-xs border transition-colors ${velocidade === v ? "border-red-600 text-red-400 bg-red-600/10" : "border-gray-700 text-gray-400"}`}
          >
            {v === 0 ? "Pausa" : `${v}×`}
          </button>
        ))}

        <div className="h-4 w-px bg-gray-700" />

        <Button
          size="sm"
          variant={ativo ? "secondary" : "default"}
          onClick={() => setAtivo((v) => !v)}
          disabled={!texto}
        >
          {ativo ? <><Pause className="w-4 h-4" /> Pausar</> : <><Play className="w-4 h-4" /> Iniciar</>}
        </Button>

        <Button
          size="sm"
          variant={reconhecendo ? "destructive" : "outline"}
          onClick={reconhecendo ? pararVoz : iniciarVoz}
          disabled={!texto}
          className="flex items-center gap-1.5"
        >
          {reconhecendo ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          {reconhecendo ? "Parar voz" : "Scroll por voz"}
        </Button>

        {posicao > 0 && (
          <span className="text-xs text-gray-500 ml-auto">{posicao}% concluído</span>
        )}
      </div>

      {erroVoz && (
        <div className="text-xs text-red-400 bg-red-900/20 px-3 py-2 rounded-lg">{erroVoz}</div>
      )}

      {palavrasReconhecidas && (
        <div className="text-xs text-green-400 bg-green-900/10 px-3 py-1.5 rounded flex items-center gap-2">
          <Mic className="w-3 h-3 animate-pulse" />
          Última fala: &ldquo;...{palavrasReconhecidas}&rdquo;
        </div>
      )}

      {/* Área do teleprompter */}
      {texto ? (
        <div
          ref={scrollRef}
          className={`
            bg-black rounded-xl border border-gray-800 overflow-y-auto
            ${telaCheia ? "flex-1 h-[calc(100vh-280px)]" : "h-[420px]"}
            ${espelho ? "[transform:scaleX(-1)]" : ""}
          `}
          style={{ scrollBehavior: "smooth" }}
        >
          <div className="p-8 max-w-3xl mx-auto">
            {linhas.map((linha, i) => (
              <p
                key={i}
                className={`leading-relaxed mb-4 text-white ${linha.startsWith("[") && linha.includes("]") ? "text-yellow-400 italic" : ""}`}
                style={{ fontSize: `${tamanhoFonte}px` }}
              >
                {linha || " "}
              </p>
            ))}
            <div className="h-64" />
          </div>
        </div>
      ) : (
        <div className="h-64 bg-black rounded-xl border border-gray-800 flex items-center justify-center">
          <p className="text-gray-600">Selecione um roteiro ou cole um texto para começar</p>
        </div>
      )}
    </div>
  );
}

function levenshtein(a: string, b: string): number {
  const m = a.length, n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)]);
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] = a[i - 1] === b[j - 1] ? dp[i - 1][j - 1] : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
    }
  }
  return dp[m][n];
}
