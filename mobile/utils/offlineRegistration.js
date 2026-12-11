import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import syncService from "./syncService.js";
import {
  buildOfflineRegistration,
  hashOfflinePassword,
  pendingRegistrationPasswordKey,
} from "./offlineAuth.js";

const verifierKey = "offline_password_verifier";
const makeId = () => `local_user_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;

export async function queueOfflineRegistration(formData) {
  const localId = makeId();
  const operationId = `op_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  const { password, user: cachedUser, operationData } = buildOfflineRegistration(formData, localId);
  const verifier = await hashOfflinePassword(password);
  const secretKey = pendingRegistrationPasswordKey(operationId);
  const previousUser = await AsyncStorage.getItem("user");
  const previousToken = await AsyncStorage.getItem("user_token");
  const previousVerifier = await SecureStore.getItemAsync(verifierKey);

  await SecureStore.setItemAsync(secretKey, password);
  try {
    await SecureStore.setItemAsync(verifierKey, verifier);
    await AsyncStorage.setItem("user", JSON.stringify(cachedUser));
    await AsyncStorage.removeItem("user_token");
    await syncService.addPendingOperation(
      "CREATE_USER",
      operationData,
      localId,
      operationId
    );
  } catch (error) {
    await SecureStore.deleteItemAsync(secretKey);
    if (previousVerifier) await SecureStore.setItemAsync(verifierKey, previousVerifier);
    else await SecureStore.deleteItemAsync(verifierKey);
    if (previousUser) await AsyncStorage.setItem("user", previousUser);
    else await AsyncStorage.removeItem("user");
    if (previousToken) await AsyncStorage.setItem("user_token", previousToken);
    else await AsyncStorage.removeItem("user_token");
    throw error;
  }

  return cachedUser;
}

