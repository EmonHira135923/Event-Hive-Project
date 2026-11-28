import { Router } from "express";
import { authController } from "./auth.controller";
import { authMiddleware } from "../../middleware/auth.middleware";

const router = Router();

router.get("/me",authMiddleware.verifyToken,authController.getAllUser);
router.post("/signup", authMiddleware.signUpError, authController.userRegister);
router.post("/login",authMiddleware.loginError,authController.userLogin);

export const authRoutes = router;
