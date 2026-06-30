import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

interface TokenPayload {
  id: number;
  tipo: string;
  type?: string;
  iat: number;
  exp: number;
}

export function authMiddleware(req: Request, res: Response, next: NextFunction) {
  const { authorization } = req.headers;

  if (!authorization) {
    return res.status(401).json({ error: "Token não fornecido" });
  }

  const [, token] = authorization.split(" ");

  try {
    const decoded = jwt.verify(token as string, process.env.JWT_SECRET as string);
    const { id, tipo, type } = decoded as TokenPayload;

    // Refresh tokens não valem para acessar rotas protegidas (RNF10)
    if (type === "refresh") {
      return res.status(401).json({ error: "Token inválido" });
    }

    req.userId = id;
    req.userTipo = tipo;

    return next();
  } catch (error) {
    return res.status(401).json({ error: "Token inválido" });
  }
}

export function adminMiddleware(req: Request, res: Response, next: NextFunction) {
  if (req.userTipo !== "Administrador") {
    return res.status(403).json({ error: "Acesso restrito a administradores" });
  }
  return next();
}