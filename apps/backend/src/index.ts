import "dotenv/config";
import express from "express";
import cors from "cors";
import { proxyRouter } from "./routes/proxy.js";

const app = express();
const PORT = Number(process.env.PORT) || 3002;
const CORS_ORIGIN = process.env.CORS_ORIGIN || "http://localhost:5173";

app.use(
  cors({
    origin: CORS_ORIGIN.split(",").map((o) => o.trim()),
    methods: ["GET", "POST", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

app.use(express.json({ limit: "10mb" }));

app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    service: "@fetch-data/backend",
    timestamp: new Date().toISOString(),
  });
});

app.use("/api/proxy", proxyRouter);

if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`Backend proxy server running at http://localhost:${PORT}`);
  });
}

export default app;

