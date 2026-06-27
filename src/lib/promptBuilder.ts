interface CanalProfile {
  nome: string;
  nicho: string;
  keywords: string[];
  publico: string;
  regiao: string;
  tom: string;
  estilo: string;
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
