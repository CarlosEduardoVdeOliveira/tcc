import express from "express";
import foodController from "../controllers/foodController.js";
const router = express.Router();

// BUG FIX: routes chamavam getAllFoods/getFoodsByBeehiveId que não existiam no controller
router.get("/beehive/:beehiveId", foodController.getFood);
router.post("/", foodController.createFood);
router.post("/sync", foodController.syncFoods);
router.put("/:id", foodController.updateFood);
router.delete("/:id", foodController.deleteFood);

export default router;
