export interface Report {
  id: number;
  userId: number;
  titulo: string;
  descricao: string | null;
  categoria: string;
  latitude: number;
  longitude: number;
  fotoUrl: string | null;
  status: string;
  likeCount: number;
  user?: { id: number; nome: string };
  createdAt: string;
  updatedAt: string;
}
