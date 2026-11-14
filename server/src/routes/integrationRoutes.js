
import express from "express";

import {
  createIntegration,
  getIntegrations,
  updateIntegration,
  deleteIntegration,
} from "../controllers/integrationController.js";

import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect);

// Create an integration for a specific service
router.post(
  "/:applicationId/:serviceId",
  createIntegration
);

router.get(
  "/:applicationId/:serviceId",
  getIntegrations
);

router.patch(
  "/:applicationId/:serviceId/:integrationId",
  updateIntegration
);

router.delete(
    "/:applicationId/:serviceId/:integrationId",
    deleteIntegration
);
export default router;
