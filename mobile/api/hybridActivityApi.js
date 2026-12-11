import { offlineCreateActivity, offlineDeleteActivity, offlineGetActivity, offlineUpdateActivity } from "./offlineApi.js";
import { createActivity, deleteActivity, getActivity, updateActivity } from "./activityApi.js";
import syncService from "../utils/syncService.js";
import { cacheResponse, removeCached } from "./offlineCache.js";
import { createHybridRecord } from "./hybridCreate.js";

export const hybridGetActivity = async (beehiveId) => {
  try {
    if (!syncService.isConnected()) return await offlineGetActivity(beehiveId);
    return await cacheResponse('activities', await getActivity(beehiveId), beehiveId);
  } catch (error) {
    if (error.response) throw error;
    console.log("[HybridActivity] Fallback offline:", error.message);
    return await offlineGetActivity(beehiveId);
  }
};

export const hybridCreateActivity = async (data) => {
  return createHybridRecord({ type: "CREATE_ACTIVITY", table: "activities", data, onlineCreate: createActivity, offlineCreate: offlineCreateActivity });
};

export const hybridUpdateActivity = async (data, id) => {
  try {
    if (!syncService.isConnected()) {
      const result = await offlineUpdateActivity(data, id);
      await syncService.addPendingOperation("UPDATE_ACTIVITY", data, id);
      return result;
    }
    return await cacheResponse('activities', await updateActivity(data, id), data.beehiveId);
  } catch (error) {
    if (error.response) throw error;
    console.log("[HybridActivity] Fallback offline:", error.message);
    const result = await offlineUpdateActivity(data, id);
    await syncService.addPendingOperation("UPDATE_ACTIVITY", data, id);
    return result;
  }
};

export const hybridDeleteActivity = async (id) => {
  try {
    if (!syncService.isConnected()) {
      const result = await offlineDeleteActivity(id);
      await syncService.addPendingOperation("DELETE_ACTIVITY", null, id);
      return result;
    }
    const result = await deleteActivity(id);
    await removeCached('activities', id);
    return result;
  } catch (error) {
    if (error.response) throw error;
    console.log("[HybridActivity] Fallback offline:", error.message);
    const result = await offlineDeleteActivity(id);
    await syncService.addPendingOperation("DELETE_ACTIVITY", null, id);
    return result;
  }
};
