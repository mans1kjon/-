import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import db from "./src/services/db.js";
import dotenv from 'dotenv';
import cookieParser from 'cookie-parser';

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());
  app.use(cookieParser());

  // --- API Routes ---

  // History Routes
  app.post('/api/history', (req, res) => {
    const { brand, model, year, engineType, volume, symptoms, obdCode, system, causes } = req.body;
    try {
      const stmt = db.prepare(`
        INSERT INTO history (brand, model, year, engine_type, volume, symptoms, obd_code, system, causes_json)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      stmt.run(brand, model, year, engineType, volume, symptoms, obdCode, system, JSON.stringify(causes));
      res.json({ success: true });
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Failed to save history" });
    }
  });

  app.get('/api/history', (req, res) => {
    try {
      const history = db.prepare('SELECT * FROM history ORDER BY timestamp DESC LIMIT 50').all();
      res.json({ history: history.map((h: any) => ({ ...h, causes: JSON.parse(h.causes_json) })) });
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Failed to fetch history" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve("dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.resolve("dist/index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
