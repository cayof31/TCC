import type { Response, Request } from "express";
import { prisma } from "../../Lib/prisma";


export class UserController {

  async index(req: Request, res: Response) {
    const users = await prisma.user.findMany();
    return res.json(users);
  }

  async show(req: Request, res: Response) {
    const { id } = req.params;
    const user = await prisma.user.findUnique({
      where: { id: Number(id) },
    });
    return res.json(user);
  }

  async store(req: Request, res: Response) {
    try {
      const { nome, email, senha } = req.body;
      const user = await prisma.user.create({
        data: { nome, email, senha },
      });
      return res.status(201).json(user);
    } catch (error) {
      console.error("Error creating user:", error);
      return res.status(500).json({ error: "Internal Server Error" });
    }
  }

  async update(req: Request, res: Response) {
    const { id } = req.params;
    const { nome, email, senha } = req.body;
    const user = await prisma.user.update({
      where: { id: Number(id) },
      data: { nome, email, senha },
    });
    return res.json(user);
  }

  async delete(req: Request, res: Response) {
    const { id } = req.params;
    await prisma.user.delete({
      where: { id: Number(id) },
    });
    return res.status(204).send();
  }
}