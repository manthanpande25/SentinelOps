
import bcrypt from "bcryptjs";

import Application from "../models/Application.js";
import Integration from "../models/Integration.js";
import Service from "../models/Service.js";

export const verifyApiKey = async (req, res, next) => {
  try {
    const apiKey = req.headers["x-api-key"];

    if (!apiKey) {
      return res.status(401).json({
        success: false,
        message: "API key is missing.",
      });
    }

    const parts = apiKey.split("_");

    // ------------------------------------
    // 1. Existing Application API key
    // ------------------------------------
    if (
      parts.length === 3 &&
      parts[0] === "sentinel" &&
      /^[a-f0-9]{16}$/.test(parts[1]) &&
      /^[a-f0-9]{64}$/.test(parts[2])
    ) {
      const application = await Application.findOne({
        apiKeyPrefix: parts[1],
        isActive: true,
      }).select("+apiKeyHash");

      if (!application) {
        return res.status(401).json({
          success: false,
          message: "Invalid or inactive API key.",
        });
      }

      const isValid = await bcrypt.compare(
        apiKey,
        application.apiKeyHash
      );

      if (!isValid) {
        return res.status(401).json({
          success: false,
          message: "Invalid API key.",
        });
      }

      // Preserve existing SDK compatibility.
      req.applicationId = application._id;
      req.application = application;

      // Identify this as an application-level credential.
      req.authType = "APPLICATION";

      return next();
    }

    // ------------------------------------
    // 2. New Integration private credential
    // ------------------------------------
    if (
      parts.length === 4 &&
      parts[0] === "sop" &&
      parts[1] === "sec" &&
      /^[a-f0-9]{16}$/.test(parts[2]) &&
      /^[a-f0-9]{64}$/.test(parts[3])
    ) {
      const integration = await Integration.findOne({
        credentialPrefix: parts[2],
        isActive: true,
      }).select("+credentialHash");

      if (!integration || !integration.credentialHash) {
        return res.status(401).json({
          success: false,
          message: "Invalid or inactive integration credential.",
        });
      }

      const isValid = await bcrypt.compare(
        apiKey,
        integration.credentialHash
      );

      if (!isValid) {
        return res.status(401).json({
          success: false,
          message: "Invalid integration credential.",
        });
      }

      // Verify that the parent application is active.
      const application = await Application.findOne({
        _id: integration.applicationId,
        isActive: true,
      });

      if (!application) {
        return res.status(401).json({
          success: false,
          message: "Integration application is inactive.",
        });
      }

      // Verify that the parent service is active.
      const service = await Service.findOne({
        _id: integration.serviceId,
        applicationId: integration.applicationId,
        isActive: true,
      });

      if (!service) {
        return res.status(401).json({
          success: false,
          message: "Integration service is inactive.",
        });
      }

      // Attach integration context to the request.
      req.applicationId = integration.applicationId;
      req.application = application;
      req.serviceId = integration.serviceId;
      req.service = service;
      req.integrationId = integration._id;
      req.integration = integration;
      req.environment = integration.environment;
      req.authType = "INTEGRATION";

      return next();
    }

    return res.status(401).json({
      success: false,
      message: "Invalid API key format.",
    });

  } catch (error) {
    console.error("API key verification error:", error);

    return res.status(500).json({
      success: false,
      message: "API key verification failed.",
    });
  }
};
