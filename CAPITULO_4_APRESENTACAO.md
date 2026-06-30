# 4 APRESENTAÇÃO DO SISTEMA

> Observações de uso deste rascunho:
> - Os marcadores **[INSERIR FIGURA N – descrição]** indicam onde colar a captura de tela. Cada figura é citada no texto **antes** de aparecer (ex.: "conforme a Figura 4.X"); a legenda segue o padrão ABNT ("Fonte: Autor, 2026.").
> - Mapeamento das capturas que você já enviou: a tela de **Filtros** → Figura 4.3; **Novo Alerta** → Figura 4.4; **detalhe com status PENDENTE/Reforçado** → Figura 4.5; **detalhe com status RESOLVIDO** → Figura 4.6 (que também serve de base para a Seção 4.2.1).
> - Ajuste a numeração das figuras para o padrão sequencial do restante do documento, se necessário.

Este capítulo apresenta o resultado da implementação do sistema AlertaUFMT, demonstrando as interfaces gráficas desenvolvidas e o fluxo de interação de cada perfil de usuário. Diferentemente da especificação apresentada no Capítulo 3, que descreve os requisitos de forma abstrata, esta seção evidencia como tais requisitos foram materializados na aplicação móvel, construída em React Native com o framework Expo. A interface adota componentes e diretrizes do *Material Design*, padronizando cartões, chips de seleção, botões de ação flutuantes e estados de elevação, o que confere consistência visual e contribui para os atributos de usabilidade e manutenibilidade especificados na Tabela 3.5.

A apresentação está organizada segundo os três perfis de acesso definidos no projeto — Visitante, Usuário Comum e Administrador —, percorrendo as telas na ordem natural de utilização: autenticação, visualização, filtragem e registro de alertas no mapa, detalhamento e reforço de uma ocorrência, acompanhamento de notificações, gerenciamento do perfil e, por fim, as funcionalidades administrativas.

A navegação principal é estruturada em uma barra de abas inferior, presente em todas as telas autenticadas, que dá acesso direto às três áreas centrais do sistema: o **Mapa**, os **Avisos** (notificações) e o **Perfil**. A aba de Avisos exibe um contador (*badge*) com o número de notificações não lidas e permanece oculta para visitantes não autenticados, uma vez que esse público não possui alertas vinculados à sua conta.

## 4.1 INTERFACE GRÁFICA PARA O USUÁRIO

As telas voltadas ao Visitante e ao Usuário Comum foram projetadas priorizando a simplicidade e a curva de aprendizado reduzida, tendo o mapa como elemento condutor de toda a experiência. O objetivo central é permitir que qualquer integrante da comunidade acadêmica visualize, filtre e registre ocorrências com o mínimo de etapas.

### 4.1.1 Autenticação: Login e Cadastro

A tela de autenticação é o ponto de entrada do aplicativo. Ela concentra, em um único cartão, as operações de login e de cadastro, alternadas por um seletor superior ("Entrar" / "Criar conta"), evitando a duplicação de telas e mantendo o contexto visual do usuário. No topo, são exibidos o brasão da UFMT e a identificação do campus, reforçando o vínculo institucional da aplicação. A tela de autenticação é apresentada na Figura 4.1.

**[INSERIR FIGURA 4.1 – Tela de login e cadastro]**

*Figura 4.1 – Tela de autenticação (login e cadastro)*
*Fonte: Autor, 2026.*

No modo de cadastro, são solicitados o nome completo, o RGA (Registro Geral Acadêmico, de preenchimento opcional), o e-mail institucional e a senha. O sistema aplica validações no próprio formulário antes de enviar os dados à API: o e-mail deve obrigatoriamente pertencer ao domínio institucional `@sou.ufmt.br`, em atendimento à regra de restrição de acesso à comunidade acadêmica, e a senha deve conter no mínimo seis caracteres. O campo de senha dispõe de um ícone que alterna entre o texto oculto e visível, facilitando a conferência no momento da digitação. Caso alguma validação não seja satisfeita, o aplicativo exibe uma mensagem de alerta orientando a correção, sem submeter a requisição.

No modo de login, são exigidos apenas o e-mail e a senha. Ao autenticar com sucesso, a API retorna um *token* de acesso JWT (*JSON Web Token*) de curta duração, acompanhado de um *refresh token* válido por 30 dias; ambos são armazenados localmente no dispositivo, e o *token* de acesso é renovado automaticamente quando expira, sem exigir novo login (RNF10). Em caso de falha de conexão ou de credenciais inválidas, uma notificação distingue o tipo de erro — ausência de comunicação com o servidor ou dados incorretos —, fornecendo retorno claro ao usuário.

A tela contempla, ainda, dois acessos secundários. O primeiro, "Saiba mais sobre o app", apresenta uma descrição sucinta da finalidade do sistema e da restrição de cadastro. O segundo, "Ver mapa sem login", concretiza o perfil **Visitante**: ao acioná-lo, o usuário é direcionado diretamente ao mapa em modo somente leitura, podendo observar todos os alertas registrados sem autenticação, em conformidade com o requisito RF14.

### 4.1.2 Visualização do Mapa de Alertas

O mapa constitui a tela central do AlertaUFMT e o eixo a partir do qual todas as demais funcionalidades se articulam. Ele é renderizado por meio da biblioteca `react-native-maps`, integrada à API do Google Maps, e exibe, sobreposto, o polígono que delimita o perímetro do campus. Quando a permissão de localização é concedida, a posição atual do usuário é destacada, auxiliando na orientação espacial. A tela do mapa, com os controles e os alertas plotados, é apresentada na Figura 4.2.

**[INSERIR FIGURA 4.2 – Mapa com os alertas plotados e controles]**

*Figura 4.2 – Mapa de alertas do campus*
*Fonte: Autor, 2026.*

Sobre o mapa são posicionados três controles principais. No canto superior esquerdo, o botão de filtros (ícone de controles deslizantes) abre o painel de filtragem descrito na Seção 4.1.3. Ao centro, dois botões de navegação rápida — "Pontal" e "Barra" — reposicionam a câmera do mapa sobre cada um dos dois campi atendidos pelo sistema, Pontal do Araguaia e Barra do Garças; esse suporte a múltiplos campi antecipa, em parte, o requisito futuro RF-F07. No canto superior direito, o botão de recentralização reposiciona o mapa sobre a localização atual do usuário.

Cada ocorrência cadastrada é representada por um marcador georreferenciado em formato de "pino". A cor do marcador comunica o estado do alerta de forma imediata: o vermelho indica alertas pendentes ou em andamento, enquanto o verde sinaliza alertas resolvidos. No interior de cada pino, um ícone representa a categoria do problema — infraestrutura, animal, elétrico, hidráulico, segurança ou outros —, permitindo que o usuário interprete o panorama de ocorrências do campus de relance, sem necessidade de abrir cada registro. Essa codificação visual atende ao requisito RF02, que estabelece a exibição de todos os alertas no mapa a todos os níveis de usuário.

### 4.1.3 Filtragem de Alertas

O painel de filtros é aberto a partir do botão de controles deslizantes do mapa e é apresentado como uma folha deslizante inferior (*bottom sheet*), conforme a Figura 4.3. Ele concentra todos os critérios de busca previstos para o requisito RF11, e o botão inferior exibe, em tempo real, a quantidade de alertas que satisfazem a combinação de filtros ativa (por exemplo, "Ver 14 alertas"), atualizando a contagem à medida que os critérios são alterados.

**[INSERIR FIGURA 4.3 – Painel de filtros]**

*Figura 4.3 – Painel de filtragem de alertas*
*Fonte: Autor, 2026.*

Os critérios disponíveis são:

- **Status:** chips para "Pendente", "Em andamento" e "Resolvido", com a mesma codificação de cores adotada nos marcadores do mapa.
- **Incluir resolvidos antigos:** um seletor que, quando ativado, passa a exibir também os alertas resolvidos há mais de 15 dias. Por padrão, esses alertas são ocultados, em conformidade com a regra descrita na Tabela 3.17, segundo a qual ocorrências resolvidas deixam de ser exibidas aos usuários comuns após esse período.
- **Localização:** filtra os alertas por campus — "Todos", "Pontal do Araguaia" ou "Barra do Garças" —, classificação obtida por meio da verificação geométrica da posição de cada alerta em relação aos polígonos dos campi.
- **Categoria:** chips de seleção múltipla para Infraestrutura, Animal, Elétrico, Hidráulico, Segurança e Outros. Conforme indicado na própria tela, quando nenhuma categoria é selecionada, todas são exibidas.
- **Responsável:** chips que filtram os alertas pelo usuário que os registrou (por exemplo, "Admin UFMT", "Gabriela Baggio", "Cayo Felipe Teodoro Correia"), atendendo à exigência de filtragem por usuário responsável prevista na especificação de Gerenciamento de Alertas.

### 4.1.4 Registro de um Novo Alerta

O registro de uma nova ocorrência é iniciado por um gesto de pressionar e segurar (*long-press*) sobre o ponto desejado do mapa, o que define automaticamente a localização do alerta com precisão geográfica e dispensa o preenchimento manual de coordenadas. Em seguida, o formulário "Novo Alerta" é exibido em uma folha deslizante, conforme a Figura 4.4.

**[INSERIR FIGURA 4.4 – Formulário de registro de novo alerta]**

*Figura 4.4 – Formulário de cadastro de alerta*
*Fonte: Autor, 2026.*

O formulário solicita o título do problema (campo obrigatório), a categoria, uma fotografia e uma descrição opcional. A categoria é escolhida por meio de chips de seleção rápida. A fotografia é adicionada ao se tocar na área indicada por "Toque para adicionar foto", podendo ser obtida tanto pela câmera do dispositivo quanto pela galeria, e é comprimida antes do envio para reduzir o consumo de dados. Ao confirmar em "Registrar Alerta", os dados são transmitidos à API no formato *multipart/form-data*, e a fotografia é encaminhada ao serviço de armazenamento em nuvem (Cloudinary), cujo endereço resultante é persistido junto ao registro.

Cabe destacar a aplicação da regra de negócio RN03: o sistema só permite a criação de um alerta caso as coordenadas selecionadas estejam dentro do perímetro delimitado do campus. Essa validação ocorre em duas camadas — uma verificação imediata no aplicativo, para retorno instantâneo ao usuário, e a verificação autoritativa no servidor, realizada por meio de consulta espacial PostGIS (`ST_Within`). Concluído o registro, o novo marcador passa a ser exibido no mapa após a atualização automática da listagem.

### 4.1.5 Detalhamento e Reforço de um Alerta

Ao tocar em um marcador, o aplicativo exibe um cartão deslizante com os detalhes da ocorrência selecionada, conforme a Figura 4.5. O cartão apresenta um selo colorido com o status atual (por exemplo, "PENDENTE"), o título, um cabeçalho com a categoria e o nome do usuário responsável, a fotografia anexada (quando disponível) e a descrição. Essa visualização está disponível inclusive para o perfil Visitante, garantindo a transparência das informações registradas pela comunidade.

**[INSERIR FIGURA 4.5 – Cartão de detalhes do alerta com a ação de reforço]**

*Figura 4.5 – Detalhamento e reforço de um alerta*
*Fonte: Autor, 2026.*

O cartão materializa a regra de negócio RN04, que permite a qualquer usuário autenticado "reforçar" um alerta como forma de indicar prioridade. O botão de reforço exibe a contagem de reforços acumulados (por exemplo, "1 reforço") e alterna entre os estados "Reforçar" e "Reforçado", refletindo se o usuário já apoiou aquela ocorrência. A atualização é otimista — a interface responde imediatamente ao toque — e cada usuário pode contribuir com, no máximo, um reforço por alerta. Para usuários não autenticados, a ação de reforço permanece indisponível, em coerência com o caráter colaborativo restrito à comunidade cadastrada.

### 4.1.6 Notificações

A tela de notificações, acessível pela aba "Avisos", materializa o requisito RF10, segundo o qual o usuário deve ser informado sobre a mudança de status dos alertas que registrou ou reforçou. As notificações são apresentadas em uma lista cronológica, conforme a Figura 4.6, na qual cada item exibe a mensagem correspondente, um selo colorido indicando o novo status (pendente, em andamento ou resolvido) e o tempo decorrido desde o evento.

**[INSERIR FIGURA 4.6 – Tela de notificações]**

*Figura 4.6 – Lista de notificações do usuário*
*Fonte: Autor, 2026.*

As notificações ainda não lidas recebem destaque visual e são contabilizadas no *badge* da barra de abas. O usuário pode marcar uma notificação individual como lida ao tocá-la, ou utilizar a opção "Marcar todas como lidas", disponível no topo da tela. A lista é atualizada automaticamente ao abrir a aba, por consulta periódica ao servidor e também por meio do gesto de puxar para atualizar (*pull-to-refresh*). Quando o usuário não está autenticado, a tela apresenta um estado informativo convidando ao login.

### 4.1.7 Gerenciamento de Perfil

A tela de perfil concentra as informações da conta e as ações de gerenciamento pessoal do usuário. No cabeçalho, é exibido um avatar gerado a partir das iniciais do nome, seguido de um selo que identifica o perfil de acesso (Estudante, para usuários comuns, ou Administrador). Logo abaixo, um cartão reúne os dados da conta — e-mail, RGA e perfil —, conforme a Figura 4.7.

**[INSERIR FIGURA 4.7 – Tela de perfil do usuário]**

*Figura 4.7 – Tela de perfil*
*Fonte: Autor, 2026.*

A edição das informações pessoais é realizada por meio de um painel deslizante acionado pelo botão "Editar perfil", apresentado na Figura 4.8. Nele, o usuário pode atualizar o nome, o RGA e, opcionalmente, definir uma nova senha — campo que, se deixado em branco, mantém a senha vigente. Quando uma nova senha é informada, o sistema solicita a sua confirmação e valida o comprimento mínimo, prevenindo erros de digitação. Essa funcionalidade atende à regra RN05, que assegura ao usuário a edição apenas de seus próprios dados.

**[INSERIR FIGURA 4.8 – Painel de edição de perfil]**

*Figura 4.8 – Edição das informações do perfil*
*Fonte: Autor, 2026.*

A tela disponibiliza, por fim, a opção "Encerrar sessão", que realiza o *logout* — evento também registrado no servidor para fins de auditoria (RF12) — e remove os *tokens* armazenados, redirecionando o usuário à tela de autenticação. Para usuários com perfil Administrador, um atalho adicional, "Gerenciar usuários", é exibido nesta mesma tela, dando acesso às funcionalidades administrativas descritas na seção seguinte.

## 4.2 INTERFACE GRÁFICA PARA O ADMINISTRADOR

O perfil Administrador acumula todas as permissões do Usuário Comum e dispõe, adicionalmente, de recursos voltados à manutenção da integridade do sistema. Tais recursos só são exibidos quando o perfil do usuário autenticado é identificado como administrador, informação que trafega de forma assinada dentro do *token* JWT e é reverificada no servidor a cada requisição protegida. Dessa forma, as operações sensíveis permanecem inacessíveis aos demais perfis, em conformidade com as regras de negócio RN01 e RN02.

### 4.2.1 Gestão do Ciclo de Vida dos Alertas

Quando um administrador abre o cartão de detalhes de um alerta, descrito na Seção 4.1.5, são exibidos controles adicionais ausentes para os demais perfis, conforme a Figura 4.9. A seção "Alterar status" disponibiliza três botões — "Pendente", "Em andamento" e "Resolvido" — que permitem reclassificar a ocorrência diretamente do mapa, com o botão correspondente ao status atual em destaque. Essa funcionalidade concretiza o requisito RF09.

**[INSERIR FIGURA 4.9 – Cartão de alerta na visão do administrador (alterar status e excluir)]**

*Figura 4.9 – Gestão do ciclo de vida do alerta pelo administrador*
*Fonte: Autor, 2026.*

A alteração de status é o evento que dispara, de forma automática, as notificações apresentadas na Seção 4.1.6, fechando o ciclo de comunicação entre a administração do campus e a comunidade que registrou ou reforçou o alerta. A mudança reflete-se imediatamente na cor do marcador exibido no mapa — por exemplo, tornando-o verde ao ser definido como "Resolvido" —, fornecendo retorno visual a todos os usuários. O mesmo cartão disponibiliza ainda o botão "Excluir", protegido por uma confirmação, que permite ao administrador remover ocorrências indevidas de qualquer usuário, em atendimento ao requisito RF13.

### 4.2.2 Gerenciamento de Usuários

A tela de gerenciamento de usuários é acessada a partir do atalho presente na tela de perfil do administrador e apresenta a relação de todas as contas cadastradas no sistema, conforme a Figura 4.10. Cada usuário é representado por um cartão que reúne avatar, nome, e-mail, perfil de acesso e RGA, quando informado. A própria conta do administrador é assinalada com a etiqueta "você", evitando confusão durante as operações.

**[INSERIR FIGURA 4.10 – Tela de gerenciamento de usuários]**

*Figura 4.10 – Listagem de usuários (visão do administrador)*
*Fonte: Autor, 2026.*

A partir dessa listagem, o administrador pode editar ou excluir contas. A edição é realizada por meio de um painel deslizante, exibido na Figura 4.11, no qual é possível alterar o nome e o RGA, redefinir a senha do usuário e, sobretudo, modificar o seu perfil de acesso entre "Comum" e "Administrador" — operação que concretiza a regra RN02, restrita exclusivamente a administradores. A exclusão de uma conta é precedida de uma caixa de confirmação, dado o caráter irreversível da ação. Como medida de segurança, o sistema impede que o administrador exclua a própria conta, evitando a perda acidental de acesso administrativo.

**[INSERIR FIGURA 4.11 – Painel de edição de usuário]**

*Figura 4.11 – Edição de um usuário pelo administrador*
*Fonte: Autor, 2026.*

## 4.3 CONSIDERAÇÕES SOBRE A IMPLEMENTAÇÃO

As interfaces apresentadas neste capítulo demonstram a aderência da implementação aos requisitos especificados no Capítulo 3, evidenciando a viabilidade técnica do uso de Informação Geográfica Voluntária (VGI) no contexto do Campus Araguaia. A escolha por uma navegação centrada no mapa, aliada à segmentação de perfis, ao sistema de filtragem multicritério e à codificação visual dos alertas, resultou em uma ferramenta capaz de cumprir o objetivo central do projeto: oferecer um canal ágil e georreferenciado entre a comunidade acadêmica e os setores responsáveis pela manutenção. A adoção de um sistema de componentes baseado no Material Design, reutilizados de forma consistente entre as telas, contribui para a usabilidade e para a manutenibilidade do código, atributos de qualidade priorizados na especificação do sistema.
