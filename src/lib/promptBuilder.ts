interface CanalProfile {
  nome: string;
  nicho: string;
  keywords: string[];
  publico: string;
  regiao: string;
  tom: string;
  estilo: string;
}

export interface EstrategiaDados {
  frequencia: string;
  diasSemana: string[];
  roteiros: {
    titulo: string;
    tema: string;
    framework: string;
    status: string;
    criadoEm: Date | string;
  }[];
  postagens: {
    titulo?: string | null;
    temaSugerido?: string | null;
    tipoVideo?: string | null;
    status: string;
    dataAlvo: Date | string;
  }[];
  tendencias: {
    titulo: string;
    fonte: string;
    descricao?: string | null;
    interesse?: number | null;
  }[];
}

interface RoteiroParams {
  tema: string;
  duracao: number;
  framework: "PAS" | "HEROI" | "LISTICLE" | "TUTORIAL";
  contextoTendencia?: string;
}

const FRAMEWORKS = {
  PAS: "PAS (Problema → Agitação → Solução)",
  HEROI: "Jornada do Herói",
  LISTICLE: "Listicle (Top N coisas)",
  TUTORIAL: "Tutorial Passo a Passo",
};

export function buildPromptRoteiro(canal: CanalProfile, params: RoteiroParams): string {
  const palavras = params.duracao * 140;
  const loops = Math.floor(params.duracao / 2.5);
  const interrupts = Math.floor(params.duracao * 0.8);

  const frameworkInstrucoes: Record<string, string> = {
    PAS: `Use o framework PAS:
- PROBLEMA: Identifique a dor do espectador com precisão cirúrgica
- AGITAÇÃO: Intensifique a dor, mostrando consequências a longo prazo (1/3 do vídeo)
- SOLUÇÃO: Revele a metodologia apenas no último terço`,
    HEROI: `Use o framework Jornada do Herói:
- Mundo comum → Chamado à aventura → Desafios → Transformação → Retorno com solução
- Crie empatia e arco de transformação clara`,
    LISTICLE: `Use o formato Listicle:
- Enumere de forma contada regressivamente (ex: "5º lugar... 1º lugar")
- Cada item deve ter uma mini-história ou dado surpreendente
- O item mais impactante fica por último para maximizar retenção`,
    TUTORIAL: `Use o formato Tutorial:
- Passo a passo numerado e claro
- Antecipe erros comuns antes de cada etapa
- Mostre o resultado final no gancho para criar expectativa`,
  };

  return `# PROMPT PARA GERAÇÃO DE ROTEIRO
# Cole este prompt no Claude.ai, ChatGPT ou qualquer IA da sua escolha
# ─────────────────────────────────────────────────────────────────────

## SEU PERFIL DE CANAL
- Nome do canal: ${canal.nome}
- Nicho: ${canal.nicho}
- Palavras-chave do canal: ${canal.keywords.join(", ")}
- Público-alvo: ${canal.publico}
- Região: ${canal.regiao}
- Tom de voz: ${canal.tom}
- Estilo: ${canal.estilo}

## TEMA DO VÍDEO
${params.tema}
${params.contextoTendencia ? `\nContexto de tendência: ${params.contextoTendencia}` : ""}

## FRAMEWORK NARRATIVO
${frameworkInstrucoes[params.framework]}

## PARÂMETROS TÉCNICOS DO ROTEIRO
- Duração alvo: ${params.duracao} minutos
- Meta de palavras: ~${palavras} palavras (${params.duracao} min × 140 palavras/min)
- Framework: ${FRAMEWORKS[params.framework]}

## REGRAS OBRIGATÓRIAS

### GANCHO (primeiros 8-15 segundos) — CRÍTICO
- PROIBIDO: apresentações genéricas, "Olá a todos", "Bem-vindos ao canal"
- OBRIGATÓRIO: comece com revelação de resultado surpreendente OU afirmação ousada OU pergunta que cria lacuna de curiosidade
- Instale um mistério psicológico — não entregue tudo de imediato

### CORPO DO VÍDEO (retenção)
- Insira EXATAMENTE ${loops} "Loops Abertos" — perguntas cujas respostas são adiadas para mais tarde
- Insira ${interrupts} "Interrupções de Padrão" a cada ~90 segundos, marcadas com [EDIÇÃO: mudança de plano/gráfico/B-roll]
- Marque pelo menos 50% do conteúdo visual com marcadores B-roll entre colchetes: [B-roll de: descrição]
- Use "mas" e "portanto" como conectores principais (evite "e depois")
- PROIBIDAS as palavras: "mergulhar", "embarcar", "panorama", "cenário", "teia", "crucial"

### ENCERRAMENTO (payoff)
- Gere uma epifania ou mudança de perspectiva profunda
- Direcione para próximo vídeo com frase de urgência específica (não genérica)

### ESTILO
- Linguagem acessível (nível de leitura do 5º ano, mas sem ser infantil)
- Use sempre "você" (segunda pessoa)
- Tom: ${canal.tom}

## FORMATO DE SAÍDA
Entregue o roteiro em seções claras:
**[GANCHO]** (0:00 - 0:15)
**[LOOP ABERTO #1]** (mencione quando abre)
**[CORPO - PARTE 1]** com marcadores [B-roll] e [EDIÇÃO] inline
**[LOOP ABERTO #2]** etc.
**[PAYOFF]**
**[CTA FINAL]**

## GERAÇÃO DE TÍTULO E THUMBNAIL (adicional)
Ao final, gere:
- 5 opções de título otimizados para CTR (com número, emoção ou promessa de transformação)
- 1 descrição de thumbnail: elementos visuais, expressão facial, cores, texto sobreposto`;
}

function formatarData(d: Date | string): string {
  return new Date(d).toLocaleDateString("pt-BR");
}

export function buildPromptEstrategia(canal: CanalProfile, dados: EstrategiaDados): string {
  const roteirosTxt = dados.roteiros.length
    ? dados.roteiros
        .map(
          (r) =>
            `- "${r.titulo}" | tema: ${r.tema} | framework: ${r.framework} | status: ${r.status} | criado em ${formatarData(r.criadoEm)}`
        )
        .join("\n")
    : "(nenhum roteiro criado ainda)";

  const postagensTxt = dados.postagens.length
    ? dados.postagens
        .map(
          (p) =>
            `- ${formatarData(p.dataAlvo)} | ${p.titulo ?? p.temaSugerido ?? "sem título"} | tipo: ${p.tipoVideo ?? "?"} | status: ${p.status}`
        )
        .join("\n")
    : "(nenhuma postagem registrada ainda)";

  const porFonte = (fonte: string) =>
    dados.tendencias
      .filter((t) => t.fonte === fonte)
      .slice(0, 10)
      .map((t) => `- ${t.titulo}${t.descricao ? ` (${t.descricao})` : ""}`)
      .join("\n") || "(sem dados — atualize as tendências no sistema)";

  return `# PROMPT DE ESTRATÉGIA DE CONTEÚDO — ANÁLISE COMPLETA DO CANAL
# Cole este prompt inteiro no Claude.ai, ChatGPT, Gemini ou outra IA da sua escolha.
# Se tiver dados do YouTube Studio (views, CTR, retenção), cole-os no final antes de enviar.
# ─────────────────────────────────────────────────────────────────────

Você é um estrategista sênior de conteúdo para YouTube, especialista em crescimento
de canais, algoritmo de recomendação, CTR, retenção de audiência e tendências.
Analise TODOS os dados abaixo antes de responder.

## 1. PERFIL DO CANAL
- Nome: ${canal.nome}
- Nicho: ${canal.nicho}
- Palavras-chave: ${canal.keywords.join(", ")}
- Público-alvo: ${canal.publico}
- Região: ${canal.regiao}
- Tom de voz: ${canal.tom}
- Estilo: ${canal.estilo}
- Frequência de postagem: ${dados.frequencia} (dias: ${dados.diasSemana.join(", ")})

## 2. VÍDEOS/ROTEIROS JÁ PRODUZIDOS (histórico do canal)
${roteirosTxt}

## 3. CALENDÁRIO DE POSTAGENS (planejado e publicado)
${postagensTxt}

## 4. TENDÊNCIAS ATUAIS CAPTURADAS (dados de hoje)

### Google Trends (${canal.regiao})
${porFonte("google")}

### YouTube (vídeos em alta no nicho)
${porFonte("youtube")}

### Reddit (discussões quentes nas comunidades do nicho)
${porFonte("reddit")}

## 5. SUAS TAREFAS (responda todas, nesta ordem)

### TAREFA A — DIAGNÓSTICO DO CONTEÚDO
Analise o histórico de vídeos/roteiros e identifique:
1. Padrões e temas recorrentes (o que o canal mais produz)
2. Lacunas de conteúdo (temas do nicho que o canal ainda NÃO cobriu)
3. Temas possivelmente saturados (repetidos demais recentemente)
4. Equilíbrio entre formatos (tutorial, lista, análise, tendência, etc.)

### TAREFA B — CRUZAMENTO COM TENDÊNCIAS
Cruze as tendências da seção 4 com o perfil do canal e identifique as 5 tendências
com maior potencial de vídeo, explicando o porquê de cada uma (relevância para o
público, janela de oportunidade, concorrência provável).

### TAREFA C — 10 IDEIAS DE NOVOS VÍDEOS
Sugira exatamente 10 ideias de vídeos novos. Para CADA ideia, entregue:
- **Título** (40-65 caracteres, otimizado para CTR, em português brasileiro)
- **Gancho de abertura** (a primeira frase falada do vídeo, 1-2 linhas)
- **Formato**: tendencia | tutorial | lista | analise | bastidores | comparativo
- **Framework narrativo**: PAS, Jornada do Herói, Listicle ou Tutorial
- **Keywords-alvo** (3-5)
- **Baseado em**: qual tendência ou lacuna do diagnóstico originou a ideia
- **Justificativa estratégica** (1-2 linhas: por que ESTE vídeo, AGORA)

Regras:
- Nenhuma ideia pode repetir tema já produzido (seção 2), a menos que seja uma
  atualização com ângulo claramente novo (nesse caso, diga qual)
- Pelo menos 4 ideias devem vir das tendências atuais (seção 4)
- Pelo menos 2 ideias devem preencher lacunas do diagnóstico (Tarefa A)
- Varie os formatos — não sugira 10 vídeos do mesmo tipo

### TAREFA D — PRIORIZAÇÃO
Das 10 ideias, escolha as 3 que devem ser produzidas PRIMEIRO considerando a
frequência de ${dados.frequencia} do canal. Ordene por urgência (tendências têm
janela curta) e explique a ordem.

### TAREFA E — VISÃO DE MÉDIO PRAZO
Sugira 1-2 séries ou playlists (3-5 vídeos cada) que o canal poderia criar com
base nos padrões de sucesso identificados, para aumentar sessões de visualização.

## FORMATO DE SAÍDA
Use títulos e listas em Markdown, em português brasileiro. Seja específico e
acionável — nada de conselhos genéricos como "poste com consistência".

## DADOS EXTRAS DO YOUTUBE STUDIO (cole abaixo se tiver)
[cole aqui views, CTR, retenção média e vídeos com melhor desempenho — opcional]`;
}

export function buildPromptMiniaturas(canal: CanalProfile, titulo: string): string {
  return `# PROMPT PARA GERAÇÃO DE MINIATURA (THUMBNAIL) DO YOUTUBE
# Cole no Midjourney, DALL-E 3, Ideogram ou similar
# ─────────────────────────────────────────────────────────────────────

## CONTEXTO DO VÍDEO
Canal: ${canal.nome} | Nicho: ${canal.nicho}
Título: "${titulo}"

## PROMPT PARA IA DE IMAGEM
YouTube thumbnail, 16:9 aspect ratio, title-safe zones respected,
${canal.estilo === "educativo" ? "professional studio lighting with clean background" : "dramatic cinematic lighting with high contrast"},
bold and eye-catching composition, face with ${canal.estilo === "entretenimento" ? "shock/surprise expression, large scale close-up" : "confident expert expression"},
vibrant colors ${canal.nicho.includes("tecnolog") ? "(dark blue, electric teal, white accents)" : "(red, white, high contrast)"},
text overlay area reserved on right third, high CTR optimized,
sharp details, professional photography quality,
--ar 16:9 --style raw --q 2

## TEXTO SOBREPOSTO SUGERIDO
Máximo 4-5 palavras, fonte bold, contraste alto com fundo.
Cores: amarelo/branco sobre fundo escuro OU preto/vermelho sobre fundo claro.`;
}

export function buildPromptTitulos(
  canal: CanalProfile,
  tema: string,
  keywords: string[],
  duracao: number
): string {
  return `# PROMPT PARA GERAÇÃO DE TÍTULOS E THUMBNAIL
# Cole no Claude.ai, ChatGPT ou qualquer IA web
# ─────────────────────────────────────────────────────────────────────

## CANAL
- Nome: ${canal.nome}
- Nicho: ${canal.nicho}
- Público: ${canal.publico}
- Tom: ${canal.tom}

## VÍDEO
- Tema: ${tema}
- Duração: ~${duracao} minutos
- Keywords selecionadas: ${keywords.join(", ")}

## TAREFA 1 — 5 OPÇÕES DE TÍTULO

Gere exatamente 5 opções de título para este vídeo do YouTube. Cada um deve:
- Ter entre 40 e 65 caracteres (ideal para SEO no YouTube)
- Usar pelo menos uma destas técnicas de alto CTR:
  * Número específico ("7 formas de...", "Em 3 passos...")
  * Promessa de transformação ("Como eu...em X dias", "Deixei de...e isso aconteceu")
  * Lacuna de curiosidade ("O erro que...", "Por que ninguém fala sobre...")
  * Urgência ou exclusividade ("Antes que...", "O único método que...")
  * Pergunta provocativa ("Você está fazendo isso errado?")
- Incluir a keyword principal naturalmente
- Ser no idioma português brasileiro, tom: ${canal.tom}

Formato de saída:
1. [título]
2. [título]
3. [título]
4. [título]
5. [título]

## TAREFA 2 — DESCRIÇÃO DA THUMBNAIL

Descreva visualmente a miniatura ideal para este vídeo:
- Composição: o que aparece no centro (rosto? objeto? gráfico?)
- Expressão facial (se houver pessoa): qual emoção?
- Paleta de cores: 2-3 cores dominantes
- Texto sobreposto: máximo 5 palavras, qual seria?
- Elemento de contraste ou destaque visual

## TAREFA 3 — TAGS PARA O VÍDEO

Liste 15 tags relevantes para este vídeo no YouTube (separadas por vírgula), misturando:
- Keywords exatas de busca
- Variações long-tail
- Termos do nicho`;
}
