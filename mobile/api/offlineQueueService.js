import AsyncStorage from "@react-native-async-storage/async-storage";
import { Api } from "./api.js";

// BUG FIX: import "./api" sem extensão — corrigido para "./api.js"
const QUEUE_KEY = "offline_activity_queue";

export const saveToOfflineQueue = async (request) => {
  try {
    const queueJson = await AsyncStorage.getItem(QUEUE_KEY);
    const queue = queueJson ? JSON.parse(queueJson) : [];
    queue.push({ ...request, timestamp: new Date().toISOString() });
    await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
    console.log("Requisição salva offline:", request.url);
  } catch (error) {
    console.error("Erro ao salvar requisição offline:", error);
  }
};

export const syncOfflineQueue = async () => {
  try {
    const queueJson = await AsyncStorage.getItem(QUEUE_KEY);
    const queue = queueJson ? JSON.parse(queueJson) : [];

    if (queue.length === 0) return;

    console.log(`Sincronizando ${queue.length} requisições offline...`);
    const remaining = [];

    for (const req of queue) {
      try {
        await Api(req);
        console.log("Requisição sincronizada:", req.url);
      } catch (err) {
        console.error("Falha ao sincronizar:", req.url, err.message);
        remaining.push(req);
      }
    }

    await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(remaining));
  } catch (error) {
    console.error("Erro ao sincronizar fila offline:", error);
  }
};
