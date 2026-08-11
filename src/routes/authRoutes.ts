import { Router } from "express";
import { signup, login } from "../controllers/authController.js";

export const authRoutes = Router();

authRoutes.post("/riders/signup", signup);
authRoutes.post("/riders/login", login);
