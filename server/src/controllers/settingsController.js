
import bcrypt from "bcryptjs";
import User from "../models/User.js";

const notificationKeys = [
  "incidentAlerts",
  "criticalAlerts",
  "resolvedIncidents",
  "productUpdates"
];

const workspaceKeys = [
  "defaultEnvironment",
  "defaultDateRange",
  "timezone",
  "defaultLogLevel"
];

const defaultNotifications = {
  incidentAlerts: true,
  criticalAlerts: true,
  resolvedIncidents: false,
  productUpdates: false
};

const defaultWorkspace = {
  defaultEnvironment: "all",
  defaultDateRange: "7d",
  timezone: "Asia/Kolkata",
  defaultLogLevel: "ALL"
};

const getPublicUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt
});

export const getSettings = async (req, res) => {
  try {
    const user = await User.findById(req.userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    return res.status(200).json({
      success: true,
      user: getPublicUser(user),
      notifications: {
        ...defaultNotifications,
        ...(user.notificationPreferences?.toObject?.() ||
          user.notificationPreferences ||
          {})
      },
      workspace: {
        ...defaultWorkspace,
        ...(user.workspacePreferences?.toObject?.() ||
          user.workspacePreferences ||
          {})
      }
    });
  } catch (error) {
    console.error("Get settings error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch settings"
    });
  }
};

export const updateProfile = async (req, res) => {
  try {
    const { name, email } = req.body;

    if (typeof name !== "string" || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Name is required"
      });
    }

    if (typeof email !== "string" || !email.trim()) {
      return res.status(400).json({
        success: false,
        message: "Email is required"
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await User.findOne({
      email: normalizedEmail,
      _id: { $ne: req.userId }
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "This email is already registered"
      });
    }

    const user = await User.findByIdAndUpdate(
      req.userId,
      {
        $set: {
          name: name.trim(),
          email: normalizedEmail
        }
      },
      {
        new: true,
        runValidators: true
      }
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      user: getPublicUser(user)
    });
  } catch (error) {
    console.error("Update profile error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update profile"
    });
  }
};

export const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword, confirmPassword } = req.body;

    if (!currentPassword || !newPassword || !confirmPassword) {
      return res.status(400).json({
        success: false,
        message: "All password fields are required"
      });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: "New password must be at least 8 characters"
      });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: "New passwords do not match"
      });
    }

    if (currentPassword === newPassword) {
      return res.status(400).json({
        success: false,
        message: "New password must be different"
      });
    }

    const user = await User.findById(req.userId).select("+password");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    const validPassword = await bcrypt.compare(
      currentPassword,
      user.password
    );

    if (!validPassword) {
      return res.status(401).json({
        success: false,
        message: "Current password is incorrect"
      });
    }

    user.password = await bcrypt.hash(newPassword, 12);
    await user.save();

    return res.status(200).json({
      success: true,
      message: "Password changed successfully. Please sign in again."
    });
  } catch (error) {
    console.error("Change password error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to change password"
    });
  }
};

export const updateNotifications = async (req, res) => {
  try {
    const updates = {};

    for (const key of notificationKeys) {
      if (typeof req.body[key] !== "boolean") {
        return res.status(400).json({
          success: false,
          message: `Invalid notification preference: ${key}`
        });
      }

      updates[`notificationPreferences.${key}`] = req.body[key];
    }

    const user = await User.findByIdAndUpdate(
      req.userId,
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Notification preferences saved",
      notifications: user.notificationPreferences
    });
  } catch (error) {
    console.error("Update notifications error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to save notification preferences"
    });
  }
};

export const updateWorkspace = async (req, res) => {
  try {
    const {
      defaultEnvironment,
      defaultDateRange,
      timezone,
      defaultLogLevel
    } = req.body;

    if (
      !["all", "development", "staging", "production"].includes(
        defaultEnvironment
      ) ||
      !["7d", "30d", "90d"].includes(defaultDateRange) ||
      !["ALL", "DEBUG", "INFO", "WARN", "ERROR", "FATAL"].includes(
        defaultLogLevel
      ) ||
      typeof timezone !== "string" ||
      !timezone.trim() ||
      timezone.length > 80
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid workspace preferences"
      });
    }

    try {
      Intl.DateTimeFormat("en-US", { timeZone: timezone });
    } catch {
      return res.status(400).json({
        success: false,
        message: "Invalid timezone"
      });
    }

    const updates = {};

    for (const key of workspaceKeys) {
      updates[`workspacePreferences.${key}`] =
        key === "timezone" ? timezone.trim() : req.body[key];
    }

    const user = await User.findByIdAndUpdate(
      req.userId,
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Workspace preferences saved",
      workspace: user.workspacePreferences
    });
  } catch (error) {
    console.error("Update workspace error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to save workspace preferences"
    });
  }
};

export const exportAccountData = async (req, res) => {
  try {
    const user = await User.findById(req.userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    const exportData = {
      exportedAt: new Date().toISOString(),
      account: getPublicUser(user),
      notifications: {
        ...defaultNotifications,
        ...(user.notificationPreferences?.toObject?.() ||
          user.notificationPreferences ||
          {})
      },
      workspace: {
        ...defaultWorkspace,
        ...(user.workspacePreferences?.toObject?.() ||
          user.workspacePreferences ||
          {})
      }
    };

    return res.status(200).json({
      success: true,
      data: exportData
    });
  } catch (error) {
    console.error("Export account data error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to export account data"
    });
  }
};
