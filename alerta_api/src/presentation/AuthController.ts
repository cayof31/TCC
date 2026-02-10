import type { Response, Request } from "express";
import { prisma } from "../../Lib/prisma";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

export class UserController {

  async index(req: Request, res: Response) {
    const users = await prisma.user.findMany();
    return res.json(users);
  }

  async login(req: Request, res: Response) {
    const { email, senha } = req.body;
    const user = await prisma.user.findUnique({
      where: { email },
    });
    if(!user){
      return res.status(404).json({ error: "Usuário não encontrado" });
    }
    const isValidPassword = await bcrypt.compare(senha, user.senha);
    if (!isValidPassword) {
      return res.status(401).json({ error: "Senha inválida" });
    }
    const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET as string, {
      expiresIn: "30d",
    });

    return res.json({
      user: { id: user.id, nome: user.nome, email: user.email },
      token,
    });
  }

  async Update(req: Request, res: Response) {
    const { id } = req.params;
    const { nome, senha } = req.body;

    const user = await prisma.user.findUnique({
      where: { id: Number(id) },
    });

    if (!user) {
      return res.status(404).json({ error: "Usuário não encontrado" });
    }


    const updatedUser = await prisma.user.update({
      where: { id: Number(id) },
      data: { nome, senha },
    });

    return res.json(updatedUser);
  }

  async Register(req: Request, res: Response) { 
    try {
      const { nome, email, senha } = req.body;

      const emailRegex = /^[a-zA-Z0-9._%+-]+@sou\.ufmt\.br$/;
      if(!emailRegex.test(email)) {
        return res.status(400).json({ error: "Email inválido. Use um email institucional (@sou.ufmt.br)." });
      }
      const userExists = await prisma.user.findUnique({
        where: { email },
      });
      if (userExists) {
        return res.status(400).json({ error: "Email já cadastrado." });
      }

      const hashedPassword = await bcrypt.hash(senha, 8);
      const user = await prisma.user.create({
        data: { nome, email, senha: hashedPassword },
      });
      return res.status(201).json({ id: user.id , nome: user.nome, email: user.email });
    } catch (error) {
      console.error("Error creating user:", error);
      return res.status(500).json({ error: "Internal Server Error" });
    }
  }

// Lembrar de adicionar aqui para quando for apagar uma conta mudar todos os reports dessa pessoa para um usuario de salvamento
  async delete(req: Request, res: Response) {
    const { id } = req.params;
    await prisma.user.delete({
      where: { id: Number(id) },
    });
    return res.status(204).send();
  }
}