import dotenv from "dotenv";
import { createApp } from "./app.js";

dotenv.config();

function validateRuntimeEnv() {
  const dbUrl = process.env.DATABASE_URL;
  const jwtSecret = process.env.JWT_SECRET;

  if (!dbUrl) {
    throw new Error("DATABASE_URL is required");
  }

  if (!jwtSecret || jwtSecret === "replace-with-a-secure-secret") {
    throw new Error("JWT_SECRET must be configured with a secure value");
  }

  if (process.env.NODE_ENV === "production" && dbUrl.includes("localhost:5432")) {
    throw new Error("Invalid DATABASE_URL for production: points to localhost");
  }
}

validateRuntimeEnv();

const app = createApp();
const port = Number(process.env.PORT ?? 4000);

app.listen(port, () => {
  // Keep this log simple for local DX.
  console.log(`API listening on http://localhost:${port}`);
});
