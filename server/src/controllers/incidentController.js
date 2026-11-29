
import mongoose from "mongoose";
import Incident from "../models/Incident.js";
import Application from "../models/Application.js";
import AIInvestigation from "../models/AIInvestigation.js";
import { investigateIncident } from "../services/aiService.js";


// Get all incidents belonging to the logged-in user


export const getIncidents = async (req, res) => {
  try {
    const { environment, applicationId } = req.query;

    const applications = await Application.find({
      userId: req.userId,
    }).select("_id");

    const applicationIds = applications.map((app) => app._id);

    let allowedApplicationIds = applicationIds;

    // Validate selected application ownership.
    if (applicationId) {
      const selectedApplication = applicationIds.find(
        (appId) => String(appId) === applicationId
      );

      if (!selectedApplication) {
        return res.status(404).json({
          success: false,
          message: "Application not found.",
        });
      }

      allowedApplicationIds = [selectedApplication];
    }

    const filter = {
      applicationId: { $in: allowedApplicationIds },
    };

    // Validate and apply environment filter.
    if (environment) {
      const allowedEnvironments = [
        "development",
        "staging",
        "production",
      ];

      if (!allowedEnvironments.includes(environment)) {
        return res.status(400).json({
          success: false,
          message: "Invalid environment.",
        });
      }

      filter.environment = environment;
    }

    const incidents = await Incident.find(filter)
      .populate("applicationId", "name")
      .populate("serviceId", "name technology")
      .sort({ lastSeen: -1 });

    return res.status(200).json({
      success: true,
      count: incidents.length,
      incidents,
    });
  } catch (error) {
    console.error("Get incidents error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch incidents.",
    });
  }
};



// Get a single incident with its related logs
export const getIncidentById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid incident ID."
      });
    }

    const applications = await Application.find({
      userId: req.userId
    }).select("_id");

    const applicationIds = applications.map(app => app._id);

    const incident = await Incident.findOne({
      _id: id,
      applicationId: { $in: applicationIds }
    })
  .populate("serviceId", "name technology")
  .populate("relatedLogIds");

    if (!incident) {
      return res.status(404).json({
        success: false,
        message: "Incident not found."
      });
    }

    return res.status(200).json({
      success: true,
      incident
    });
  } catch (error) {
    console.error("Get incident error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch incident."
    });
  }
};

// Update incident status
export const updateIncidentStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const allowedStatuses = [
      "OPEN",
      "INVESTIGATING",
      "RESOLVED",
      "IGNORED"
    ];

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid incident ID."
      });
    }

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid incident status."
      });
    }

    const applications = await Application.find({
      userId: req.userId
    }).select("_id");

    const applicationIds = applications.map(app => app._id);

    const incident = await Incident.findOneAndUpdate(
      {
        _id: id,
        applicationId: { $in: applicationIds }
      },
      { $set: { status } },
      { new: true, runValidators: true }
    );

    if (!incident) {
      return res.status(404).json({
        success: false,
        message: "Incident not found."
      });
    }

    return res.status(200).json({
      success: true,
      message: "Incident status updated successfully.",
      incident
    });
  } catch (error) {
    console.error("Update incident status error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update incident status."
    });
  }
};


export const investigateIncidentController = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid incident ID."
      });
    }

    // Find applications owned by the logged-in user
    const applications = await Application.find({
      userId: req.userId
    }).select("_id");

    const applicationIds = applications.map(app => app._id);

    // Verify that the incident belongs to the user
    const incident = await Incident.findOne({
      _id: id,
      applicationId: { $in: applicationIds }
    });

    if (!incident) {
      return res.status(404).json({
        success: false,
        message: "Incident not found."
      });
    }

    // Trigger AI investigation
    const investigation = await investigateIncident(id);

    return res.status(200).json({
      success: true,
      message: "AI investigation completed successfully.",
      investigation
    });

  } catch (error) {
    console.error("AI investigation controller error:", error);

    return res.status(500).json({
      success: false,
      message: "AI investigation failed.",
      error: error.message
    });
  }
};



export const getInvestigationHistory = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid incident ID."
      });
    }

    // Verify incident ownership
    const applications = await Application.find({
      userId: req.userId
    }).select("_id");

    const applicationIds = applications.map(app => app._id);

    const incident = await Incident.findOne({
      _id: id,
      applicationId: { $in: applicationIds }
    });

    if (!incident) {
      return res.status(404).json({
        success: false,
        message: "Incident not found."
      });
    }

    // Retrieve previous AI investigations
    const investigations = await AIInvestigation.find({
      incidentId: incident._id,
      applicationId: incident.applicationId
    })
      .populate("evidence.logId", "level message errorType timestamp")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      total: investigations.length,
      investigations
    });

  } catch (error) {
    console.error("Get investigation history error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch investigation history."
    });
  }
};
