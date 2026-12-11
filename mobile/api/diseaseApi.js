import { Api } from "./api.js";
export const getDisease = (beehiveId) => Api.get(`/disease/beehive/${beehiveId}`);
export const createDisease = (data) => Api.post("/disease", data);
export const updateDisease = (data, id) => Api.put(`/disease/${id}`, data);
export const deleteDisease = (id) => Api.delete(`/disease/${id}`);
export const syncDiseases = (diseases) => Api.post("/disease/sync", diseases);
