# Gap Analysis — TCC vs Frontend Implementado

Levantamento de funcionalidades **especificadas no escopo atual** do TCC que ainda faltam no frontend.

---

## Funcionalidades Faltando

### 1. RN04 — Likes/Reforço em alertas ✅
~~O TCC especifica que qualquer usuário pode "reforçar" um alerta com like para aumentar prioridade.~~
**Implementado:** modelo `ReportLike` (1 reforço por usuário/alerta, `@@unique`), endpoint `POST /reports/:id/like` (toggle) e `GET /reports/me/likes`. O `GET /reports` retorna `likeCount`. No app, botão "Reforçar" no card de detalhe com contagem e atualização otimista.

### 2. RF10 — Notificação in-app de mudança de status ❌
Quando admin altera o status de um alerta, o sistema deve notificar o usuário que o registrou (ou que deu like). Não há nenhuma implementação de notificação no app.
> Nota: e-mail/SMS é Requisito Futuro RF-F03, mas a notificação interna é RF10 do escopo atual.

### 3. Editar e excluir alerta próprio ❌
O caso de uso CRUD Alertas (Tabela 3.15) especifica Ver, Adicionar, **Atualizar** e **Excluir** alertas próprios. O frontend só tem Criar e Visualizar — falta UI para editar e deletar o próprio alerta.

### 4. Perfil — Editar informações do usuário ❌
A tela de Perfil/Configurações especificada (seção 3.3.1.1) deve ter Logout **e editar informações** (nome, RGA, senha). A tela atual só tem logout.

### 5. Campo RGA no cadastro ❌
O TCC especifica RGA como campo opcional no cadastro (Tabela 3.11, Tabela 3.16). O formulário de cadastro atual não tem esse campo.

### 6. Filtro por usuário responsável ❌
A especificação de Gerenciamento de Alertas lista "Filtros por status, categoria e **usuário responsável**". O filtro atual tem apenas status e categoria.

### 7. Tela de Administração — Gerenciar Usuários ❌
Tabela 3.19 especifica que o administrador pode visualizar, excluir e alterar informações de usuários pelo app. Não há nenhuma tela de gestão de usuários no frontend.

---

## Já Implementado

| Requisito | Status |
|-----------|--------|
| RF01 — Criar alerta (título, descrição, categoria, imagem, localização) | ✅ |
| RF02 — Mostrar todos os alertas no mapa | ✅ |
| RF03/04/05/06 — Três níveis de usuário + email @sou.ufmt.br | ✅ |
| RF07/08 — Categorias de problema (inclui Animal) | ✅ |
| RF09 — Admin altera status do alerta | ✅ |
| RF11 — Filtros por status e categoria | ✅ |
| RF12 — Logs de login/logout no backend | ✅ |
| RF13 — Admin pode ver, editar e excluir alertas de qualquer usuário | ✅ |
| RF14 — Visitante pode visualizar alertas sem login | ✅ |
| RN01 — Admin edita/exclui alertas de qualquer usuário | ✅ |
| RN02 — Apenas admin cria perfis de outros usuários | ✅ |
| RN03 — Geofencing (só cria dentro do campus) | ✅ |
| RN05 — Usuários só editam seus próprios dados | ✅ |

---

## Tabela de Prioridade

| Item | Complexidade | Impacto no TCC |
|------|-------------|----------------|
| Editar/excluir alerta próprio | Baixa | Alto |
| Perfil com edição de dados | Baixa | Alto |
| RGA no cadastro | Mínima | Médio |
| Likes/reforço (RN04) | Média | Alto |
| Gerenciar usuários (admin) | Média | Alto |
| Notificação in-app (RF10) | Alta | Médio |
| Filtro por usuário | Baixa | Baixo |
