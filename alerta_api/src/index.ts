import "./config/env"; // RNF09: carrega .env.<ambiente> + .env (deve vir primeiro)
import express from "express";
import cors from "cors";
import swaggerUi from "swagger-ui-express";
import swaggerSpec from "./docs/swagger.js";
import swaggerJSDoc from "swagger-jsdoc";
import { router } from "../reports/route"
import { logger } from "./utils/logger";

const app = express();

app.use(cors()); // o app mobile consome a API de outra origem
app.use(express.json());

// Swagger UI - Documentação da API
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
  customCss: '.swagger-ui .topbar { display: none }',
  customSiteTitle: 'Alerta UFMT - API Docs',
}));

// Endpoint para JSON da spec
app.get('/api-docs.json', (req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.send(swaggerSpec);
  // res.send(swaggerJSDoc);
});

app.use(router);

const PORT = 3000;

app.listen(PORT, () => {
  logger.info(`🚀 Servidor rodando na porta ${PORT}`);
  logger.info(`📡 Acesse: http://localhost:${PORT}`);
  logger.info("📚 Documentação disponível em http://localhost:3000/api-docs");
});