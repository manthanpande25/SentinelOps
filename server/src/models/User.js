
import mongoose from "mongoose";

const notificationPreferencesSchema = new mongoose.Schema(
  {
    incidentAlerts: { type: Boolean, default: true },
    criticalAlerts: { type: Boolean, default: true },
    resolvedIncidents: { type: Boolean, default: false },
    productUpdates: { type: Boolean, default: false }
  },
  { _id: false }
);

const workspacePreferencesSchema = new mongoose.Schema(
  {
    defaultEnvironment: {
      type: String,
      enum: ["all", "development", "staging", "production"],
      default: "all"
    },
    defaultDateRange: {
      type: String,
      enum: ["7d", "30d", "90d"],
      default: "7d"
    },
    timezone: {
      type: String,
      default: "Asia/Kolkata"
    },
    defaultLogLevel: {
      type: String,
      enum: ["ALL", "DEBUG", "INFO", "WARN", "ERROR", "FATAL"],
      default: "ALL"
    }
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },
    password: {
      type: String,
      required: true,
      select: false
    },
    notificationPreferences: {
      type: notificationPreferencesSchema,
      default: () => ({})
    },
    workspacePreferences: {
      type: workspacePreferencesSchema,
      default: () => ({})
    }
  },
  { timestamps: true }
);

const User = mongoose.model("User", userSchema);

export default User;
