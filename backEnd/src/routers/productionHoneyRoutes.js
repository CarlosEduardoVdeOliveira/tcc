import express from "express";
import productionHoneyController from "../controllers/productionHoneyController.js";
const router = express.Router();

// BUG FIX: routes chamavam getAllProductionsHoney/getProductionHoneyById/getProductionsHoneyByBeehiveId que não existiam
router.get("/beehive/:beehiveId", productionHoneyController.getProductionHoney);
router.post("/", productionHoneyController.createProductionHoney);
router.post("/sync", productionHoneyController.syncProductionsHoney);
router.put("/:id", productionHoneyController.updateProductionHoney);
router.delete("/:id", productionHoneyController.deleteProductionHoney);

export default router;
