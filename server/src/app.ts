import cookieParser from "cookie-parser";
import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import helmet from "helmet";
import morgan from "morgan";
import authRoutes from "./routes/auth.js";
import appRoutes from "./routes/applications.js";
import dashboardRoutes from "./routes/dashboard.js";
import { requireAuth } from "./middleware/auth.js";

dotenv.config();

function getAllowedOrigins() {
  const configuredOrigins = process.env.CLIENT_ORIGIN
    ?.split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

  if (configuredOrigins && configuredOrigins.length > 0) {
    return configuredOrigins;
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error("CLIENT_ORIGIN must be configured in production");
  }

  return ["http://localhost:5173"];
}

export function createApp() {
  const app = express();
  const allowedOrigins = getAllowedOrigins();

  const isAllowedDevOrigin = (origin: string) => {
    if (process.env.NODE_ENV === "production") {
      return false;
    }

    return /^https?:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin);
  };

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.includes(origin) || isAllowedDevOrigin(origin)) {
          return callback(null, true);
        }
        return callback(new Error("CORS origin not allowed"));
      },
      credentials: true
    })
  );
  app.use(helmet());
  app.use(morgan(process.env.NODE_ENV === "production" ? "combined" : "dev"));
  app.use(cookieParser());
  app.use(express.json());

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.use("/api/auth", authRoutes);
  app.use("/api/applications", requireAuth, appRoutes);
  app.use("/api/dashboard", requireAuth, dashboardRoutes);

  return app;
}
