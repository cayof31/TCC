# Alerta UFMT

Sistema de **crowdsourcing e geoprocessamento** para gestão participativa de
infraestrutura e segurança no Campus Araguaia da UFMT (TCC — Ciência da Computação).
Usuários fotografam e fixam problemas no mapa; administradores gerenciam o ciclo de
vida dos alertas.

> Aplicação prática dos conceitos de *Smart Campus* e *Volunteered Geographic
> Information* (VGI): a comunidade acadêmica atua como "sensores" do campus.

---

## Sumário
- [Arquitetura](#arquitetura)
- [Stack](#stack)
- [Estrutura do repositório](#estrutura-do-repositório)
- [Pré-requisitos](#pré-requisitos)
- [Configuração de ambiente](#configuração-de-ambiente)
- [Como rodar](#como-rodar)
  - [Com Docker (recomendado)](#com-docker-recomendado)
  - [Local (sem Docker)](#local-sem-docker)
- [Endpoints da API](#endpoints-da-api)
- [Modelo de dados](#modelo-de-dados)
- [Autenticação e perfis](#autenticação-e-perfis)
- [Logs e auditoria](#logs-e-auditoria)
- [Testes](#testes)
- [Guia para desenvolvedores](#guia-para-desenvolvedores)

---

## Arquitetura

Modelo **cliente-servidor** com separação entre interface (mobile) e regras de
negócio (API REST):

```
┌─────────────────┐      HTTPS/JSON       ┌──────────────────┐      SQL       ┌──────────────┐
│  App (Expo /     │  ───────────────────▶ │  API (Express)   │ ─────────────▶ │ PostgreSQL    │
│  React Native)   │  ◀─────────────────── │  JWT, Prisma     │ ◀───────────── │ + PostGIS     │
└─────────────────┘   Bearer Token         └──────────────────┘                └──────────────┘
                                                   │
                                                   ▼
                                            Cloudinary (imagens)
```

## Stack

| Camada    | Tecnologias |
|-----------|-------------|
| Mobile    | Expo / React Native, expo-router, react-native-maps, Axios, TypeScript |
| API       | Node.js, Express 5, Prisma 7, JWT, Multer + Cloudinary, Vitest |
| Banco     | PostgreSQL 15 + PostGIS 3.3 (consultas espaciais `ST_Within`) |

## Estrutura do repositório

```
TCC/
├── alerta_api/        # API REST (Express + Prisma + PostGIS)
│   ├── prisma/        # schema.prisma + migrations
│   ├── reports/route.ts
│   └── src/
│       ├── presentation/   # Controllers (Auth, Report, Notification)
│       ├── middlewares/     # authMiddleware, adminMiddleware
│       ├── services/        # Cloudinary
│       ├── config/          # multer, env (carregamento por ambiente)
│       ├── utils/           # logger (JSON + auditoria)
│       └── docs/            # OpenAPI/Swagger
├── alertaUFMT/        # App mobile (Expo)
│   ├── app/           # rotas (expo-router): (tabs), auth, admin
│   ├── contexts/      # AuthContext, NotificationsContext
│   ├── services/      # api.ts (Axios + refresh de token)
│   └── constants/     # paleta de cores UFMT
├── TODO_TCC.md        # roadmap de implementação vs requisitos do TCC
└── README.md
```

## Pré-requisitos
- Node.js 20+ (testado em 22/25)
- Docker e Docker Compose (para o caminho recomendado)
- Conta no Cloudinary (upload de imagens)

## Configuração de ambiente

A API carrega variáveis por ambiente (RNF09): `.env.<NODE_ENV>` e, como fallback,
`.env`. Há templates versionados:

- `alerta_api/.env.development.example`
- `alerta_api/.env.production.example`

Copie o template e preencha (nunca comite segredos — RNF11):

```bash
cp alerta_api/.env.development.example alerta_api/.env
```

Variáveis principais: `DATABASE_URL`, `JWT_SECRET`, `JWT_REFRESH_SECRET`,
`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`.

No app, crie `alertaUFMT/.env`:

```
EXPO_PUBLIC_API_URL=http://<ip-da-sua-maquina>:3000
```

## Como rodar

### Com Docker (recomendado)

Sobe banco (PostGIS) + API, aplica as migrações automaticamente:

```bash
cd alerta_api
docker compose up --build
```

API em `http://localhost:3000` · Docs em `http://localhost:3000/api-docs`.

### Local (sem Docker)

```bash
# Banco (só o PostGIS via Docker)
cd alerta_api && docker compose up -d db

# API
npm install
npx prisma migrate dev
npm run dev

# App (noutro terminal)
cd ../alertaUFMT
npm install
npm start   # abrir no Expo Go
```

## Endpoints da API

Documentação interativa (OpenAPI/Swagger): **`/api-docs`**.

| Método | Rota | Auth | Descrição |
|--------|------|------|-----------|
| POST   | `/users` | — | Cadastro (`@sou.ufmt.br`) |
| POST   | `/users/login` | — | Login → access + refresh token |
| POST   | `/users/refresh` | — | Renova o token de acesso (RNF10) |
| POST   | `/users/logout` | ✔ | Registra logout (RF12) |
| GET    | `/users` | admin | Lista usuários |
| PUT    | `/users/:id` | ✔ | Edita (próprio; admin edita qualquer um) |
| DELETE | `/users/:id` | admin | Exclui usuário |
| GET    | `/reports` | — | Lista alertas (filtros opcionais) |
| POST   | `/reports` | ✔ | Cria alerta (multipart, geofencing) |
| PUT    | `/reports/:id` | ✔ | Edita alerta próprio |
| DELETE | `/reports/:id` | ✔ | Exclui (dono ou admin) |
| PATCH  | `/reports/:id/status` | admin | Altera status |
| POST   | `/reports/:id/like` | ✔ | Reforça/desreforça (RN04) |
| GET    | `/reports/me/likes` | ✔ | IDs reforçados pelo usuário |
| GET    | `/notifications` | ✔ | Notificações do usuário (RF10) |
| PATCH  | `/notifications/:id/read` | ✔ | Marca como lida |
| PATCH  | `/notifications/read-all` | ✔ | Marca todas como lidas |

## Modelo de dados

- **User**: `id, nome, email (único), rga?, senha (hash bcrypt), tipo, timestamps`
- **Report**: `id, titulo, descricao?, categoria, fotoUrl?, userId, latitude, longitude, location (geography), status, timestamps`
- **ReportLike**: reforço único por usuário/alerta (`@@unique([userId, reportId])`)
- **Notification**: `userId, reportId, titulo, status, mensagem, lida, createdAt`

O campo `location` (PostGIS `geography(Point,4326)`) é manipulado via SQL cru
(`ST_SetSRID(ST_MakePoint(lng,lat),4326)`); o geofencing usa `ST_Within` contra os
polígonos dos campi.

## Autenticação e perfis

- **JWT** com token de acesso curto (1d) + **refresh token** (30d). O app renova
  automaticamente o acesso ao receber `401` (RNF10).
- Perfis: **Visitante** (sem login, só visualiza), **Comum** (`@sou.ufmt.br`),
  **Administrador**. O `tipo` é checado no servidor a cada rota protegida.

## Logs e auditoria

Logger centralizado ([`src/utils/logger.ts`](alerta_api/src/utils/logger.ts)):
- Saída em **JSON puro** (RNF14): `{timestamp, level, message, ...}`.
- Eventos de auditoria via `logger.audit(action, {actorId, entity, entityId, outcome,...})`:
  `user.login`, `user.logout`, `user.delete`, `report.status_change`, `report.delete`.
- Persistência em arquivo mensal `logs/app-AAAA-MM.log` (retenção ≥ 6 meses).
- Config: `LOG_LEVEL`, `LOG_DIR`, `LOG_TO_FILE`.

## Testes

```bash
cd alerta_api
npm test            # Vitest + Supertest (Prisma mockado)
npm run test:coverage
```

## Guia para desenvolvedores

- **Migrations**: `npx prisma migrate dev --name <nome>`; cliente em `generated/prisma`.
- **Convenções**: Conventional Commits (RNF07), GitHub Flow (RNF06).
- **Status de implementação vs TCC**: ver [`TODO_TCC.md`](TODO_TCC.md).
- O arquivo [`CLAUDE.md`](CLAUDE.md) traz decisões de arquitetura detalhadas.
