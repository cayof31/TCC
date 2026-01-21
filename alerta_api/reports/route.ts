import { Router } from "express";
import { ReportController } from "../src/presentation/ReportController";
import { UserController } from "../src/presentation/UserController";
import { upload } from "../src/config/multer"; 

const router = Router();
const reportController = new ReportController();
const userController = new UserController();

// router.get("/", (req, res) => {
//   return res.json({ status: "API UFMT Maps Online!" });
// });

// Rotas de Usuários
router.get("/users/:id", userController.show); // Mostra um usuário específico
router.get("/users", userController.index); // Lista todos os usuários
router.post("/users", userController.store); // Cria novo usuário
router.put("/users/:id", userController.update); // Atualiza usuário
router.delete("/users/:id", userController.delete); // Deleta usuário

// Rotas de Avisos
router.get("/reports", reportController.index); // Lista tudo
router.post("/reports", upload.single("foto"), reportController.store); // Cria novo
router.put("/reports/:id", reportController.update); // Atualiza aviso
router.delete("/reports/:id", reportController.delete); // Deleta aviso

export { router };