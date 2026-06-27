# YT Channel System

Sistema local de gestão estratégica para canais no YouTube. Automatiza pesquisa de tendências, geração de roteiros, planejamento de postagens e gravação com teleprompter — tudo em português, rodando no seu próprio computador.

## Pré-requisitos

- [Node.js LTS](https://nodejs.org) (v18+)
- [Docker Desktop](https://www.docker.com/products/docker-desktop) (para o banco PostgreSQL)
- Navegador Chromium (Chrome ou Edge) — necessário para o teleprompter com voz

## Como rodar

```bash
# 1. Clone o repositório
git clone <url-do-repo>
cd ytchannel

# 2. Copie o arquivo de variáveis de ambiente
cp .env.example .env

# 3. Suba o banco PostgreSQL via Docker
docker compose up -d

# 4. Instale as dependências
npm install

# 5. Crie as tabelas no banco
npx prisma migrate deploy

# 6. Inicie o sistema
npm run dev
```

Acesse **http://localhost:3000** — na primeira vez vai abrir o wizard de configuração.

### Outros comandos úteis

```bash
npm run db:studio   # Abre interface visual do banco (http://localhost:5555)
npm run build       # Build de produção
npm run lint        # Verificação de código
```

## Módulos

### Criar Vídeo `/criar-video`
Wizard guiado de 5 etapas para criar um vídeo do zero:
1. **Ideia** — título preliminar, descrição do que vai abordar, keywords iniciais
2. **Keywords** — o sistema busca sugestões no YouTube Autocomplete (gratuito) e você seleciona as que fazem sentido; também é possível adicionar manualmente
3. **Roteiro** — escolha do framework narrativo (PAS, Jornada do Herói, Listicle ou Tutorial) e duração; gera prompt completo para colar em Claude.ai / ChatGPT
4. **Título & Thumbnail** — gera prompt para a IA criar 5 opções de título otimizados para CTR, descrição da miniatura e 15 tags de SEO
5. **Agendar** — vincula o vídeo a um slot disponível do calendário

### Dashboard `/dashboard`
Painel principal com:
- Cards de tendências do dia de 3 fontes (Google Trends, YouTube, Reddit)
- Próximas 4 postagens do calendário com status
- Botão "Atualizar Agora" que dispara o scraping em paralelo

### Explorador de Tendências `/tendencias`
Lista todas as tendências coletadas com filtro por fonte. Cada item tem um botão "Criar roteiro" que abre o gerador com o tema pré-preenchido.

Fontes monitoradas:
- **Google Trends** — RSS público (`trends.google.com/trending/rss`), sem necessidade de chave
- **YouTube Trending** — YouTube Data API v3 (se a chave estiver configurada) ou scraping HTML público
- **Reddit** — API JSON pública (`reddit.com/r/{sub}/hot.json`), sem autenticação

### Gerador de Roteiros `/roteiro`
Gera um prompt completo e contextualizado com o perfil do seu canal para colar em qualquer IA web (Claude, ChatGPT, etc.) — sem gastar tokens de API. O prompt inclui:
- Perfil do canal (nicho, tom, público-alvo, região)
- Framework narrativo escolhido
- Estrutura Hook → Hold (com loops abertos e interrupções de padrão) → Payoff
- Marcadores de B-roll e edição
- Meta de palavras por duração (~140 palavras/minuto)

Também gera prompt de miniatura para Midjourney / DALL-E / Ideogram.

### Calendário de Postagens `/calendario`
Gera automaticamente um plano estratégico de postagens baseado na frequência configurada, seguindo um ciclo de 8 tipos de vídeo:

| Semana | Tipo |
|--------|------|
| 1 | Tendência quente |
| 2 | Tutorial / evergreen |
| 3 | Lista Top N |
| 4 | Análise / opinião |
| 5 | Tendência |
| 6 | Nos bastidores |
| 7 | Tutorial avançado |
| 8 | Comparativo / versus |

O ciclo se repete. Cada postagem tem status: `planejado → roteiro → gravado → publicado`.

### Teleprompter `/teleprompter`
Teleprompter com scroll ativado por voz usando a Web Speech API do navegador (sem custo de API):
- Importa roteiro salvo ou texto livre
- Reconhece a fala em tempo real e avança o texto automaticamente
- **Modo Espelho** — inverte horizontalmente para uso com beam splitter/vidro
- Modo tela cheia
- Controle de tamanho de fonte e velocidade manual como fallback

> Requer Chrome ou Edge. O Firefox não suporta a Web Speech API por padrão.

### Configurações `/configuracoes`
- Editar todos os dados do canal (nome, nicho, keywords, público, tom, estilo)
- Gerenciar frequência de postagem e dias da semana
- Adicionar/remover subreddits monitorados
- Configurar chave YouTube Data API v3 (opcional — melhora a busca de vídeos em alta)
- Configurar chave de IA (opcional — se não configurar, o sistema gera prompts para copiar)
- Exportar configuração em JSON

## Integração com IA

O sistema tem dois modos:

**Modo gratuito (padrão):** O sistema monta o prompt completo — já com o perfil do seu canal, framework, restrições de estilo e meta de palavras — e você copia com um clique para colar no Claude.ai, ChatGPT ou qualquer IA web.

**Modo API (opcional):** Cole sua chave da Anthropic (Claude) ou OpenAI nas configurações para gerar roteiros diretamente no sistema, sem sair da página.

## Variáveis de ambiente

| Variável | Obrigatória | Descrição |
|----------|-------------|-----------|
| `DATABASE_URL` | Sim | URL do PostgreSQL. Padrão: `postgresql://ytuser:ytpass@localhost:5432/ytchannel` |

As chaves de API (YouTube, Claude, OpenAI) são salvas **no banco de dados** via página de configurações — não precisam estar no `.env`.

## Estrutura do projeto

```
src/
├── app/
│   ├── (app)/              # Páginas com sidebar
│   │   ├── criar-video/
│   │   ├── dashboard/
│   │   ├── tendencias/
│   │   ├── roteiro/
│   │   ├── calendario/
│   │   ├── teleprompter/
│   │   └── configuracoes/
│   ├── setup/              # Wizard de configuração inicial (sem sidebar)
│   └── api/                # API routes (canal, tendencias, roteiro, calendario, keywords)
├── components/
│   ├── Layout/Sidebar.tsx
│   └── ui/                 # Componentes base (Button, Card, Input, etc.)
└── lib/
    ├── db.ts               # Prisma Client singleton
    ├── promptBuilder.ts    # Geração de prompts para IA
    ├── calendarioStrategy.ts
    └── scraping/           # googleTrends.ts, youtube.ts, reddit.ts
prisma/
└── schema.prisma           # Modelos: CanalConfig, Tendencia, Roteiro, Postagem
```
