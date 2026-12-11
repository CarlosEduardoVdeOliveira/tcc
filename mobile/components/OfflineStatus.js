import React, { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useNetworkStatus } from "../hooks/useNetworkStatus";
import syncService from "../utils/syncService.js";

// BUG FIX: usava isOfflineMode() estático — agora usa hook reativo
function OfflineStatus() {
  const isConnected = useNetworkStatus();
  const offline = !isConnected;
  const [pendingCount, setPendingCount] = useState(0);

  useEffect(() => {
    // Atualizar contagem de operações pendentes
    const count = syncService.getPendingCount();
    setPendingCount(count);

    // Sincronizar ao voltar online
    if (isConnected && count > 0) {
      syncService.syncPendingOperations().then(({ synced }) => {
        if (synced > 0) setPendingCount(syncService.getPendingCount());
      });
    }
  }, [isConnected]);

  if (!offline && pendingCount === 0) return null;

  return (
    <View style={[styles.container, offline ? styles.offlineContainer : styles.syncingContainer]}>
      <Text style={[styles.text, offline ? styles.offlineText : styles.syncingText]}>
        {offline
          ? `📵 Modo Offline${pendingCount > 0 ? ` • ${pendingCount} pendentes` : ""}`
          : `🔄 Sincronizando ${pendingCount} item${pendingCount !== 1 ? "s" : ""}...`}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    top: 50,
    left: 16,
    right: 16,
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1000,
    elevation: 5,
  },
  offlineContainer: {
    backgroundColor: "#fef2f2",
    borderWidth: 1,
    borderColor: "#fecaca",
  },
  syncingContainer: {
    backgroundColor: "#fefce8",
    borderWidth: 1,
    borderColor: "#fde047",
  },
  text: {
    fontSize: 13,
    fontWeight: "600",
  },
  offlineText: { color: "#dc2626" },
  syncingText: { color: "#92400e" },
});

export default OfflineStatus;
