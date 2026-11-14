
import express from "express";

import { protect } from "../middleware/authMiddleware.js";

import {
  getSettings,
  updateProfile,
  changePassword,
  updateNotifications,
  updateWorkspace,
  exportAccountData
} from "../controllers/settingsController.js";

const router = express.Router();

router.use(protect);

router.get("/", getSettings);
router.put("/profile", updateProfile);
router.put("/password", changePassword);
router.put("/notifications", updateNotifications);
router.put("/workspace", updateWorkspace);
router.get("/export", exportAccountData);

export default router;
