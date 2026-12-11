import { useEffect } from "react";
import { useNetworkStatus } from "./useNetworkStatus";
import syncService from "../utils/syncService.js";
import { setOfflineMode } from "../utils/config.js";

// BUG FIX: usava globalThis.__OFFLINE_MODE__ — agora usa config centralizado e dispara sync real
export function useSyncOfflineMode() {
  const isConnected = useNetworkStatus();

  useEffect(() => {
    // Atualizar flag de modo offline
    setOfflineMode(!isConnected);
    console.log(`[useSyncOfflineMode] ${!isConnected ? "OFFLINE" : "ONLINE"}`);

    // Quando voltar online, sincronizar dados pendentes
    if (isConnected) {
      syncService.syncPendingOperations();
    }
  }, [isConnected]);

  return { isConnected, isOffline: !isConnected };
}
