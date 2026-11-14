
import express from "express";

import {
  ingestLog,
  ingestLogBatch,
  getLogs,
  getLogStats,
} from "../controllers/logController.js";

import { verifyApiKey } from "../middleware/apiKeyMiddleware.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// Telemetry ingestion
router.post("/ingest", verifyApiKey, ingestLog);
router.post("/ingest/batch", verifyApiKey, ingestLogBatch);

// Dashboard APIs
router.get("/stats", protect, getLogStats);
router.get("/", protect, getLogs);

export default router;
