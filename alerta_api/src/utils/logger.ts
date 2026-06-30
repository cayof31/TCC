// Logger centralizado da API.
//
// Objetivos:
//  - Centralizar a saída de logs num único ponto (sem dependências externas).
//  - RNF14: emitir logs estruturados em JSON (data, nível, mensagem, e — nas
//    auditorias — usuário autenticado, entidade manipulada, dados e status).
//  - Auditabilidade: persistir os logs em arquivo mensal (retenção ≥ 6 meses).
//  - Manter o destino: info/debug -> stdout, warn/error -> stderr.
//
// Configuração por ambiente:
//  - LOG_LEVEL=debug|info|warn|error  -> nível mínimo exibido (padrão: info)
//  - LOG_DIR=caminho                  -> pasta dos arquivos (padrão: ./logs)
//  - LOG_TO_FILE=false                -> desativa a persistência em arquivo
//  - Em testes (VITEST): só erros e sem escrita em arquivo.

import { appendFile, mkdir } from "node:fs";
import { join } from "node:path";

type LogLevel = "debug" | "info" | "warn" | "error";

type Context = Record<string, unknown>;

const LEVEL_WEIGHT: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};

function resolveMinLevel(): LogLevel {
  const fromEnv = process.env.LOG_LEVEL?.toLowerCase();
  if (fromEnv && fromEnv in LEVEL_WEIGHT) {
    return fromEnv as LogLevel;
  }
  if (process.env.VITEST) {
    return "error";
  }
  return "info";
}

const MIN_LEVEL = resolveMinLevel();
const LOG_DIR = process.env.LOG_DIR ?? "logs";
const LOG_TO_FILE = process.env.LOG_TO_FILE !== "false" && !process.env.VITEST;

let dirReady = false;
function ensureDir(): void {
  if (dirReady) return;
  mkdir(LOG_DIR, { recursive: true }, () => {});
  dirReady = true;
}

// Arquivo mensal: logs antigos permanecem disponíveis para auditoria (≥ 6 meses).
function currentFile(): string {
  const now = new Date();
  const ym = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
  return join(LOG_DIR, `app-${ym}.log`);
}

function serializeError(err: unknown): Context {
  if (err instanceof Error) {
    return { error: err.message, stack: err.stack };
  }
  return { error: String(err) };
}

function write(level: LogLevel, message: string, context?: Context): void {
  if (LEVEL_WEIGHT[level] < LEVEL_WEIGHT[MIN_LEVEL]) {
    return;
  }

  // RNF14: linha em JSON puro
  const entry = {
    timestamp: new Date().toISOString(),
    level,
    message,
    ...(context ?? {}),
  };
  const line = JSON.stringify(entry);

  // Destino: avisos e erros no stderr, demais no stdout.
  if (level === "error" || level === "warn") {
    console.error(line);
  } else {
    console.log(line);
  }

  // Persistência para auditoria (não bloqueia o fluxo em caso de falha de I/O).
  if (LOG_TO_FILE) {
    ensureDir();
    appendFile(currentFile(), line + "\n", () => {});
  }
}

export const logger = {
  debug: (message: string, context?: Context): void =>
    write("debug", message, context),
  info: (message: string, context?: Context): void =>
    write("info", message, context),
  warn: (message: string, context?: Context): void =>
    write("warn", message, context),
  // `err` é serializado (mensagem + stack) e mesclado ao contexto opcional.
  error: (message: string, err?: unknown, context?: Context): void =>
    write("error", message, {
      ...context,
      ...(err !== undefined ? serializeError(err) : {}),
    }),
  // RNF14/RF12: registro de auditoria — ator, entidade manipulada e resultado.
  audit: (
    action: string,
    fields: {
      actorId?: number;
      entity: string;
      entityId?: number;
      outcome?: "success" | "failure";
      [key: string]: unknown;
    },
  ): void =>
    write("info", action, {
      kind: "audit",
      action,
      outcome: "success",
      ...fields,
    }),
};
