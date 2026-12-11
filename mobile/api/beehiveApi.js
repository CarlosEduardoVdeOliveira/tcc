// BUG FIX: Token era adicionado manualmente em cada função
// O interceptor em api.js já adiciona automaticamente — removida duplicação
import { Api } from "./api.js";

export const getBeehive = (id) => Api.get(`/beehive/${id}`);

export const getBeehives = () => Api.get("/beehive");

export const createBeehive = (data) => Api.post("/beehive", data);

export const updateBeehive = (id, data) => Api.put(`/beehive/${id}`, data);

export const deleteBeehive = (id) => Api.delete(`/beehive/${id}`);

export const syncBeehives = (beehives) => Api.post("/beehive/sync", beehives);
