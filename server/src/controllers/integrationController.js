import crypto from "crypto";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";

import Application from "../models/Application.js";
import Service from "../models/Service.js";
import Integration from "../models/Integration.js";

// Create an integration
export const createIntegration = async (req, res) => {
  try {
    const { applicationId, serviceId } = req.params;

    const {
      name,
      type,
      environment = "development",
      allowedOrigins = [],
    } = req.body;

    const validTypes = ["NODE_SDK", "BROWSER_SDK", "OPENTELEMETRY", "HTTP_API"];

    const validEnvironments = ["development", "staging", "production"];

    if (!name?.trim() || !type) {
      return res.status(400).json({
        success: false,
        message: "Integration name and type are required.",
      });
    }

    if (!validTypes.includes(type)) {
      return res.status(400).json({
        success: false,
        message: "Invalid integration type.",
      });
    }

    if (!validEnvironments.includes(environment)) {
      return res.status(400).json({
        success: false,
        message: "Invalid environment.",
      });
    }

    if (
      type === "BROWSER_SDK" &&
      (!Array.isArray(allowedOrigins) ||
        allowedOrigins.length === 0 ||
        allowedOrigins.some(
          (origin) => typeof origin !== "string" || !origin.trim(),
        ))
    ) {
      return res.status(400).json({
        success: false,
        message: "Browser integrations require at least one allowed origin.",
      });
    }

    if (type !== "BROWSER_SDK" && allowedOrigins.length > 0) {
      return res.status(400).json({
        success: false,
        message: "Allowed origins are only supported for browser integrations.",
      });
    }

    const application = await Application.findOne({
      _id: applicationId,
      userId: req.userId,
    });

    if (!application) {
      return res.status(404).json({
        success: false,
        message: "Application not found.",
      });
    }

    const service = await Service.findOne({
      _id: serviceId,
      applicationId,
    });

    if (!service) {
      return res.status(404).json({
        success: false,
        message: "Service not found in this application.",
      });
    }

    // Generate a private credential for server-side integrations.
    // Browser integrations receive a public identifier instead.
    let rawCredential;
    let credentialHash;
    let credentialPrefix;
    let publicKey;
    if (type === "BROWSER_SDK") {
      publicKey = `sop_pub_${crypto.randomBytes(24).toString("hex")}`;
    } else {
      credentialPrefix = crypto.randomBytes(8).toString("hex");
      rawCredential = `sop_sec_${credentialPrefix}_${crypto.randomBytes(32).toString("hex")}`;
      credentialHash = await bcrypt.hash(rawCredential, 12);
    }

    const normalizedOrigins = allowedOrigins.map((origin) => {
      const url = new URL(origin.trim());

      if (
        !["http:", "https:"].includes(url.protocol) ||
        url.origin !== origin.trim().replace(/\/$/, "")
      ) {
        throw new Error(
          "Each allowed origin must be a valid origin without a path.",
        );
      }

      return url.origin;
    });

    const integration = await Integration.create({
      applicationId,
      serviceId,
      name,
      type,
      environment,
      credentialHash,
      credentialPrefix,
      publicKey,
      allowedOrigins: normalizedOrigins,
    });

    return res.status(201).json({
      success: true,
      message: "Integration created successfully.",
      integration: {
        id: integration._id,
        applicationId: integration.applicationId,
        serviceId: integration.serviceId,
        name: integration.name,
        type: integration.type,
        environment: integration.environment,
        credentialPrefix: integration.credentialPrefix,
        publicKey: integration.publicKey,
        allowedOrigins: integration.allowedOrigins,
        isActive: integration.isActive,
        createdAt: integration.createdAt,
      },

      // Private credential is returned only once.
      credential: rawCredential,
    });
  } catch (error) {
    console.error("Create integration error:", error);

    if (
      error instanceof mongoose.Error.CastError ||
      error.name === "BSONError"
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid application or service ID.",
      });
    }

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Integration credential already exists. Please retry.",
      });
    }

    if (error instanceof TypeError && error.message.includes("URL")) {
      return res.status(400).json({
        success: false,
        message: "Invalid allowed origin URL.",
      });
    }

    if (error.message?.includes("allowed origin")) {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to create integration.",
    });
  }
};

export const getIntegrations = async (req, res) => {
  try {
    const { applicationId, serviceId } = req.params;

    const application = await Application.findOne({
      _id: applicationId,
      userId: req.userId,
    });

    if (!application) {
      return res.status(404).json({
        success: false,
        message: "Application not found.",
      });
    }

    const service = await Service.findOne({
      _id: serviceId,
      applicationId,
    });

    if (!service) {
      return res.status(404).json({
        success: false,
        message: "Service not found.",
      });
    }

    const integrations = await Integration.find({
      applicationId,
      serviceId,
    }).select("-credentialHash -credentialPrefix");

    return res.status(200).json({
      success: true,
      count: integrations.length,
      integrations,
    });
  } catch (error) {
    console.error("Get integrations error:", error);

    if (error.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: "Invalid application or service ID.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to fetch integrations.",
    });
  }
};

export const updateIntegration = async (req, res) => {
  try {
    const { applicationId, serviceId, integrationId } = req.params;
    const { name, allowedOrigins, isActive } = req.body;

    const application = await Application.findOne({
      _id: applicationId,
      userId: req.userId,
    });

    if (!application) {
      return res.status(404).json({
        success: false,
        message: "Application not found.",
      });
    }

    const service = await Service.findOne({
      _id: serviceId,
      applicationId,
    });

    if (!service) {
      return res.status(404).json({
        success: false,
        message: "Service not found.",
      });
    }

    const integration = await Integration.findOne({
      _id: integrationId,
      applicationId,
      serviceId,
    });

    if (!integration) {
      return res.status(404).json({
        success: false,
        message: "Integration not found.",
      });
    }

    const updates = {};

    if (name !== undefined) {
      if (typeof name !== "string" || !name.trim()) {
        return res.status(400).json({
          success: false,
          message: "Integration name cannot be empty.",
        });
      }
      updates.name = name.trim();
    }

    if (isActive !== undefined) {
      if (typeof isActive !== "boolean") {
        return res.status(400).json({
          success: false,
          message: "isActive must be a boolean.",
        });
      }
      updates.isActive = isActive;
    }

    if (allowedOrigins !== undefined) {
      if (
        integration.type !== "BROWSER_SDK" ||
        !Array.isArray(allowedOrigins) ||
        allowedOrigins.some(
          (origin) => typeof origin !== "string" || !origin.trim(),
        )
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Valid allowed origins are required for browser integrations.",
        });
      }

      try {
        updates.allowedOrigins = allowedOrigins.map((origin) => {
          const url = new URL(origin.trim());

          if (
            !["http:", "https:"].includes(url.protocol) ||
            url.origin !== origin.trim().replace(/\/$/, "")
          ) {
            throw new Error("Invalid origin.");
          }

          return url.origin;
        });
      } catch {
        return res.status(400).json({
          success: false,
          message: "Each allowed origin must be a valid origin without a path.",
        });
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid fields provided for update.",
      });
    }

    Object.assign(integration, updates);
    await integration.save();

    return res.status(200).json({
      success: true,
      message: "Integration updated successfully.",
      integration: {
        id: integration._id,
        name: integration.name,
        type: integration.type,
        environment: integration.environment,
        publicKey: integration.publicKey,
        allowedOrigins: integration.allowedOrigins,
        isActive: integration.isActive,
        lastEventAt: integration.lastEventAt,
      },
    });
  } catch (error) {
    console.error("Update integration error:", error);

    if (error.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: "Invalid ID provided.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to update integration.",
    });
  }
};

export const deleteIntegration = async (req, res) => {
  try {
    const { applicationId, serviceId, integrationId } = req.params;

    const application = await Application.findOne({
      _id: applicationId,
      userId: req.userId,
    });

    if (!application) {
      return res.status(404).json({
        success: false,
        message: "Application not found.",
      });
    }

    const service = await Service.findOne({
      _id: serviceId,
      applicationId,
    });

    if (!service) {
      return res.status(404).json({
        success: false,
        message: "Service not found.",
      });
    }

    const integration = await Integration.findOneAndDelete({
      _id: integrationId,
      applicationId,
      serviceId,
    });

    if (!integration) {
      return res.status(404).json({
        success: false,
        message: "Integration not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Integration deleted successfully.",
    });
  } catch (error) {
    console.error("Delete integration error:", error);

    if (error.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: "Invalid ID provided.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to delete integration.",
    });
  }
};
