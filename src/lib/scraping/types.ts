export interface TrendItem {
  titulo: string;
  descricao?: string;
  url?: string;
  interesse?: number;
  thumbnail?: string;
  metadata?: Record<string, any>;
}

export interface SubredditInfo {
  nome: string;
  titulo: string;
  descricao: string;
  inscritos: number;
}
