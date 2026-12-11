/* eslint-disable no-console */
import app from "./app.js";
import database from "./config/database.js";
import { initializeOfflineStorage } from "./config/offline.js";

const PORT = process.env.PORT || 3000;

async function startServer() {
  // Inicializar armazenamento offline
  initializeOfflineStorage();

  // BUG FIX: conectar ao banco ANTES de iniciar o servidor
  try {
    await database.connect();
    console.log("Banco de dados conectado com sucesso");
  } catch (error) {
    console.error("Erro ao conectar ao banco de dados:", error.message);
    console.warn("Servidor iniciará sem conexão com banco de dados");
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Servidor rodando na porta ${PORT}`);
    console.log(`Health check: http://localhost:${PORT}/api/v1/health`);
  });
}

startServer();
