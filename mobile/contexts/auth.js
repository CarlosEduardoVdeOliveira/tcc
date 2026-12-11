import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";
import * as SecureStore from "expo-secure-store";
import { createContext, useCallback, useEffect, useState } from "react";
import { getApiUrl } from "../utils/config.js";
import {
  canFallbackToOffline,
  hashOfflinePassword,
  shouldRestoreSignedInSession,
  verifyOfflineCredentials,
} from "../utils/offlineAuth.js";

export const AuthContext = createContext({});

const API_BASE = getApiUrl();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadStorageData = async () => {
      try {
        const token = await AsyncStorage.getItem("user_token");
        const userData = await AsyncStorage.getItem("user");
        const explicitlySignedOut = await AsyncStorage.getItem("auth_logged_out");

        if (shouldRestoreSignedInSession(token, userData, explicitlySignedOut)) {
          setUser(JSON.parse(userData));
        }
      } catch (error) {
        console.log("[Auth] Erro ao carregar dados do AsyncStorage:", error);
      } finally {
        setLoading(false);
      }
    };

    loadStorageData();
  }, []);

  const signin = useCallback(async (email, password) => {
    const cleanEmail = email.trim().toLowerCase();
    const cleanPassword = password.trim();

    let apiError;
    let response;
    try {
      response = await axios.post(
        `${API_BASE}/login`,
        { email: cleanEmail, password: cleanPassword },
        {
          headers: { "Content-Type": "application/json" },
          timeout: 10000,
        }
      );

    } catch (error) {
      apiError = error;
      console.log("[Auth] API offline, tentando login offline:", error.message);
    }

    if (response) {
      const { user, token } = response.data;
      const userToStore = { ...user, offlineEmail: cleanEmail, offlinePendingRegistration: false };

      // An authenticated online session must not be discarded if offline
      // credential preparation fails (for example, when the native Crypto
      // module is missing from an old development build).
      await AsyncStorage.setItem("user_token", token);
      await AsyncStorage.setItem("user", JSON.stringify(userToStore));
      await AsyncStorage.setItem("offline_user", JSON.stringify(userToStore));
      await AsyncStorage.removeItem("auth_logged_out");

      let offlineReady = true;
      try {
        const passwordVerifier = await hashOfflinePassword(cleanPassword);
        await SecureStore.setItemAsync("offline_password_verifier", passwordVerifier);
      } catch (error) {
        offlineReady = false;
        console.warn("[Auth] Login online válido, mas não foi possível preparar acesso offline:", error.message);
      }

      setUser(userToStore);
      console.log("[Auth] Login online bem-sucedido.");
      return { success: true, offlineReady };
    }

    try {
      const storedUserStr = await AsyncStorage.getItem("user") || await AsyncStorage.getItem("offline_user");
      const passwordVerifier = await SecureStore.getItemAsync("offline_password_verifier");
      const storedUser = storedUserStr ? JSON.parse(storedUserStr) : null;
      if (!canFallbackToOffline(apiError, storedUser)) {
        if (apiError?.response?.status === 401) {
          return { error: true, message: "Email ou senha incorretos." };
        }
        return {
          error: true,
          message: apiError?.response?.data?.message || "Não foi possível entrar. Verifique os dados e tente novamente.",
        };
      }

      if (storedUser && await verifyOfflineCredentials({
        user: storedUser,
        passwordVerifier,
        email: cleanEmail,
        password: cleanPassword,
      })) {
        setUser(storedUser);
        await AsyncStorage.removeItem("auth_logged_out");
        console.log("[Auth] Login em modo offline bem-sucedido.");
        return {
          success: true,
          message: "Você está em modo offline. Dados podem estar desatualizados.",
          offline: true,
        };
      } else {
        return {
          error: true,
          message: apiError?.response?.status === 401
            ? "Email ou senha incorretos."
            : "Sem conexão. Faça login online ao menos uma vez para usar offline.",
        };
      }
    } catch (offlineError) {
      console.log("[Auth] Erro no login offline:", offlineError);
      return { error: true, message: "Erro no login offline. Tente novamente." };
    }
  }, []);

  const signout = useCallback(async () => {
    setUser(null);
    // Keep the last authenticated profile, token, and password verifier so
    // the user can sign in again without a network connection.
    await AsyncStorage.setItem("auth_logged_out", "true");
    console.log("[Auth] Usuário desconectado.");
  }, []);

  return (
    <AuthContext.Provider value={{ user, signed: !!user, signin, signout, loading }}>
      {children}
    </AuthContext.Provider>
  );
};
