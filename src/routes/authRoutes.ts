import { Router } from "express";
import {
  signup,
  login,
  driverSignup,
  driverLogin,
} from "../controllers/authController.js";

export const authRoutes = Router();

authRoutes.post("/riders/signup", signup);
authRoutes.post("/riders/login", login);
authRoutes.post("/drivers/signup", driverSignup);
authRoutes.post("/drivers/login", driverLogin);
