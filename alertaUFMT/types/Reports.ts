export interface Report {
  id: number;
  titulo: string;
  descricao: string | null;
  categoria: string;
  latitude: number;
  longitude: number;
  fotoUrl: string | null;
  status: string;
  createdAt: string;
}