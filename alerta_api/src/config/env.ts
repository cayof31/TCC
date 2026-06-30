// RNF09: carregamento de variáveis de ambiente separado por ambiente.
//
// Ordem de precedência (o primeiro que define uma variável vence):
//   1. variáveis já presentes no ambiente do processo (ex.: Docker/CI)
//   2. .env.<NODE_ENV>   (ex.: .env.development, .env.production)
//   3. .env              (fallback comum)
//
// dotenv.config() nunca sobrescreve variáveis já definidas, então basta
// carregar o arquivo específico antes do fallback.

import dotenv from "dotenv";

const nodeEnv = process.env.NODE_ENV || "development";

dotenv.config({ path: `.env.${nodeEnv}` }); // específico do ambiente
dotenv.config(); // fallback para .env

export const ENV = nodeEnv;
