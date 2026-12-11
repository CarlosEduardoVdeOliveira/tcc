import express from "express";
import beehiveController from "../controllers/beehiveController.js";
const router = express.Router();

router.get("/", beehiveController.getAllBeehives);
router.get("/:id", beehiveController.getBeehiveById);
router.post("/", beehiveController.createBeehive);
router.post("/sync", beehiveController.syncBeehives);
router.post("/findAllBeehivesPerStatus", beehiveController.findAllBeehivePerStatus);
router.put("/:id", beehiveController.updateBeehive);
router.delete("/:id", beehiveController.deleteBeehive);

export default router;
