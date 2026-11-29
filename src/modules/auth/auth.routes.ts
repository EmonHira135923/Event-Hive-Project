import { Router } from "express";
import { authController } from "./auth.controller";
import { authMiddleware } from "../../middleware/auth.middleware";

const router = Router();

router.post("/signup", authController.userRegister);
router.post("/login", authController.userLogin);

export const authRoutes = router;
