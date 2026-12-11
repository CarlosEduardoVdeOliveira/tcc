import { Api } from "./api.js";
export const getTemperatureHumidity = (beehiveId) => Api.get(`/temperature_humidity/beehive/${beehiveId}`);
export const createTemperatureHumidity = (data) => Api.post("/temperature_humidity", data);
export const updateTemperatureHumidity = (data, id) => Api.put(`/temperature_humidity/${id}`, data);
export const deleteTemperatureHumidity = (id) => Api.delete(`/temperature_humidity/${id}`);
export const syncTemperatureHumidity = (records) => Api.post("/temperature_humidity/sync", records);
