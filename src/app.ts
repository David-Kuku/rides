import express from "express";
import { pool } from "./config/db.js";
import { authRoutes } from "./routes/authRoutes.js";
import { errorHandler } from "./middleware/errorHandler.js";

export const createApp = () => {
  const app = express();

  app.use(express.json());

  app.use("/auth", authRoutes);

  app.get("/health", async (_req, res) => {
    await pool.query("SELECT 1");
    res.json({ status: "ok" });
  });

  app.use(errorHandler);

  return app;
};
