# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
# Pré-requisito: Docker rodando
docker compose up -d

# Instalar dependências
npm install

# Criar/atualizar tabelas no banco
npx prisma migrate dev --name <descricao>

# Gerar Prisma Client após alterar schema
npx prisma generate

# Rodar em desenvolvimento
npm run dev          # http://localhost:3000

# Ver dados do banco visualmente
npm run db:studio    # http://localhost:5555

# Build de produção
npm run build && npm start

# Em nova máquina (após git clone)
cp .env.example .env
docker compose up -d
npm install
npx prisma migrate deploy
npm run dev
```

## Arquitetura

**Stack:** Next.js 15 (App Router) + PostgreSQL (Docker) + Prisma ORM + Tailwind CSS

### Rotas

- `/` → redireciona para `/setup` (se não configurado) ou `/dashboard`
- `/setup` → wizard de 5 etapas sem sidebar (layout standalone)
- `/(app)/*` → todas as páginas autenticadas com sidebar (`src/app/(app)/layout.tsx`)

### API Routes (`src/app/api/`)

| Rota | Método | Descrição |
|------|--------|-----------|
| `/api/canal` | GET/POST | Lê e salva o perfil do canal (registro único, id=1) |
| `/api/tendencias` | GET | Lista tendências com filtro `?fonte=google\|youtube\|reddit` |
| `/api/tendencias/atualizar` | POST | Dispara scraping das 3 fontes (Promise.allSettled); substitui os registros por fonte (sem duplicar) e retorna `{ google, youtube, reddit, total, erros? }` — `erros` é exibido nas páginas Dashboard/Tendências |
| `/api/roteiro` | GET/POST/PUT/DELETE | CRUD de roteiros + geração de prompt |
| `/api/calendario` | GET/POST/PUT/DELETE | CRUD de postagens + geração do calendário |
| `/api/estrategia` | GET | Monta o prompt geral de estratégia (`buildPromptEstrategia`) com canal + roteiros + postagens + tendências do banco |
| `/api/subreddits` | GET | Busca comunidades reais no Reddit (`?q=tema`), usada na página Configurações |
| `/api/keywords` | GET | Sugestões de keywords via autocomplete do YouTube (`?q=...&nicho=...`) |

### Scraping (`src/lib/scraping/`)

Tipos compartilhados (`TrendItem`, `SubredditInfo`) em `types.ts`. Os scrapers **lançam Error** com mensagem descritiva quando a fonte falha (não retornam `[]` silenciosamente) — a rota `/api/tendencias/atualizar` captura e repassa em `erros`.

- `googleTrends.ts` — RSS público do Google Trends (`trends.google.com/trending/rss?geo=BR`); extrai também notícia relacionada (`ht:news_item_title`) e thumbnail (`ht:picture`)
- `youtube.ts` — YouTube Data API v3 com chave (se disponível) ou scraping HTML público (`ytInitialData`); filtra Shorts e deduplica por videoId
- `reddit.ts` — o endpoint JSON (`/r/{sub}/hot.json`) costuma ser bloqueado sem OAuth (403); o código tenta JSON e cai para o **feed RSS/Atom** (`/r/{sub}/hot.rss`), que continua aberto. Flag de módulo `jsonDisponivel` memoriza o bloqueio para não desperdiçar requisições (rate-limit agressivo — chamadas são sequenciais com 400ms de intervalo). `sugerirSubreddits()` mapeia nichos → subreddits reais (comparação sem acentos); `buscarSubreddits(q)` pesquisa comunidades (JSON com nº de inscritos, ou RSS sem)

### Geração de Prompts (`src/lib/promptBuilder.ts`)

`buildPromptRoteiro(canal, params)` — gera prompt completo (PT-BR) para colar em Claude.ai / ChatGPT. Inclui perfil do canal, framework narrativo (PAS/HEROI/LISTICLE/TUTORIAL), marcadores B-roll, loops abertos e interrupções de padrão. Não chama nenhuma API de IA.

`buildPromptMiniaturas(canal, titulo)` — gera prompt para Midjourney/DALL-E.

`buildPromptEstrategia(canal, dados)` — o "prompt geral": perfil do canal + histórico de roteiros/postagens + tendências das 3 fontes, com 5 tarefas (diagnóstico do conteúdo, cruzamento com tendências, 10 ideias de vídeos, priorização, séries). Exposto em `/api/estrategia` e na página `/estrategia` com botão de copiar.

### Calendário Estratégico (`src/lib/calendarioStrategy.ts`)

`gerarCalendario(frequencia, diasSemana, semanas)` — produz slots de postagem com ciclo de 8 tipos de vídeo: `tendencia → tutorial → lista → analise → tendencia → bastidores → tutorial → comparativo`.

### Banco de dados

4 modelos Prisma: `CanalConfig` (id=1, singleton), `Tendencia`, `Roteiro`, `Postagem`.

Postagem tem relação opcional 1-para-1 com Roteiro via `roteiroId`.

### Teleprompter (`src/app/(app)/teleprompter/page.tsx`)

Usa `window.SpeechRecognition` (browser nativo, sem custo de API). O alinhador de texto usa distância de Levenshtein (≤2) para mapear fala → posição no texto. Modo espelho via CSS `transform: scaleX(-1)`.

## Variáveis de ambiente

```
DATABASE_URL    # Obrigatório. postgresql://ytuser:ytpass@localhost:5432/ytchannel
YOUTUBE_API_KEY # Opcional. Salvo no banco (CanalConfig.ytApiKey), não em .env
```

Chaves de API de IA e YouTube são armazenadas **no banco** (via configurações), nunca em variáveis de ambiente.
