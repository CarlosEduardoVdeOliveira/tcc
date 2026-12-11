import { Api } from "./api.js";
export const getProductionHoney = (beehiveId) => Api.get(`/production_honey/beehive/${beehiveId}`);
export const createProductionHoney = (data) => Api.post("/production_honey", data);
export const updateProductionHoney = (data, id) => Api.put(`/production_honey/${id}`, data);
export const deleteProductionHoney = (id) => Api.delete(`/production_honey/${id}`);
export const syncProductionsHoney = (productions) => Api.post("/production_honey/sync", productions);
