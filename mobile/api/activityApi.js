import { Api } from "./api.js";
export const getActivity = (beehiveId) => Api.get(`/activity/beehive/${beehiveId}`);
export const createActivity = (data) => Api.post("/activity", data);
export const updateActivity = (data, id) => Api.put(`/activity/${id}`, data);
export const deleteActivity = (id) => Api.delete(`/activity/${id}`);
export const syncActivities = (activities) => Api.post("/activity/sync", activities);
