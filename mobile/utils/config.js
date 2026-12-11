import { Platform } from "react-native";
import NetInfo from "@react-native-community/netinfo";

// BUG FIX: IP hardcoded no api.js e constants/config.js — centralizado aqui
export const API_CONFIG = {
  ANDROID_EMULATOR: "http://10.0.2.2:3333/api/v1",
  IOS_SIMULATOR: "http://localhost:3333/api/v1",
  // Para dispositivo físico: altere o IP abaixo para o IP da sua máquina
  PHYSICAL_DEVICE: "http://192.168.15.22:3333/api/v1",
  WEB: "http://localhost:3333/api/v1",
};

export const getApiUrl = () => {
  const platform = Platform.OS;
  if (platform === "android") return API_CONFIG.ANDROID_EMULATOR;
  if (platform === "ios") return API_CONFIG.IOS_SIMULATOR;
  return API_CONFIG.WEB;
};

// BUG FIX: isOfflineMode era importada de config mas não existia — agora verifica conectividade real
let _isOffline = false;

// Atualizar estado de conectividade automaticamente
if (typeof NetInfo !== "undefined") {
  NetInfo.addEventListener((state) => {
    _isOffline = !(state.isConnected && state.isInternetReachable !== false);
  });
}

export const isOfflineMode = () => _isOffline;

export const setOfflineMode = (value) => {
  _isOffline = value;
};
