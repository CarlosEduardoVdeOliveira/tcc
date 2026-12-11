import NetInfo from "@react-native-community/netinfo";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import axios from "axios";
import { AppState } from "react-native";
import { Api } from "../api/api.js";
import database from "../database/index.js";
import { markSynced, pending, remoteIdFor, replacePending } from "../database/offlineRepository.js";
import { getApiUrl } from "./config.js";
import { pendingRegistrationPasswordKey } from "./offlineAuth.js";
import { isTransientNetworkError } from "./syncErrors.js";

const MAX_RETRIES = 3;
const RETRY_DELAY_MS = 30000;
const TABLE_BY_OPERATION = {
  BEEHIVE: 'beehives', ACTIVITY: 'activities', FOOD: 'foods', DISEASE: 'diseases',
  PRODUCTION_HONEY: 'production_honey', TEMPERATURE_HUMIDITY: 'temperature_humidity',
};

// Mapa de operações para endpoints da API
const OPERATION_MAP = {
  CREATE_USER:       { method: "post", url: "/producer" },
  CREATE_BEEHIVE:    { method: "post", url: "/beehive" },
  UPDATE_BEEHIVE:    { method: "put",  url: (id) => `/beehive/${id}` },
  DELETE_BEEHIVE:    { method: "delete", url: (id) => `/beehive/${id}` },
  CREATE_ACTIVITY:   { method: "post", url: "/activity" },
  UPDATE_ACTIVITY:   { method: "put",  url: (id) => `/activity/${id}` },
  DELETE_ACTIVITY:   { method: "delete", url: (id) => `/activity/${id}` },
  CREATE_FOOD:       { method: "post", url: "/food" },
  UPDATE_FOOD:       { method: "put",  url: (id) => `/food/${id}` },
  DELETE_FOOD:       { method: "delete", url: (id) => `/food/${id}` },
  CREATE_DISEASE:    { method: "post", url: "/disease" },
  UPDATE_DISEASE:    { method: "put",  url: (id) => `/disease/${id}` },
  DELETE_DISEASE:    { method: "delete", url: (id) => `/disease/${id}` },
  CREATE_PRODUCTION_HONEY:  { method: "post", url: "/production_honey" },
  UPDATE_PRODUCTION_HONEY:  { method: "put",  url: (id) => `/production_honey/${id}` },
  DELETE_PRODUCTION_HONEY:  { method: "delete", url: (id) => `/production_honey/${id}` },
  CREATE_TEMPERATURE_HUMIDITY: { method: "post", url: "/temperature_humidity" },
  UPDATE_TEMPERATURE_HUMIDITY: { method: "put",  url: (id) => `/temperature_humidity/${id}` },
  DELETE_TEMPERATURE_HUMIDITY: { method: "delete", url: (id) => `/temperature_humidity/${id}` },
};

class SyncService {
  constructor() {
    this.pendingOperations = [];
    this.isOnline = true;
    this.syncInProgress = false;
    this.retryTimer = null;
    this.listeners = [];
    this.ready = this.init();
  }

  async init() {
    await this.loadPendingOperations();

    // Sincronizar a fila mesmo quando o app inicia já conectado. NetInfo não
    // garante uma transição offline -> online nesse caso.
    const state = await NetInfo.fetch();
    this.isOnline = state.isConnected && state.isInternetReachable !== false;

    // Monitorar conectividade
    NetInfo.addEventListener((state) => {
      const wasOffline = !this.isOnline;
      this.isOnline = state.isConnected && state.isInternetReachable !== false;

      if (wasOffline && this.isOnline) {
        console.log("[SyncService] Conexão restaurada — iniciando sincronização");
        this.syncPendingOperations();
      }
      
      this.listeners.forEach((cb) => cb(this.isOnline));
    });

    // Tentar novamente ao voltar ao app; o servidor pode ter ficado disponível
    // enquanto o aparelho continuou conectado à internet.
    AppState.addEventListener("change", (appState) => {
      if (appState === "active" && this.isOnline) {
        this.syncPendingOperations();
      }
    });

    if (this.isOnline && this.pendingOperations.length > 0) {
      this.syncPendingOperations();
    }
  }

  // Adicionar listener de conectividade
  onConnectivityChange(callback) {
    this.listeners.push(callback);
    return () => {
      this.listeners = this.listeners.filter((cb) => cb !== callback);
    };
  }

  async addPendingOperation(type, data, localId = null, operationId = null) {
    await this.ready;
    const pendingOp = {
      id: operationId || `op_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      type,
      data,
      localId, // ID local (ex: "local_xxx") que precisa ser mapeado para o ID real após sync
      timestamp: new Date().toISOString(),
      retries: 0,
    };

    this.pendingOperations.push(pendingOp);
    try {
      await this.savePendingOperations();
    } catch (error) {
      this.pendingOperations = this.pendingOperations.filter((operation) => operation.id !== pendingOp.id);
      throw error;
    }
    console.log(`[SyncService] Operação enfileirada: ${type}`);
    if (this.isOnline) this.syncPendingOperations();
    return pendingOp.id;
  }

  async savePendingOperations() {
    try {
      await replacePending(database, this.pendingOperations);
    } catch (error) {
      console.error("[SyncService] Erro ao salvar operações pendentes:", error);
      throw error;
    }
  }

  async loadPendingOperations() {
    try {
      this.pendingOperations = await pending(database);
      console.log(`[SyncService] ${this.pendingOperations.length} operações pendentes carregadas`);
    } catch (error) {
      console.error("[SyncService] Erro ao carregar operações pendentes:", error);
      this.pendingOperations = [];
    }
  }

  async syncPendingOperations() {
    if (this.syncInProgress || !this.isOnline || this.pendingOperations.length === 0) {
      return { synced: 0, failed: 0 };
    }

    clearTimeout(this.retryTimer);
    this.retryTimer = null;

    this.syncInProgress = true;
    console.log(`[SyncService] Sincronizando ${this.pendingOperations.length} operações...`);

    let synced = 0;
    let failed = 0;
    // Mapa de ID local -> ID real (para operações dependentes)
    const idMapping = {};

    const operationsToSync = [...this.pendingOperations];

    for (const pendingOp of operationsToSync) {
      try {
        const opConfig = OPERATION_MAP[pendingOp.type];
        if (!opConfig) {
          console.warn(`[SyncService] Tipo desconhecido: ${pendingOp.type}`);
          this.pendingOperations = this.pendingOperations.filter((op) => op.id !== pendingOp.id);
          continue;
        }

        if (pendingOp.type === "CREATE_USER") {
          await this.syncUserRegistration(pendingOp);
          this.pendingOperations = this.pendingOperations.filter((op) => op.id !== pendingOp.id);
          await this.savePendingOperations();
          synced++;
          console.log("[SyncService] ✅ CREATE_USER sincronizado");
          continue;
        }

        let { data } = pendingOp;

        // BUG FIX: Substituir IDs locais por IDs reais (ex: beehiveId de colmeia criada offline)
        if (data && data.beehiveId) {
          const mappedBeehiveId = idMapping[data.beehiveId]
            || await remoteIdFor(database, TABLE_BY_OPERATION.BEEHIVE, data.beehiveId);
          if (mappedBeehiveId) data = { ...data, beehiveId: mappedBeehiveId };
        }

        // Remover campos de controle local antes de enviar
        if (data) {
          const { id, remoteId, isLocal, isSynced, createdAt, updatedAt, ...cleanData } = data;
          data = cleanData;
        }

        let response;
        const isCreate = pendingOp.type.startsWith("CREATE_");
        const isUpdate = pendingOp.type.startsWith("UPDATE_");
        const isDelete = pendingOp.type.startsWith("DELETE_");

        if (isCreate) {
          response = await Api.post(opConfig.url, {
            ...data,
            clientMutationId: data.clientMutationId || pendingOp.id,
          });
        } else if (isUpdate) {
          const resource = pendingOp.type.replace(/^UPDATE_/, '');
          const realId = idMapping[pendingOp.localId]
            || await remoteIdFor(database, TABLE_BY_OPERATION[resource], pendingOp.localId)
            || pendingOp.localId;
          if (!realId || String(realId).startsWith("local_")) {
            console.warn(`[SyncService] Pulando UPDATE sem ID real: ${pendingOp.id}`);
            continue;
          }
          response = await Api.put(opConfig.url(realId), data);
        } else if (isDelete) {
          const resource = pendingOp.type.replace(/^DELETE_/, '');
          const realId = idMapping[pendingOp.localId]
            || await remoteIdFor(database, TABLE_BY_OPERATION[resource], pendingOp.localId)
            || pendingOp.localId;
          if (!realId || String(realId).startsWith("local_")) {
            // Item nunca sincronizado — remover da fila
            this.pendingOperations = this.pendingOperations.filter((op) => op.id !== pendingOp.id);
            continue;
          }
          response = await Api.delete(opConfig.url(realId));
        }

        // Mapear ID local para ID real retornado pela API
        if (isCreate && response?.data?.id && pendingOp.localId) {
          idMapping[pendingOp.localId] = response.data.id;
          await this.updateLocalIdMapping(pendingOp.localId, response.data.id, pendingOp.type);
        }

        this.pendingOperations = this.pendingOperations.filter((op) => op.id !== pendingOp.id);
        await this.savePendingOperations();
        synced++;
        console.log(`[SyncService] ✅ ${pendingOp.type} sincronizado`);
      } catch (error) {
        if (isTransientNetworkError(error)) {
          // A disconnected backend is a normal offline condition. The local
          // record and its queued operation remain available for a later retry.
          console.log(
            `[SyncService] Backend indisponível; ${pendingOp.type} continua na fila.`
          );
          this.scheduleRetry();
        } else {
          console.error(`[SyncService] ❌ Erro ao sincronizar ${pendingOp.type}:`, error.message);
        }
        pendingOp.retries++;

        if (pendingOp.retries >= MAX_RETRIES) {
          failed++;
          console.log(`[SyncService] Operação mantida na fila após ${MAX_RETRIES} tentativas`);
          await this.savePendingOperations();
        }
      }
    }

    this.syncInProgress = false;
    if (this.pendingOperations.length === 0) {
      clearTimeout(this.retryTimer);
      this.retryTimer = null;
    }
    console.log(`[SyncService] Sincronização concluída: ${synced} OK, ${failed} falhas`);
    return { synced, failed };
  }

  scheduleRetry() {
    if (this.retryTimer) return;
    this.retryTimer = setTimeout(() => {
      this.retryTimer = null;
      if (this.isOnline) this.syncPendingOperations();
    }, RETRY_DELAY_MS);
  }

  async syncUserRegistration(operation) {
    const secretKey = pendingRegistrationPasswordKey(operation.id);
    const password = await SecureStore.getItemAsync(secretKey);
    if (!password) throw new Error("Senha segura da conta pendente não encontrada");

    const email = operation.data.email;
    try {
      await Api.post("/producer", { ...operation.data, password });
    } catch (error) {
      // A creation response may have been lost after the server committed it.
      // Try login on conflict so retrying the queue remains idempotent.
      if (error.response?.status !== 409) throw error;
    }

    const login = await axios.post(
      `${getApiUrl()}/login`,
      { email, password },
      { headers: { "Content-Type": "application/json" }, timeout: 10000 }
    );
    const user = {
      ...login.data.user,
      offlineEmail: email,
      offlinePendingRegistration: false,
    };

    await AsyncStorage.setItem("user_token", login.data.token);
    await AsyncStorage.setItem("user", JSON.stringify(user));
    await SecureStore.deleteItemAsync(secretKey);
  }

  // Atualizar ID local para ID real nos dados offline
  async updateLocalIdMapping(localId, realId, operationType) {
    try {
      const resource = operationType.replace(/^(CREATE|UPDATE|DELETE)_/, "");
      const table = TABLE_BY_OPERATION[resource];
      if (table) await markSynced(database, table, localId, realId);
    } catch (error) {
      console.error("[SyncService] Erro ao atualizar mapeamento de ID:", error);
    }
  }

  getPendingCount() {
    return this.pendingOperations.length;
  }

  isConnected() {
    return this.isOnline;
  }

  async forceSync() {
    return await this.syncPendingOperations();
  }
}

export default new SyncService();
