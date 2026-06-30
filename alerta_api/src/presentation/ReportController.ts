import "dotenv/config";
import type { Response, Request } from "express";
import { prisma } from "../../Lib/prisma";
import {
  uploadToCloudinary,
  deleteFromCloudinary,
} from "../services/cloudinary";
import { logger } from "../utils/logger";

const VALID_STATUSES = ["Pendente", "Em andamento", "Resolvido"] as const;
type ReportStatus = typeof VALID_STATUSES[number];

// RN03: polígonos dos campi UFMT em WKT (longitude latitude)
const CAMPUS_PONTAL_WKT = "POLYGON((-52.2721508697119 -15.917630298845435,-52.27799440390789 -15.921814187685447,-52.280597200798674 -15.918440090583015,-52.274587802099795 -15.914035274860014,-52.2721508697119 -15.917630298845435))";
const CAMPUS_BARRA_WKT  = "POLYGON((-52.31522910280745 -15.871781642550669,-52.31448909192674 -15.87671508399955,-52.31374908104602 -15.877525040453504,-52.31313665824819 -15.877770481160217,-52.30936005099489 -15.87791774544071,-52.309053839595975 -15.871904366439798,-52.31522910280745 -15.871781642550669))";

export class ReportController {

  // RF02 / RF11: Lista alertas — acessível a todos; filtros opcionais por status e categoria
  async index(req: Request, res: Response) {
    try {
      const { status, categoria } = req.query;

      const where: Record<string, unknown> = {};
      if (status) where.status = status;
      if (categoria) where.categoria = categoria;

      const reports = await prisma.report.findMany({
        where,
        orderBy: { createdAt: "desc" },
        include: {
          _count: { select: { likes: true } },
          user: { select: { id: true, nome: true } }, // RF11: usuário responsável
        },
      });

      // RN04: expõe a contagem de reforços (likeCount) achatada no objeto
      const withLikes = reports.map(({ _count, ...rest }) => ({
        ...rest,
        likeCount: _count.likes,
      }));

      return res.json(withLikes);
    } catch (error) {
      return res.status(500).json({ error: "Erro ao buscar avisos" });
    }
  }

  // RN04: Reforço (like) — alterna o reforço do usuário autenticado no alerta
  async toggleLike(req: Request, res: Response) {
    const { id } = req.params;
    const userId = req.userId;
    const reportId = Number(id);

    try {
      const report = await prisma.report.findUnique({
        where: { id: reportId },
        select: { id: true },
      });
      if (!report) {
        return res.status(404).json({ error: "Alerta não encontrado." });
      }

      const existing = await prisma.reportLike.findUnique({
        where: { userId_reportId: { userId: userId as number, reportId } },
        select: { id: true },
      });

      if (existing) {
        await prisma.reportLike.delete({ where: { id: existing.id } });
      } else {
        await prisma.reportLike.create({
          data: { userId: userId as number, reportId },
        });
      }

      const likeCount = await prisma.reportLike.count({ where: { reportId } });

      return res.json({ liked: !existing, likeCount });
    } catch (error) {
      logger.error("Erro ao reforçar alerta", error, { reportId, userId });
      return res.status(400).json({ error: "Erro ao reforçar o alerta." });
    }
  }

  // RN04: IDs dos alertas reforçados pelo usuário autenticado
  async myLikes(req: Request, res: Response) {
    const userId = req.userId;
    try {
      const likes = await prisma.reportLike.findMany({
        where: { userId: userId as number },
        select: { reportId: true },
      });
      return res.json(likes.map((l) => l.reportId));
    } catch (error) {
      logger.error("Erro ao buscar reforços do usuário", error, { userId });
      return res.status(500).json({ error: "Erro ao buscar reforços." });
    }
  }

  // RF01: Cria alerta (requer login)
  async store(req: Request, res: Response) {
    const { titulo, descricao, categoria, latitude, longitude } = req.body;
    const userId = req.userId;
    let fotoUrl: string | null = null;
    let fotoPublicId: string | null = null;

    try {
      // RN03: coordenada deve estar dentro de um dos campi UFMT
      const withinCampus = await prisma.$queryRaw<[{ within: boolean }]>`
        SELECT ST_Within(
          ST_SetSRID(ST_MakePoint(${Number(longitude)}, ${Number(latitude)}), 4326),
          ST_Union(
            ST_GeomFromText(${CAMPUS_PONTAL_WKT}, 4326),
            ST_GeomFromText(${CAMPUS_BARRA_WKT}, 4326)
          )
        ) AS within
      `;
      
      if (!withinCampus[0]?.within) {
        return res.status(400).json({ error: "O Alerta deve ser criado dentro de um Campus UFMT." });
      }

      if (req.file) {
        try {
          const { url, publicId } = await uploadToCloudinary(req.file);
          fotoUrl = url;
          fotoPublicId = publicId;
        } catch (error) {
          return res.status(500).json({ error: "Erro ao fazer upload da imagem." });
        }
      }

      const report = await prisma.$queryRaw`
        INSERT INTO reports (
          "userId", titulo, descricao, categoria,
          latitude, longitude, "fotoUrl", location,
          status, "createdAt", "updatedAt"
        )
        VALUES (
          ${userId}, ${titulo}, ${descricao}, ${categoria},
          ${latitude}, ${longitude}, ${fotoUrl},
          ST_SetSRID(ST_MakePoint(${longitude}, ${latitude}), 4326),
          'Pendente', NOW(), NOW()
        )
        RETURNING id, titulo, categoria, status;
      `;

      const createdReport = Array.isArray(report) ? report[0] : report;
      return res.status(201).json(createdReport);
    } catch (error) {
      logger.error("Erro ao salvar alerta", error, { userId });
      if (fotoPublicId) {
        await deleteFromCloudinary(fotoPublicId);
      }
      return res.status(400).json({ error: `Erro ao salvar o aviso no mapa.\n${error}` });
    } finally {
      if (req.file) {
        (req.file as any).buffer = null;
      }
    }
  }

  // Atualiza alerta — apenas o dono pode editar (RN05)
  async update(req: Request, res: Response) {
    const { id } = req.params;
    const { titulo, descricao, categoria, latitude, longitude, fotoUrl } = req.body;
    const userId = req.userId;

    try {
      const report = await prisma.$queryRaw`
        UPDATE reports
        SET
          "userId" = ${userId},
          titulo = ${titulo},
          descricao = ${descricao},
          categoria = ${categoria},
          latitude = ${latitude},
          longitude = ${longitude},
          "fotoUrl" = ${fotoUrl},
          location = ST_SetSRID(ST_MakePoint(${longitude}, ${latitude}), 4326),
          "updatedAt" = NOW()
        WHERE id = ${Number(id)} AND "userId" = ${userId}
        RETURNING id, titulo, categoria, status;
      `;

      const rows = Array.isArray(report) ? report : [report];
      if (rows.length === 0) {
        return res.status(403).json({ error: "Alerta não encontrado ou sem permissão." });
      }

      return res.status(200).json(rows[0]);
    } catch (error) {
      logger.error("Erro ao atualizar alerta", error, { reportId: Number(id), userId });
      return res.status(400).json({ error: "Erro ao atualizar o aviso." });
    }
  }

  // RF09: Admin altera status do alerta (RN01)
  async updateStatus(req: Request, res: Response) {
    const { id } = req.params;
    const { status } = req.body;

    if (!VALID_STATUSES.includes(status as ReportStatus)) {
      return res.status(400).json({
        error: `Status inválido. Use: ${VALID_STATUSES.join(", ")}`,
      });
    }

    try {
      const updated = await prisma.report.update({
        where: { id: Number(id) },
        data: { status },
        select: { id: true, titulo: true, status: true, userId: true },
      });

      logger.audit("report.status_change", {
        actorId: req.userId,
        entity: "report",
        entityId: Number(id),
        status,
      });

      // RF10: notifica quem registrou OU reforçou o alerta (exceto o próprio admin)
      try {
        const likers = await prisma.reportLike.findMany({
          where: { reportId: updated.id },
          select: { userId: true },
        });
        const recipientIds = new Set<number>([
          updated.userId,
          ...likers.map((l) => l.userId),
        ]);
        recipientIds.delete(req.userId as number);

        if (recipientIds.size > 0) {
          await prisma.notification.createMany({
            data: [...recipientIds].map((uid) => ({
              userId: uid,
              reportId: updated.id,
              titulo: updated.titulo,
              status: updated.status,
              mensagem: `O status do alerta "${updated.titulo}" mudou para "${updated.status}".`,
            })),
          });
        }
      } catch (notifyError) {
        // Falha ao notificar não deve impedir a alteração de status
        logger.error("Erro ao gerar notificações", notifyError, {
          reportId: updated.id,
        });
      }

      return res.json(updated);
    } catch (error) {
      logger.error("Erro ao alterar status do alerta", error, {
        reportId: Number(id),
      });
      return res.status(404).json({ error: "Alerta não encontrado." });
    }
  }

  // Deleta alerta — dono ou admin (RN01)
  async delete(req: Request, res: Response) {
    const { id } = req.params;
    const userId = req.userId;
    const userTipo = req.userTipo;

    try {
      const report = await prisma.report.findUnique({
        where: { id: Number(id) },
        select: { id: true, titulo: true, userId: true },
      });

      if (!report) {
        return res.status(404).json({ error: "Alerta não encontrado." });
      }

      if (report.userId !== userId && userTipo !== "Administrador") {
        return res.status(403).json({ error: "Sem permissão para deletar este alerta." });
      }

      await prisma.$queryRaw`DELETE FROM reports WHERE id = ${Number(id)}`;

      logger.audit("report.delete", {
        actorId: userId,
        entity: "report",
        entityId: Number(id),
        actorTipo: userTipo,
      });

      return res.status(200).json({ message: `Aviso "${report.titulo}" deletado com sucesso.` });
    } catch (error) {
      logger.error("Erro ao deletar alerta", error, { reportId: Number(id) });
      return res.status(400).json({ error: "Erro ao deletar o aviso." });
    }
  }
}
