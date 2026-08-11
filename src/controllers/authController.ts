import type { Request, Response } from "express";
import { signupSchema } from "../dtos/signup.dto.js";
import { loginSchema } from "../dtos/login.dto.js";
import {
  signupRider,
  loginRider,
  signupDriver,
  loginDriver,
} from "../services/authService.js";

export async function signup(req: Request, res: Response) {
  const input = signupSchema.parse(req.body);
  const { rider, token } = await signupRider(input);
  res.status(201).json({ rider, token });
}

export async function login(req: Request, res: Response) {
  const input = loginSchema.parse(req.body);
  const { rider, token } = await loginRider(input);
  res.status(200).json({ rider, token });
}

export async function driverSignup(req: Request, res: Response) {
  const input = signupSchema.parse(req.body);
  const { driver, token } = await signupDriver(input);
  res.status(201).json({ driver, token });
}

export async function driverLogin(req: Request, res: Response) {
  const input = loginSchema.parse(req.body);
  const { driver, token } = await loginDriver(input);
  res.status(200).json({ driver, token });
}
