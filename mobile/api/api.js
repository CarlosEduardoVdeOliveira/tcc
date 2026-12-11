import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";
import { getApiUrl } from "../utils/config.js";

const baseURL = getApiUrl();

export const Api = axios.create({
  baseURL,
  timeout: 10000,
});

// BUG FIX: Interceptor de request — adiciona token automaticamente (antes cada arquivo repetia essa lógica)
Api.interceptors.request.use(
  async (config) => {
    const token = await AsyncStorage.getItem("user_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// BUG FIX: Interceptor de response — trata erros de autenticação globalmente
Api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      // Token expirado — limpar dados de auth
      await AsyncStorage.multiRemove(["user_token", "user"]);
    }
    return Promise.reject(error);
  }
);
