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
| `/api/tendencias/atualizar` | POST | Dispara scraping em paralelo das 3 fontes |
| `/api/roteiro` | GET/POST/PUT/DELETE | CRUD de roteiros + geração de prompt |
| `/api/calendario` | GET/POST/PUT/DELETE | CRUD de postagens + geração do calendário |

### Scraping (`src/lib/scraping/`)

- `googleTrends.ts` — RSS público do Google Trends (`trends.google.com/trending/rss?geo=BR`)
- `youtube.ts` — YouTube Data API v3 com chave (se disponível) ou scraping HTML público
- `reddit.ts` — Reddit JSON API sem auth (`reddit.com/r/{sub}/hot.json`); `sugerirSubreddits()` mapeia nichos para subreddits

### Geração de Prompts (`src/lib/promptBuilder.ts`)

`buildPromptRoteiro(canal, params)` — gera prompt completo (PT-BR) para colar em Claude.ai / ChatGPT. Inclui perfil do canal, framework narrativo (PAS/HEROI/LISTICLE/TUTORIAL), marcadores B-roll, loops abertos e interrupções de padrão. Não chama nenhuma API de IA.

`buildPromptMiniaturas(canal, titulo)` — gera prompt para Midjourney/DALL-E.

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
