
import express from "express";

import {
  getIncidents,
  getIncidentById,
  updateIncidentStatus,
  investigateIncidentController,
  getInvestigationHistory
} from "../controllers/incidentController.js";

import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect);

router.get("/", getIncidents);
router.get("/:id/investigations", getInvestigationHistory);
router.get("/:id", getIncidentById);
router.patch("/:id/status", updateIncidentStatus);

// AI-powered incident investigation
router.post("/:id/investigate", investigateIncidentController);


export default router;
