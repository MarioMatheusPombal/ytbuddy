import { addDays, startOfWeek, addWeeks, nextDay, Day } from "date-fns";

export interface PostagemSlot {
  dataAlvo: Date;
  tipoVideo: string;
  temaSugerido: string;
  status: string;
}

const CICLO_TIPOS = [
  { tipo: "tendencia", tema: "Vídeo de tendência — capitalize um pico de interesse atual do seu nicho" },
  { tipo: "tutorial", tema: "Tutorial / Como fazer — conteúdo evergreen de alto valor para o público" },
  { tipo: "lista", tema: "Top N lista — formato de alto CTR, fácil consumo e compartilhamento" },
  { tipo: "analise", tema: "Análise / Opinião — posicione-se como autoridade no nicho" },
  { tipo: "tendencia", tema: "Vídeo de tendência — aproveite o momento antes da saturação" },
  { tipo: "bastidores", tema: "Nos bastidores / Processo — humanize o canal e fidelize a audiência" },
  { tipo: "tutorial", tema: "Tutorial avançado — aprofunde um tema solicitado pela audiência" },
  { tipo: "lista", tema: "Comparativo / Versus — gera debate e engajamento nos comentários" },
];

function parseDiasSemana(dias: string[]): Day[] {
  const mapa: Record<string, Day> = {
    domingo: 0, segunda: 1, terca: 2, quarta: 3, quinta: 4, sexta: 5, sabado: 6,
  };
  return dias.map((d) => mapa[d.toLowerCase()] ?? 1).filter((d): d is Day => d !== undefined);
}

function parseFrequencia(freq: string): number {
  if (freq.includes("1")) return 1;
  if (freq.includes("2")) return 2;
  if (freq.includes("3")) return 3;
  return 1;
}

export function gerarCalendario(
  frequencia: string,
  diasSemana: string[],
  semanas = 8,
  startDate = new Date()
): PostagemSlot[] {
  const vPorSemana = parseFrequencia(frequencia);
  const dias = parseDiasSemana(diasSemana);
  const slots: PostagemSlot[] = [];
  let cicloIdx = 0;

  const inicio = startOfWeek(startDate, { weekStartsOn: 1 });

  for (let s = 0; s < semanas; s++) {
    const semanaInicio = addWeeks(inicio, s);
    const diasDaSemana = dias.length >= vPorSemana ? dias.slice(0, vPorSemana) : dias;

    for (let d = 0; d < vPorSemana; d++) {
      const diaAlvo: Day = diasDaSemana[d % diasDaSemana.length];
      const data = nextDay(semanaInicio, diaAlvo);

      if (data < startDate && s === 0) continue;

      const { tipo, tema } = CICLO_TIPOS[cicloIdx % CICLO_TIPOS.length];
      slots.push({
        dataAlvo: data,
        tipoVideo: tipo,
        temaSugerido: tema,
        status: "planejado",
      });
      cicloIdx++;
    }
  }

  return slots;
}
