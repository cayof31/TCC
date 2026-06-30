# Pendências do App vs TCC — Roadmap de Implementação

Lista derivada do cruzamento do documento do TCC com o código atual.
Legenda: ⬜ a fazer · 🟡 em andamento · ✅ concluído · *(API pronta)* = endpoint já existe, falta só UI.

---

## 1. CRUD de alerta próprio — usuário comum (Tabela 3.15) ✅
Caso de uso pede Ver, Adicionar, **Atualizar** e **Excluir**.
- ✅ Editar alerta próprio — botão "Editar" no card reabre o modal em modo edição (PUT)
- ✅ Excluir alerta próprio — botão "Excluir" com confirmação (DELETE)
- ✅ Excluir como admin — admin vê "Excluir" em qualquer alerta
- Notas: o botão "Editar" só aparece para o dono; "Excluir" para dono ou admin.
  Troca de foto na edição ainda não é suportada (o PUT é JSON, sem upload) — avisa o usuário e preserva a foto atual.
  Pendente (RF13): edição de alerta de **outro** usuário pelo admin (o `PUT /reports/:id` só permite o dono).

## 2. Perfil / Configurações (Tabela 3.16 / 3.3.1.1) ✅
- ✅ Editar nome — modal "Editar perfil" (PUT `/users/:id`)
- ✅ Editar senha — campo nova senha + confirmação (mín. 6, opcional)
- ✅ Editar RGA — UI + API (`update` agora lê `rga`; string vazia limpa → null)
- Extras: `login` e `index` agora retornam `rga`; `User` no AuthContext ganhou `rga`;
  novo `updateUser()` no contexto reflete/persiste as mudanças sem novo login.
- RGA exibido no card do perfil ("Não informado" quando vazio).

## 3. Cadastro (Tabela 3.11) ✅
- ✅ Campo RGA (opcional) no formulário de cadastro (UI + `register` na API agora grava `rga`)
- ✅ Link "Saiba mais sobre o app" na tela de login/cadastro (Alert explicando app + restrição @sou.ufmt.br)

## 4. Administração — Gerenciar Usuários (Tabela 3.19) ✅
- ✅ Tela `app/admin/usuarios.tsx`: lista usuários, editar (nome, RGA, perfil, redefinir senha) e excluir
- ✅ Acesso via botão "Gerenciar usuários" no perfil (só admin); rota com header azul no `_layout`
- Backend ajustado:
  - `PUT /users/:id` agora permite **admin editar qualquer usuário** e alterar `tipo` (só admin) — antes só o próprio (RN05). Cumpre RN02/Tabela 3.19.
  - `DELETE /users/:id`: bloqueia auto-exclusão e usuário **com alertas** (evita 500 por FK), com mensagem clara.
  - Mock de teste ganhou `report.count`; teste de delete ajustado (admin deletando outro). Suíte segue 20/24.

## 5. Notificações in-app (RF10 / Tabela 3.18) ✅
- ✅ Modelo `Notification` (migration `notifications`) + relações em User/Report
- ✅ `updateStatus` gera notificação para dono + reforçadores (exceto o admin), sem travar a alteração se falhar
- ✅ Endpoints: `GET /notifications`, `PATCH /notifications/:id/read`, `PATCH /notifications/read-all`
- ✅ App: `NotificationsContext` (busca, contagem não lidas, marcar lida/todas, polling 30s)
- ✅ Aba "Avisos" com badge de não lidas (escondida para visitante); tela lista + marcar como lida + pull-to-refresh
- Limitação: sem push real (RF-F03 e-mail/SMS é futuro); recebimento via polling/refresh ao abrir a aba.
  Polling não pausa em background (melhoria possível com AppState).

## 6. Busca e filtros (RF11 / 3.3.1.1) ✅
- ✅ Filtro por **usuário responsável** (chips no sheet; `GET /reports` agora inclui `user{ id, nome }`)
- ✅ Filtro por **localização** (campus: Todos/Pontal/Barra, via ray-casting nos polígonos)
- ✅ **Busca textual** (título, descrição, categoria, responsável) no topo do sheet
- Extras: sheet virou ScrollView (maxHeight 85%); responsável exibido no card do alerta;
  `activeFilterCount` e "Limpar" passam a considerar os novos filtros.

## 7. Logs e auditoria (RF12 / RNF14 / Qualidade) ✅
- ✅ RF12 — logout logado: `POST /users/logout` (auth) audita o evento; `signOut` no app o chama antes de limpar a sessão
- ✅ RNF14 — logger emite **JSON puro** (timestamp, level, message + contexto); novo `logger.audit(action, {actorId, entity, entityId, outcome, ...})` cobre data/usuário/entidade/dados/status
- ✅ Auditabilidade — persistência em arquivo **mensal** `logs/app-AAAA-MM.log` (retenção ≥6 meses por arquivos mensais); `logs/` no .gitignore
- Call sites migrados para `audit`: user.login, **user.logout**, user.delete, report.status_change, report.delete
- Config: `LOG_LEVEL`, `LOG_DIR`, `LOG_TO_FILE`; em testes (VITEST) não escreve arquivo

## 8. Infra e segurança (RNF) ✅
- ✅ RNF08 — `Dockerfile` do backend + `.dockerignore`; `docker-compose` agora sobe **db + api**
  (healthcheck no db, `migrate deploy` no start, volume `api_logs`). `compose config` validado.
- ✅ RNF09 — loader `src/config/env.ts` carrega `.env.<NODE_ENV>` + `.env`; templates
  `.env.development.example` / `.env.production.example`; `.gitignore` mantém só os `*.example`
- ✅ RNF10 — token de acesso curto (1d) + **refresh token** (30d); `POST /users/refresh`;
  `authMiddleware` rejeita refresh token; app guarda o refresh e renova no `401` via interceptor Axios
- ✅ RNF13 — `README.md` completo (arquitetura, instalação, Docker, endpoints, modelo de dados, logs, dev)
- Nota: frontend Expo roda via Expo CLI (não conteinerizado — documentado no README)

## 9. Qualidade — testes (3.3.5) ✅
- ✅ Corrigidas as 4 falhas pré-existentes (POST: geofencing+insert via `mockResolvedValueOnce`; DELETE: `findUnique` + status 200/404; auth-sim admin no app de teste)
- ✅ Cobertura **≥70%** (atual ~78% stmts / ~80% lines) — limite travado em `vitest.config.ts` (statements/lines: 70)
- Novos testes: NotificationController, `updateStatus` (+ geração de notificações), logout, refresh JWT, logger, authMiddleware/adminMiddleware
- Suíte: **45/45 passando** (era 20/24). `@vitest/coverage-v8` adicionado; cloudinary (SDK externo) fora do include de cobertura.

---

### Já implementado
RF01, RF02, RF03/05/06/14, RF07/08, RF09, RF11 (status+categoria), RF13 (status),
RN01–RN05 (inclui **RN04 reforço/like**), sumiço de resolvidos após 15 dias (Tabela 3.17),
dois campi (Barra + Pontal, adianta o RF-F07).
