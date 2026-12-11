import { offlineCreateTemperatureHumidity, offlineDeleteTemperatureHumidity, offlineGetTemperatureHumidity, offlineUpdateTemperatureHumidity } from "./offlineApi.js";
import { createTemperatureHumidity, deleteTemperatureHumidity, getTemperatureHumidity, updateTemperatureHumidity } from "./temperatureHumidity.js";
import syncService from "../utils/syncService.js";
import { cacheResponse, removeCached } from "./offlineCache.js";
import { createHybridRecord } from "./hybridCreate.js";

export const hybridGetTemperatureHumidity = async (beehiveId) => {
  try {
    if (!syncService.isConnected()) return await offlineGetTemperatureHumidity(beehiveId);
    return await cacheResponse('temperature_humidity', await getTemperatureHumidity(beehiveId), beehiveId);
  } catch (error) { if (error.response) throw error; return await offlineGetTemperatureHumidity(beehiveId); }
};

export const hybridCreateTemperatureHumidity = async (data) => {
  return createHybridRecord({ type: "CREATE_TEMPERATURE_HUMIDITY", table: "temperature_humidity", data, onlineCreate: createTemperatureHumidity, offlineCreate: offlineCreateTemperatureHumidity });
};

export const hybridUpdateTemperatureHumidity = async (data, id) => {
  try {
    if (!syncService.isConnected()) {
      const result = await offlineUpdateTemperatureHumidity(data, id);
      await syncService.addPendingOperation("UPDATE_TEMPERATURE_HUMIDITY", data, id);
      return result;
    }
    return await cacheResponse('temperature_humidity', await updateTemperatureHumidity(data, id), data.beehiveId);
  } catch (error) {
    if (error.response) throw error;
    const result = await offlineUpdateTemperatureHumidity(data, id);
    await syncService.addPendingOperation("UPDATE_TEMPERATURE_HUMIDITY", data, id);
    return result;
  }
};

export const hybridDeleteTemperatureHumidity = async (id) => {
  try {
    if (!syncService.isConnected()) {
      const result = await offlineDeleteTemperatureHumidity(id);
      await syncService.addPendingOperation("DELETE_TEMPERATURE_HUMIDITY", null, id);
      return result;
    }
    const result = await deleteTemperatureHumidity(id);
    await removeCached('temperature_humidity', id);
    return result;
  } catch (error) {
    if (error.response) throw error;
    const result = await offlineDeleteTemperatureHumidity(id);
    await syncService.addPendingOperation("DELETE_TEMPERATURE_HUMIDITY", null, id);
    return result;
  }
};
