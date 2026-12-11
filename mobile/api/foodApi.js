import { Api } from "./api.js";
export const getFood = (beehiveId) => Api.get(`/food/beehive/${beehiveId}`);
export const createFood = (data) => Api.post("/food", data);
export const updateFood = (data, id) => Api.put(`/food/${id}`, data);
export const deleteFood = (id) => Api.delete(`/food/${id}`);
export const syncFoods = (foods) => Api.post("/food/sync", foods);
