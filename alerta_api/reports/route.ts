import { Router } from "express";
import { ReportController } from "../src/presentation/ReportController";
import { UserController } from "../src/presentation/AuthController";
import { NotificationController } from "../src/presentation/NotificationController";
import { upload } from "../src/config/multer";
import { authMiddleware, adminMiddleware } from "../src/middlewares/auth";

const router = Router();
const reportController = new ReportController();
const userController = new UserController();
const notificationController = new NotificationController();

// Rotas de Usuários
router.post("/users/login", userController.login);
router.post("/users/refresh", userController.refresh);                                      // RNF10: renova token de acesso
router.post("/users/logout", authMiddleware, userController.logout);                        // RF12: registra logout
router.post("/users", userController.register);                                             // RF: cadastro público

// Rotas protegidas de usuário
router.get("/users", authMiddleware, adminMiddleware, userController.index);                // somente admin lista usuários
router.put("/users/:id", authMiddleware, userController.update);                            // RN05: próprio usuário
router.delete("/users/:id", authMiddleware, adminMiddleware, userController.delete);        // RN02: somente admin

// Rota de criação de admin (protegida — somente admin cria outro admin)
router.post("/users/admin/create", authMiddleware, adminMiddleware, userController.register); // RN02

// Rotas de Alertas
router.get("/reports", reportController.index);                                              // RF02: visível a todos
router.get("/reports/me/likes", authMiddleware, reportController.myLikes);                   // RN04: reforços do usuário
router.post("/reports", authMiddleware, upload.single("foto"), reportController.store);      // RF01: requer login
router.put("/reports/:id", authMiddleware, reportController.update);                         // RN05: próprio usuário
router.delete("/reports/:id", authMiddleware, reportController.delete);                      // RN01: admin ou dono

// RN04: Reforço (like) em alerta — requer login
router.post("/reports/:id/like", authMiddleware, reportController.toggleLike);

// RF09: Admin altera status do alerta
router.patch("/reports/:id/status", authMiddleware, adminMiddleware, reportController.updateStatus);

// RF10: Notificações in-app do usuário autenticado
router.get("/notifications", authMiddleware, notificationController.index);
router.patch("/notifications/read-all", authMiddleware, notificationController.markAllRead);
router.patch("/notifications/:id/read", authMiddleware, notificationController.markRead);

export { router };
