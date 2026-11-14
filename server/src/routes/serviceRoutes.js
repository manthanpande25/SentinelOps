
import express from "express";

import {
  createService,
  getServices,
  getServiceById,
  updateService,
  deleteService,
} from "../controllers/serviceController.js";

import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect);

// All services belonging to an application
router.post("/:applicationId", createService);
router.get("/:applicationId", getServices);

// Individual service operations
router.get("/:applicationId/:serviceId", getServiceById);
router.put("/:applicationId/:serviceId", updateService);
router.delete("/:applicationId/:serviceId", deleteService);

export default router;
