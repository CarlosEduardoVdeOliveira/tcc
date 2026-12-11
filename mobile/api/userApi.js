// BUG FIX: criava instância redundante do axios com interceptors próprios
// Agora usa o Api singleton que já tem interceptors configurados
import { Api } from "./api.js";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createUserApi } from "../utils/userApiCore.js";

const profileApi = createUserApi({
  api: Api,
  getCurrentUser: async () => {
    const storedUser = await AsyncStorage.getItem("user");
    return storedUser ? JSON.parse(storedUser) : null;
  },
});

export const createUser = (data) => Api.post("/producer", data);
export const getProducer = (id) => Api.get(`/producer/${id}`);
export const updateProducer = (id, data) => Api.put(`/producer/${id}`, data);
export const deleteProducer = (id) => Api.delete(`/producer/${id}`);
export const getUser = profileApi.getUser;
export const updateUser = profileApi.updateUser;
