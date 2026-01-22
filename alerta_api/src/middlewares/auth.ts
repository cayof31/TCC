import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

interface TokenPayload {
  id: number;
  iat: number;
  exp: number;
}

export function authMiddleware(req: Request, res: Response, next: NextFunction) {
  const { authorization } = req.headers;

  if (!authorization) {
    return res.status(401).json({ error: "Token não fornecido" });
  }

  // O header vem assim: "Bearer kjahsdlkjhasd..."
  // Precisamos separar o "Bearer" do token em si
  const [, token] = authorization.split(" ");

  try {
    // Aqui usamos o MESMO segredo do .env para verificar se o crachá é verdadeiro
    const decoded = jwt.verify(token as string, process.env.JWT_SECRET as string);
    
    const { id } = decoded as TokenPayload;

    // Coloca o ID do usuário dentro da requisição para o Controller usar depois
    req.userId = id; 

    return next();
  } catch (error) {
    return res.status(401).json({ error: "Token inválido" });
  }
}