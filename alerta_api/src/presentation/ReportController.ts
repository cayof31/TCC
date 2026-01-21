import "dotenv/config";
import type { Response, Request } from "express";
import { prisma } from "../../Lib/prisma";
import { v2 as cloudinary } from "cloudinary";
import { uploadToCloudinary } from "../services/cloudinary";

export class ReportController {
  // Método para LISTAR os avisos (GET)
  async index(req: Request, res: Response) {
    try {
      const reports = await prisma.report.findMany({
        orderBy: {
          createdAt: "desc", // Mostra os mais recentes primeiro
        },
      });

      return res.json(reports);
    } catch (error) {
      return res.status(500).json({ error: "Erro ao buscar avisos" });
    }
  }

  // Método para CRIAR um aviso (POST)
  async store(req: Request, res: Response) {
    const { userId, titulo, descricao, categoria, latitude, longitude } =
      req.body;
    let fotoUrl = null;

    try {
      if (req.file) {
        try {
          fotoUrl = await uploadToCloudinary(req.file);
        } catch (error) {
          return res
            .status(500)
            .json({ error: "Erro ao fazer upload da imagem." });
        }
      }
      const report = await prisma.$queryRaw`
        INSERT INTO reports (
          "userId",
          titulo, 
          descricao, 
          categoria, 
          latitude, 
          longitude, 
          "fotoUrl", 
          location, 
          status, 
          "createdAt", 
          "updatedAt"
        )
        VALUES (
          ${userId},
          ${titulo}, 
          ${descricao}, 
          ${categoria}, 
          ${latitude}, 
          ${longitude}, 
          ${fotoUrl},
          ST_SetSRID(ST_MakePoint(${longitude}, ${latitude}), 4326), 
          'Pendente', 
          NOW(), 
          NOW()
        )
        RETURNING id, titulo, categoria, status;
      `;

      // O queryRaw retorna um array, pegamos o primeiro item
      const createdReport = Array.isArray(report) ? report[0] : report;

      return res.status(201).json(createdReport);
    } catch (error) {
      console.error(error); // Para você ver o erro no terminal se houver
      return res
        .status(400)
        .json({ error: `Erro ao salvar o aviso no mapa. \n ${error}` });
    }
  }

  async update(req: Request, res: Response) {
    const { id } = req.params;
    const {
      userId,
      titulo,
      descricao,
      categoria,
      latitude,
      longitude,
      fotoUrl,
    } = req.body;

    try {
      const report = await prisma.$queryRaw`
        UPDATE reports
        SET
          userId = ${userId},
          titulo = ${titulo},
          descricao = ${descricao},
          categoria = ${categoria},
          latitude = ${latitude},
          longitude = ${longitude},
          "fotoUrl" = ${fotoUrl},
          location = ST_SetSRID(ST_MakePoint(${longitude}, ${latitude}), 4326),
          "updatedAt" = NOW()
        WHERE id = ${id}
        RETURNING id, titulo, categoria, status;
      `;

      return res.status(200).json(report);
    } catch (error) {
      console.error(error);
      return res.status(400).json({ error: "Erro ao atualizar o aviso." });
    }
  }

  async delete(req: Request, res: Response) {
    const { id } = req.params;
    const { titulo } = req.body;

    try {
      await prisma.$queryRaw`
        DELETE FROM reports
        WHERE id = ${id}
      `;

      return res
        .status(200)
        .json({ message: `Aviso ${titulo} deletado com sucesso.` });
    } catch (error) {
      console.error(error);
      return res.status(400).json({ error: "Erro ao deletar o aviso." });
    }
  }
  // --   ST_GeogFromText(${`POINT(${longitude} ${latitude})`}) Lembra dessa outra forma caso apresente algum problema no futuro
}
