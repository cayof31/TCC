import type { Response, Request } from "express";
import { prisma } from "../../Lib/prisma";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { logger } from "../utils/logger";

const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@sou\.ufmt\.br$/;

// RNF10: token de acesso curto + refresh longo (renovação programada)
const ACCESS_EXPIRES = "1d";
const REFRESH_EXPIRES = "30d";
const refreshSecret = (): string =>
  (process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET) as string;

function signAccessToken(user: { id: number; tipo: string }): string {
  return jwt.sign(
    { id: user.id, tipo: user.tipo, type: "access" },
    process.env.JWT_SECRET as string,
    { expiresIn: ACCESS_EXPIRES },
  );
}

function signRefreshToken(user: { id: number }): string {
  return jwt.sign({ id: user.id, type: "refresh" }, refreshSecret(), {
    expiresIn: REFRESH_EXPIRES,
  });
}

export class UserController {

  async index(_req: Request, res: Response) {
    const users = await prisma.user.findMany({
      select: { id: true, nome: true, email: true, rga: true, tipo: true, createdAt: true },
    });
    return res.json(users);
  }

  async login(req: Request, res: Response) {
    const { email, senha } = req.body;
    const user = await prisma.user.findUnique({ where: { email } });

    if (!user) {
      return res.status(404).json({ error: "Usuário não encontrado" });
    }

    const isValidPassword = await bcrypt.compare(senha, user.senha);
    if (!isValidPassword) {
      return res.status(401).json({ error: "Senha inválida" });
    }

    const token = signAccessToken(user);
    const refreshToken = signRefreshToken(user);

    logger.audit("user.login", {
      actorId: user.id,
      entity: "user",
      entityId: user.id,
      email: user.email,
    });

    return res.json({
      user: {
        id: user.id,
        nome: user.nome,
        email: user.email,
        rga: user.rga,
        tipo: user.tipo,
      },
      token,
      refreshToken,
    });
  }

  // RNF10: troca um refresh token válido por um novo token de acesso
  async refresh(req: Request, res: Response) {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      return res.status(400).json({ error: "Refresh token não fornecido" });
    }
    try {
      const decoded = jwt.verify(refreshToken, refreshSecret()) as {
        id: number;
        type?: string;
      };
      if (decoded.type !== "refresh") {
        return res.status(401).json({ error: "Token inválido" });
      }
      const user = await prisma.user.findUnique({
        where: { id: decoded.id },
        select: { id: true, tipo: true },
      });
      if (!user) {
        return res.status(401).json({ error: "Usuário não encontrado" });
      }
      return res.json({ token: signAccessToken(user) });
    } catch {
      return res.status(401).json({ error: "Refresh token inválido ou expirado" });
    }
  }

  // RF12: registra o logout (token é stateless; aqui apenas auditamos o evento)
  async logout(req: Request, res: Response) {
    logger.audit("user.logout", {
      actorId: req.userId,
      entity: "user",
      entityId: req.userId,
    });
    return res.status(204).send();
  }

  async update(req: Request, res: Response) {
    const { id } = req.params;
    const { nome, senha, rga, tipo } = req.body;

    const isAdmin = req.userTipo === "Administrador";
    const isSelf = req.userId === Number(id);

    // RN05: usuário edita os próprios dados; RN02: admin pode editar qualquer um
    if (!isSelf && !isAdmin) {
      return res.status(403).json({ error: "Você só pode editar seus próprios dados" });
    }

    const user = await prisma.user.findUnique({ where: { id: Number(id) } });
    if (!user) {
      return res.status(404).json({ error: "Usuário não encontrado" });
    }

    const data: {
      nome?: string;
      senha?: string;
      rga?: string | null;
      tipo?: string;
    } = {};
    if (nome) data.nome = nome;
    if (senha) data.senha = await bcrypt.hash(senha, 8);
    // rga é opcional: string vazia limpa o campo (null)
    if (rga !== undefined) data.rga = rga === "" ? null : rga;
    // Somente admin pode alterar o tipo (evita escalonamento de privilégio)
    if (tipo && isAdmin) data.tipo = tipo;

    const updatedUser = await prisma.user.update({
      where: { id: Number(id) },
      data,
      select: { id: true, nome: true, email: true, rga: true, tipo: true },
    });

    return res.json(updatedUser);
  }

  async register(req: Request, res: Response) {
    try {
      const { nome, email, senha, tipo, rga } = req.body;

      if (!EMAIL_REGEX.test(email)) {
        return res.status(400).json({ error: "Email inválido. Use um email institucional (@sou.ufmt.br)." });
      }

      const userExists = await prisma.user.findUnique({ where: { email } });
      if (userExists) {
        return res.status(400).json({ error: "Email já cadastrado." });
      }

      const hashedPassword = await bcrypt.hash(senha, 8);
      const resolvedTipo = req.userTipo === "Administrador" ? (tipo ?? "Comum") : "Comum";
      const user = await prisma.user.create({
        data: {
          nome,
          email,
          senha: hashedPassword,
          tipo: resolvedTipo,
          rga: rga ? rga : null, // RGA é opcional
        },
      });

      return res.status(201).json({ id: user.id, nome: user.nome, email: user.email, rga: user.rga, tipo: user.tipo });
    } catch (error) {
      logger.error("Erro ao criar usuário", error);
      return res.status(500).json({ error: "Internal Server Error" });
    }
  }

  // Lembrar: ao deletar conta, mover reports para usuário de salvamento
  async delete(req: Request, res: Response) {
    const { id } = req.params;
    const targetId = Number(id);

    // Evita que o admin exclua a própria conta (lockout)
    if (req.userId === targetId) {
      return res.status(400).json({ error: "Você não pode excluir a própria conta." });
    }

    const user = await prisma.user.findUnique({ where: { id: targetId } });
    if (!user) {
      return res.status(404).json({ error: "Usuário não encontrado" });
    }

    // Usuário com alertas não pode ser removido (restrição de chave estrangeira)
    const reportCount = await prisma.report.count({ where: { userId: targetId } });
    if (reportCount > 0) {
      return res.status(400).json({
        error: `Usuário possui ${reportCount} alerta(s) e não pode ser excluído.`,
      });
    }

    await prisma.user.delete({ where: { id: targetId } });

    logger.audit("user.delete", {
      actorId: req.userId,
      entity: "user",
      entityId: targetId,
    });

    return res.status(204).send();
  }
}
