import cors from "cors";
import express from "express";
import { ensureDatabaseConnection, optionalDatabaseConnection } from "./middlewares/database.js";
import { errorHandler } from "./middlewares/errorHandler.js";
import authenticate from "./middlewares/auth.js";
import activityRoutes from "./routers/activityRoutes.js";
import beehiveRoutes from "./routers/beehiveRoutes.js";
import diseaseRoutes from "./routers/diseaseRoutes.js";
import foodRoutes from "./routers/foodRoutes.js";
import loginRoutes from "./routers/loginRoutes.js";
import producerRoutes from "./routers/producerRoutes.js";
import productionHoneyRoutes from "./routers/productionHoneyRoutes.js";
import temperatureHumidityRoutes from "./routers/temperatureHumidityRoutes.js";

const app = express();

// BUG FIX: CORS configurado para aceitar qualquer origem (dispositivos físicos)
app.use(cors({
  origin: "*",
  methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
}));

app.use(express.json());

// Health check — não requer DB
app.get("/api/v1/health", (_req, res) => {
  res.status(200).json({
    status: "OK",
    message: "Backend funcionando corretamente",
    timestamp: new Date().toISOString(),
  });
});

app.use("/api/v1/login", optionalDatabaseConnection, loginRoutes);
app.use("/api/v1/producer", optionalDatabaseConnection, producerRoutes);
app.use("/api/v1/beehive", ensureDatabaseConnection, authenticate, beehiveRoutes);
app.use("/api/v1/activity", ensureDatabaseConnection, authenticate, activityRoutes);
app.use("/api/v1/disease", ensureDatabaseConnection, authenticate, diseaseRoutes);
app.use("/api/v1/food", ensureDatabaseConnection, authenticate, foodRoutes);
app.use("/api/v1/production_honey", ensureDatabaseConnection, authenticate, productionHoneyRoutes);
app.use("/api/v1/temperature_humidity", ensureDatabaseConnection, authenticate, temperatureHumidityRoutes);

// 404
app.use((_req, res) => {
  res.status(404).json({ error: "Rota não encontrada" });
});

// BUG FIX: Adicionar errorHandler centralizado (estava faltando)
app.use(errorHandler);

export default app;
