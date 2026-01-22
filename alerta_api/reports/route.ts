import { Router } from "express";
import { ReportController } from "../src/presentation/ReportController";
import { UserController } from "../src/presentation/AuthController";
import { upload } from "../src/config/multer"; 
import { authMiddleware } from "../src/middlewares/auth";

const router = Router();
const reportController = new ReportController();
const userController = new UserController();

// router.get("/", (req, res) => {
//   return res.json({ status: "API UFMT Maps Online!" });
// });

// Rotas de Usuários
router.post("/users/login", userController.login); // Mostra um usuário específico
router.post("/users", userController.Register); // Cria novo usuário
router.delete("/users/:id", userController.delete); // Deleta usuário

// Rotas de Avisos
router.get("/reports", reportController.index); // Lista tudo
router.post("/reports",authMiddleware, upload.single("foto"), reportController.store); // Cria novo
router.put("/reports/:id", reportController.update); // Atualiza aviso
router.delete("/reports/:id", reportController.delete); // Deleta aviso

export { router };