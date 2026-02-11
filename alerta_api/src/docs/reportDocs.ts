/**
 * @swagger
 * /reports:
 *   get:
 *     summary: Listar todos os reports
 *     tags: [Reports]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Lista de reports retornada com sucesso
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Report'
 *       500:
 *         description: Erro interno do servidor
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *
 *   post:
 *     summary: Criar novo report/alerta
 *     tags: [Reports]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ReportCreate'
 *           examples:
 *             infraestrutura:
 *               summary: Problema de infraestrutura
 *               value:
 *                 userId: 1
 *                 titulo: "Buraco na rua"
 *                 descricao: "Grande buraco na Avenida Principal próximo ao semáforo"
 *                 categoria: "infraestrutura"
 *                 latitude: -15.601413
 *                 longitude: -56.097891
 *                 fotoUrl: "https://exemplo.com/foto.jpg"
 *             seguranca:
 *               summary: Problema de segurança
 *               value:
 *                 userId: 2
 *                 titulo: "Assalto na região"
 *                 descricao: "Relatado assalto próximo ao campus"
 *                 categoria: "seguranca"
 *                 latitude: -15.876659
 *                 longitude: -52.313098
 *             semFoto:
 *               summary: Report sem foto
 *               value:
 *                 userId: 1
 *                 titulo: "Poste queimado"
 *                 descricao: "Poste sem iluminação"
 *                 categoria: "iluminacao"
 *                 latitude: -15.123456
 *                 longitude: -56.654321
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - userId
 *               - titulo
 *               - categoria
 *               - latitude
 *               - longitude
 *             properties:
 *               userId:
 *                 type: integer
 *               titulo:
 *                 type: string
 *               descricao:
 *                 type: string
 *               categoria:
 *                 type: string
 *               latitude:
 *                 type: number
 *               longitude:
 *                 type: number
 *               file:
 *                 type: string
 *                 format: binary
 *                 description: Foto do problema (upload via Cloudinary)
 *     responses:
 *       201:
 *         description: Report criado com sucesso
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Report'
 *       400:
 *         description: Dados inválidos
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *             example:
 *               error: "Erro ao salvar o aviso no mapa."
 *
 * /reports/{id}:
 *   get:
 *     summary: Buscar report por ID
 *     tags: [Reports]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID do report
 *         example: 1
 *     responses:
 *       200:
 *         description: Report encontrado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Report'
 *       404:
 *         description: Report não encontrado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *
 *   put:
 *     summary: Atualizar report
 *     tags: [Reports]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID do report
 *         example: 1
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ReportUpdate'
 *     responses:
 *       200:
 *         description: Report atualizado com sucesso
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Report'
 *       400:
 *         description: Erro ao atualizar
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *
 *   delete:
 *     summary: Deletar report
 *     tags: [Reports]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID do report
 *         example: 1
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               titulo:
 *                 type: string
 *                 description: Título do report para confirmação
 *                 example: "Buraco na rua"
 *     responses:
 *       204:
 *         description: Report deletado com sucesso
 *       400:
 *         description: Erro ao deletar
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */