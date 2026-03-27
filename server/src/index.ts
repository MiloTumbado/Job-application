import dotenv from "dotenv";
import { createApp } from "./app.js";

dotenv.config();

const app = createApp();
const port = Number(process.env.PORT ?? 4000);

app.listen(port, () => {
  // Keep this log simple for local DX.
  console.log(`API listening on http://localhost:${port}`);
});
