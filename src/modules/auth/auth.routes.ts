import { Router } from "express";
import { authController } from "./auth.controller";
import { authMiddleware } from "../../middleware/auth.middleware";

const router = Router();

router.post("/signup", authMiddleware.signUpError, authController.userRegister);

export const authRoutes = router;
