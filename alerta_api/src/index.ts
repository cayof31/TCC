import "dotenv/config";
import express from "express";
import cors from "cors";
import swaggerUi from "swagger-ui-express";
import swaggerSpec from "./docs/swagger.js";
import { router } from "../reports/route"

const app = express();

// Configuração básica
app.use(cors()); // Permite que o celular acesse a API
app.use(express.json()); // Permite ler JSON no Body

// Swagger UI - Documentação da API
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
  customCss: '.swagger-ui .topbar { display: none }',
  customSiteTitle: 'Alerta UFMT - API Docs',
}));

// Endpoint para JSON da spec
app.get('/api-docs.json', (req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.send(swaggerSpec);
});

// Usa as rotas que criamos
app.use(router);

const PORT = 3000;

app.listen(PORT, () => {
  console.log(`🚀 Servidor rodando na porta ${PORT}`);
  console.log(`📡 Acesse: http://localhost:${PORT}`);
  console.log("📚 Documentação disponível em http://localhost:3000/api-docs");
});