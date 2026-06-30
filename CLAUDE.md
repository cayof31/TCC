# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**Alerta UFMT** — a campus incident-reporting system for UFMT Campus Araguaia (TCC project). Users photograph and pin infrastructure/safety problems on a map; admins manage their lifecycle.

Two sub-projects, each with its own `package.json`:

| Directory | Role | Stack |
|-----------|------|-------|
| `alerta_api/` | REST API | Express 5, Prisma 7 (PostgreSQL + PostGIS), JWT, Cloudinary, Vitest |
| `alertaUFMT/` | Mobile app | Expo / React Native, expo-router, Axios |

---

## Commands

### API (`alerta_api/`)

```bash
npm run dev          # Start dev server with tsx (port 3000)
npm test             # Run all tests once (vitest run)
npm run test:watch   # Watch mode
npm run test:coverage
```

Run a single test file:
```bash
npx vitest run src/__tests__/user.test.ts
```

Prisma:
```bash
npx prisma migrate dev   # Apply migrations (requires DATABASE_URL)
npx prisma generate      # Regenerate client after schema change (output: generated/prisma/)
```

### Mobile app (`alertaUFMT/`)

```bash
npm start            # Expo dev server (scan QR with Expo Go)
npm run android      # Android emulator
npm run ios          # iOS simulator
```

---

## Required Environment Variables

### `alerta_api/.env`

```
DATABASE_URL=postgresql://...   # PostgreSQL with PostGIS extension enabled
JWT_SECRET=...
CLOUDINARY_CLOUD_NAME=...
CLOUDINARY_API_KEY=...
CLOUDINARY_API_SECRET=...
```

### `alertaUFMT/.env` (or `.env.local`)

```
EXPO_PUBLIC_API_URL=http://<your-machine-ip>:3000
```

---

## Architecture

### API structure

```
alerta_api/
  Lib/prisma.ts              # Singleton PrismaClient (uses @prisma/adapter-pg driver)
  generated/prisma/          # Auto-generated Prisma client (do not edit)
  prisma/schema.prisma       # Data model + PostGIS extension
  prisma/migrations/         # Migration history
  reports/route.ts           # Express Router — all routes defined here
  src/
    index.ts                 # App entry: registers CORS, JSON, Swagger UI, router
    presentation/
      AuthController.ts      # User CRUD + JWT login
      ReportController.ts    # Report CRUD + geofencing + Cloudinary upload
    middlewares/auth.ts      # authMiddleware (JWT verify) + adminMiddleware (tipo check)
    services/cloudinary.ts   # upload/delete helpers using buffer-based stream
    config/multer.ts         # memoryStorage multer instance (no disk writes)
    docs/                    # Swagger/OpenAPI spec pieces
    __tests__/
      __mocks__/prisma.ts    # vi.fn() mock of entire PrismaClient
      user.test.ts
      report.test.ts
```

### Mobile structure

```
alertaUFMT/
  app/
    _layout.tsx              # Root layout: wraps everything in <AuthProvider>
    auth/login.tsx           # Login + register screen (toggle between modes)
    (tabs)/
      _layout.tsx            # Tab navigator (Mapa, Perfil)
      index.tsx              # Map screen — primary screen, all report interaction
      perfil.tsx             # Profile / logout
  contexts/AuthContexts.tsx  # AuthContext: signed, user, signIn/Up/Out; persists to AsyncStorage
  services/api.ts            # Axios instance; baseURL from EXPO_PUBLIC_API_URL; token set on login
  types/Reports.ts           # Report interface
  constants/Colors.ts        # COLORS palette (referenced everywhere instead of raw hex)
```

### Key design decisions

**Authentication flow**: JWT token is stored in AsyncStorage under `@UFMTAuth:token`. On app boot, `AuthProvider` reads it and sets `api.defaults.headers.Authorization`. There is no token refresh — tokens expire in 30 days.

**User roles**: `tipo` field is `"Comum"` or `"Administrador"`. Role is embedded in the JWT payload and re-checked server-side on every protected route via `req.userTipo`.

**Email restriction**: Registration requires `@sou.ufmt.br` domain, enforced both in the mobile form and the API (`EMAIL_REGEX` in `AuthController.ts`).

**Geofencing**: Both the mobile app and the API independently validate that a new report is within 1 500 m of the Campus Araguaia centroid (`-15.8767, -52.3131`). The API uses a PostGIS `ST_DWithin` raw query as the authoritative check; the mobile validates first to give instant feedback.

**PostGIS raw queries**: Prisma does not natively support `geography` types, so `store` and `update` in `ReportController` use `prisma.$queryRaw` to write the `location` column. `ST_SetSRID(ST_MakePoint(lng, lat), 4326)` is the pattern used throughout.

**Image uploads**: Multer stores the file in memory (`memoryStorage`). The buffer is streamed directly to Cloudinary. If the DB insert fails after a successful upload, `deleteFromCloudinary` is called to roll back.

**Tests**: Vitest with Supertest. Prisma is mocked globally (`vi.mock('../../Lib/prisma.js', ...)`). The mock object lives in `src/__tests__/__mocks__/prisma.ts`. Tests spin up a minimal Express app with controllers mounted directly — no real DB or HTTP server involved.

**Visitor mode**: Unauthenticated users can view the map and all reports. `GET /reports` has no auth middleware. The mobile shows a banner and blocks the long-press create flow if `signed === false`.

---

## Known gaps (from GAP_ANALYSIS.md)

Features specified in the TCC document but not yet implemented in the frontend:
- RN04: Like/reinforce button on reports
- RF10: In-app notification when admin changes report status
- Edit/delete own report UI (API endpoints exist)
- Profile screen: edit name/RGA/password (API endpoints exist)
- RGA field in the registration form
- Admin user management screen
- Filter reports by responsible user
