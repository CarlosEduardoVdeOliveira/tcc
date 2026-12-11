import express from "express";
import activityController from "../controllers/activityController.js";
const router = express.Router();

// BUG FIX: A rota "/:id" capturava "/beehive/:beehiveId" — colocar rota específica primeiro
router.get("/beehive/:beehiveId", activityController.getActivitiesByBeehiveId);
router.get("/", activityController.getAllActivities);
router.get("/:id", activityController.getActivityById);
router.post("/", activityController.createActivity);
router.post("/sync", activityController.syncActivities);
router.put("/:id", activityController.updateActivity);
router.delete("/:id", activityController.deleteActivity);

export default router;
