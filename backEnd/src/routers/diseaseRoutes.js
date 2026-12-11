import express from "express";
import diseaseController from "../controllers/diseaseController.js";
const router = express.Router();

// BUG FIX: routes chamavam getAllDiseases/getDiseaseByBeehiveId que não existiam no controller
router.get("/beehive/:beehiveId", diseaseController.getDisease);
router.post("/", diseaseController.createDisease);
router.post("/sync", diseaseController.syncDiseases);
router.put("/:id", diseaseController.updateDisease);
router.delete("/:id", diseaseController.deleteDisease);

export default router;
