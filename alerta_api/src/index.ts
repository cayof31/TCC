import express from "express";
import cors from "cors";
import { router } from "../reports/route"

const app = express();

// Configuração básica
app.use(cors()); // Permite que o celular acesse a API
app.use(express.json()); // Permite ler JSON no Body

// Usa as rotas que criamos
app.use(router);

const PORT = 3000;

app.listen(PORT, () => {
  console.log(`🚀 Servidor rodando na porta ${PORT}`);
  console.log(`📡 Acesse: http://localhost:${PORT}`);
});