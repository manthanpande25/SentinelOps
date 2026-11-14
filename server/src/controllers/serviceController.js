
import mongoose from "mongoose";
import Application from "../models/Application.js";
import Service from "../models/Service.js";
import Integration from "../models/Integration.js";

// Verify that the application belongs to the logged-in user.
const findOwnedApplication = async (applicationId, userId) => {
  return Application.findOne({
    _id: applicationId,
    userId,
  });
};

// 1. Create a service
export const createService = async (req, res) => {
  try {
    const { applicationId } = req.params;
    const { name, technology, description = "" } = req.body;

    if (!name?.trim() || !technology?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Service name and technology are required.",
      });
    }

    const application = await findOwnedApplication(
      applicationId,
      req.userId
    );

    if (!application) {
      return res.status(404).json({
        success: false,
        message: "Application not found.",
      });
    }

    const service = await Service.create({
      applicationId,
      name,
      technology,
      description,
    });

    return res.status(201).json({
      success: true,
      message: "Service created successfully.",
      service,
    });
  } catch (error) {
    console.error("Create service error:", error);

    if (error.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: "Invalid application ID.",
      });
    }

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "A service with this name already exists.",
      });
    }

    if (error.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to create service.",
    });
  }
};

// 2. Get all services for an application
export const getServices = async (req, res) => {
  try {
    const { applicationId } = req.params;

    const application = await findOwnedApplication(
      applicationId,
      req.userId
    );

    if (!application) {
      return res.status(404).json({
        success: false,
        message: "Application not found.",
      });
    }

    const services = await Service.find({ applicationId })
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: services.length,
      services,
    });
  } catch (error) {
    console.error("Get services error:", error);

    if (error.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: "Invalid application ID.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to fetch services.",
    });
  }
};

// 3. Get one service
export const getServiceById = async (req, res) => {
  try {
    const { applicationId, serviceId } = req.params;

    const application = await findOwnedApplication(
      applicationId,
      req.userId
    );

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

    return res.status(200).json({
      success: true,
      service,
    });
  } catch (error) {
    console.error("Get service error:", error);

    if (error.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: "Invalid service or application ID.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to fetch service.",
    });
  }
};

// 4. Update a service
export const updateService = async (req, res) => {
  try {
    const { applicationId, serviceId } = req.params;
    const { name, technology, description, isActive } = req.body;

    const application = await findOwnedApplication(
      applicationId,
      req.userId
    );

    if (!application) {
      return res.status(404).json({
        success: false,
        message: "Application not found.",
      });
    }

    const updates = {};

    if (name !== undefined) updates.name = name;
    if (technology !== undefined) updates.technology = technology;
    if (description !== undefined) updates.description = description;

    if (isActive !== undefined) {
      if (typeof isActive !== "boolean") {
        return res.status(400).json({
          success: false,
          message: "isActive must be a boolean.",
        });
      }

      updates.isActive = isActive;
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid fields provided for update.",
      });
    }

    const service = await Service.findOneAndUpdate(
      { _id: serviceId, applicationId },
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!service) {
      return res.status(404).json({
        success: false,
        message: "Service not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Service updated successfully.",
      service,
    });
  } catch (error) {
    console.error("Update service error:", error);

    if (error.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: "Invalid service or application ID.",
      });
    }

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "A service with this name already exists.",
      });
    }

    if (error.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to update service.",
    });
  }
};

// 5. Delete a service
export const deleteService = async (req, res) => {
  try {
    const { applicationId, serviceId } = req.params;

    const application = await findOwnedApplication(
      applicationId,
      req.userId
    );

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

    const integrationCount = await Integration.countDocuments({
      serviceId,
    });

    if (integrationCount > 0) {
      return res.status(409).json({
        success: false,
        message: "Delete or migrate this service's integrations before deleting it.",
      });
    }

    await service.deleteOne();

    return res.status(200).json({
      success: true,
      message: "Service deleted successfully.",
    });
  } catch (error) {
    console.error("Delete service error:", error);

    if (error.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: "Invalid service or application ID.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to delete service.",
    });
  }
};
