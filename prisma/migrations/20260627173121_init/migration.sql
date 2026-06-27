-- CreateTable
CREATE TABLE "canal_config" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "nome" TEXT NOT NULL,
    "nicho" TEXT NOT NULL,
    "keywords" TEXT[],
    "publico" TEXT NOT NULL,
    "regiao" TEXT NOT NULL DEFAULT 'BR',
    "frequencia" TEXT NOT NULL,
    "diasSemana" TEXT[],
    "tom" TEXT NOT NULL,
    "estilo" TEXT NOT NULL,
    "subreddits" TEXT[],
    "ytApiKey" TEXT,
    "iaApiKey" TEXT,
    "iaProvider" TEXT,
    "configurado" BOOLEAN NOT NULL DEFAULT false,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "canal_config_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tendencias" (
    "id" SERIAL NOT NULL,
    "titulo" TEXT NOT NULL,
    "descricao" TEXT,
    "fonte" TEXT NOT NULL,
    "interesse" INTEGER,
    "url" TEXT,
    "thumbnail" TEXT,
    "metadata" JSONB,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tendencias_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "roteiros" (
    "id" SERIAL NOT NULL,
    "titulo" TEXT NOT NULL,
    "tema" TEXT NOT NULL,
    "duracao" INTEGER NOT NULL DEFAULT 10,
    "framework" TEXT NOT NULL DEFAULT 'PAS',
    "gancho" TEXT,
    "corpo" TEXT,
    "payoff" TEXT,
    "promptGerado" TEXT,
    "status" TEXT NOT NULL DEFAULT 'rascunho',
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "roteiros_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "postagens" (
    "id" SERIAL NOT NULL,
    "titulo" TEXT,
    "dataAlvo" TIMESTAMP(3) NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'planejado',
    "roteiroId" INTEGER,
    "temaSugerido" TEXT,
    "tipoVideo" TEXT,
    "notas" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "postagens_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "postagens_roteiroId_key" ON "postagens"("roteiroId");

-- AddForeignKey
ALTER TABLE "postagens" ADD CONSTRAINT "postagens_roteiroId_fkey" FOREIGN KEY ("roteiroId") REFERENCES "roteiros"("id") ON DELETE SET NULL ON UPDATE CASCADE;
