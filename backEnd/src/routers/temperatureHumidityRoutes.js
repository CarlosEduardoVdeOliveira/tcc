import express from "express";
import temperatureHumidityController from "../controllers/temperatureHumidityController.js";
const router = express.Router();

// BUG FIX: routes chamavam getAllTemperatureHumidity/getTemperatureHumidityByBeehiveId que não existiam
router.get("/beehive/:beehiveId", temperatureHumidityController.getTemperatureHumidity);
router.post("/", temperatureHumidityController.createTemperatureHumidity);
router.post("/sync", temperatureHumidityController.syncTemperatureHumidity);
router.put("/:id", temperatureHumidityController.updateTemperatureHumidity);
router.delete("/:id", temperatureHumidityController.deleteTemperatureHumidity);

export default router;
