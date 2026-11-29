import Log from "../models/Log.js";
import Application from "../models/Application.js";
import { processLogForIncident } from "../services/detectionService.js";
import { getIO } from "../sockets/socket.js";

export const ingestLog = async (req, res) => {
  try {
    const {
      level,
      message,
      errorType,
      stackTrace,
      source,
      request,
      timestamp,
      metadata,
    } = req.body;

    // Validate required fields
    const allowedLevels = ["DEBUG", "INFO", "WARN", "ERROR", "FATAL"];

    if (!level || !allowedLevels.includes(level)) {
      return res.status(400).json({
        success: false,
        message: "Invalid log level.",
      });
    }

    if (
      typeof message !== "string" ||
      !message.trim() ||
      message.length > 10000
    ) {
      return res.status(400).json({
        success: false,
        message: "A valid log message is required.",
      });
    }

    // Validate timestamp
    const logTimestamp =
      timestamp === undefined ? new Date() : new Date(timestamp);

    if (Number.isNaN(logTimestamp.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Invalid timestamp.",
      });
    }

    // Validate SDK metadata
    if (
      metadata !== undefined &&
      (metadata === null ||
        typeof metadata !== "object" ||
        Array.isArray(metadata))
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid metadata.",
      });
    }

    const allowedMetadataFields = [
      "sdkName",
      "sdkVersion",
      "runtime",
      "runtimeVersion",
    ];

    const normalizedMetadata = {};

    if (metadata) {
      for (const field of allowedMetadataFields) {
        const value = metadata[field];

        if (value !== undefined && value !== null) {
          if (
            typeof value !== "string" ||
            value.length > (field === "sdkName" ? 100 : 50)
          ) {
            return res.status(400).json({
              success: false,
              message: `Invalid metadata field: ${field}.`,
            });
          }

          normalizedMetadata[field] = value.trim();
        }
      }
    }

    // Store log in MongoDB
    const log = await Log.create({
      applicationId: req.applicationId,
      serviceId: req.serviceId || null,
      integrationId: req.integrationId || null,
      environment: req.environment || null,

      level,
      message: message.trim(),
      errorType,
      stackTrace,
      source,
      request,
      metadata: normalizedMetadata,
      timestamp: logTimestamp,
    });

    // Broadcast newly ingested log to its application room
    try {
      getIO()
        .to(`application:${log.applicationId}`)
        .emit("log:created", {
          logId: log._id,
          applicationId: log.applicationId,
          environment: log.environment,
          metadata: log.metadata,
          serviceId: log.serviceId,
          integrationId: log.integrationId,
          applicationName: req.application?.name || "Unknown Application",
          serviceName: req.service?.name || "Unknown Service",
          level: log.level,
          message: log.message,
          errorType: log.errorType,
          stackTrace: log.stackTrace,
          source: log.source,
          request: log.request,
          timestamp: log.timestamp,
          createdAt: log.createdAt,
        });
    } catch (socketError) {
      console.error("Log notification failed:", socketError.message);
    }

    // Detect and create/update incidents
    let incident = null;

    try {
      incident = await processLogForIncident(log);
    } catch (detectionError) {
      console.error("Incident detection failed:", detectionError);
    }

    // Send real-time incident update
    if (incident) {
      try {
        console.log("Emitting incident update:", {
          incidentId: incident._id,
          applicationId: incident.applicationId,
        });

        getIO()
          .to(`application:${incident.applicationId}`)
          .emit("incident:updated", {
            incidentId: incident._id,
            applicationId: incident.applicationId,
            environment: incident.environment,
            title: incident.title,
            errorType: incident.errorType,
            severity: incident.severity,
            status: incident.status,
            occurrenceCount: incident.occurrenceCount,
            firstSeen: incident.firstSeen,
            lastSeen: incident.lastSeen,
          });
      } catch (socketError) {
        console.error("Socket notification failed:", socketError.message);
      }
    }

    // Send HTTP response after attempting notification
    return res.status(201).json({
      success: true,
      message: "Log ingested successfully.",
      logId: log._id,
      incidentId: incident?._id || null,
    });
  } catch (error) {
    console.error("Log ingestion error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to ingest log.",
    });
  }
};

export const ingestLogBatch = async (req, res) => {
  try {
    const { logs } = req.body;

    const allowedLevels = ["DEBUG", "INFO", "WARN", "ERROR", "FATAL"];

    // Validate batch
    if (!Array.isArray(logs) || logs.length === 0 || logs.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Batch must contain between 1 and 100 logs.",
      });
    }

    // Validate and normalize every log before storing anything
    const normalizedLogs = [];

    const allowedMetadataFields = [
      "sdkName",
      "sdkVersion",
      "runtime",
      "runtimeVersion",
    ];

    for (let i = 0; i < logs.length; i++) {
      const item = logs[i];

      if (!item || typeof item !== "object" || Array.isArray(item)) {
        return res.status(400).json({
          success: false,
          message: `Invalid log at index ${i}.`,
        });
      }

      const {
        level,
        message,
        errorType,
        stackTrace,
        source,
        request,
        timestamp,
        metadata,
      } = item;

      if (!allowedLevels.includes(level)) {
        return res.status(400).json({
          success: false,
          message: `Invalid log level at index ${i}.`,
        });
      }

      if (
        typeof message !== "string" ||
        !message.trim() ||
        message.length > 10000
      ) {
        return res.status(400).json({
          success: false,
          message: `Invalid message at index ${i}.`,
        });
      }

      const logTimestamp =
        timestamp === undefined ? new Date() : new Date(timestamp);

      if (Number.isNaN(logTimestamp.getTime())) {
        return res.status(400).json({
          success: false,
          message: `Invalid timestamp at index ${i}.`,
        });
      }

      if (
        metadata !== undefined &&
        (metadata === null ||
          typeof metadata !== "object" ||
          Array.isArray(metadata))
      ) {
        return res.status(400).json({
          success: false,
          message: `Invalid metadata at index ${i}.`,
        });
      }

      const normalizedMetadata = {};

      if (metadata) {
        for (const field of allowedMetadataFields) {
          const value = metadata[field];

          if (value !== undefined && value !== null) {
            const maxLength = field === "sdkName" ? 100 : 50;

            if (typeof value !== "string" || value.length > maxLength) {
              return res.status(400).json({
                success: false,
                message: `Invalid metadata field "${field}" at index ${i}.`,
              });
            }

            normalizedMetadata[field] = value.trim();
          }
        }
      }

      normalizedLogs.push({
        applicationId: req.applicationId,
        serviceId: req.serviceId || null,
        integrationId: req.integrationId || null,
        environment: req.environment || null,
        level,
        message: message.trim(),
        errorType,
        stackTrace,
        source,
        request,
        metadata: normalizedMetadata,
        timestamp: logTimestamp,
      });
    }

    // Store the entire validated batch
    const savedLogs = await Log.insertMany(normalizedLogs);

    // Process incidents and notify connected clients
    const results = await Promise.all(
      savedLogs.map(async (log) => {
        let incident = null;

        try {
          incident = await processLogForIncident(log);
        } catch (error) {
          console.error("Batch incident detection failed:", error.message);
        }

        try {
          getIO().to(`application:${log.applicationId}`).emit("log:created", {
            logId: log._id,
            applicationId: log.applicationId,
            environment: log.environment,
            level: log.level,
            message: log.message,
            errorType: log.errorType,
            stackTrace: log.stackTrace,
            source: log.source,
            request: log.request,
            metadata: log.metadata,
            timestamp: log.timestamp,
            createdAt: log.createdAt,
          });
        } catch (error) {
          console.error("Batch log notification failed:", error.message);
        }

        if (incident) {
          try {
            getIO()
              .to(`application:${incident.applicationId}`)
              .emit("incident:updated", {
                incidentId: incident._id,
                applicationId: incident.applicationId,
                environment: incident.environment,
                title: incident.title,
                errorType: incident.errorType,
                severity: incident.severity,
                status: incident.status,
                occurrenceCount: incident.occurrenceCount,
                firstSeen: incident.firstSeen,
                lastSeen: incident.lastSeen,
              });
          } catch (error) {
            console.error("Batch incident notification failed:", error.message);
          }
        }

        return {
          logId: log._id,
          incidentId: incident?._id || null,
        };
      }),
    );

    return res.status(201).json({
      success: true,
      message: "Log batch ingested successfully.",
      count: savedLogs.length,
      results,
    });
  } catch (error) {
    console.error("Batch log ingestion error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to ingest log batch.",
    });
  }
};


export const getLogs = async (req, res) => {
  try {
    const {
      level,
      search,
      environment,
      applicationId,
      page = 1,
      limit = 20,
    } = req.query;

    // Get only applications owned by the logged-in user.
    const applications = await Application.find({
      userId: req.userId,
    }).select("_id");

    const applicationIds = applications.map((app) => app._id);

    // Start with all applications owned by this user.
    let allowedApplicationIds = applicationIds;

    // If an application is selected, verify ownership.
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

    // Filter by log level.
    if (level) {
      const allowedLevels = ["DEBUG", "INFO", "WARN", "ERROR", "FATAL"];

      if (!allowedLevels.includes(level)) {
        return res.status(400).json({
          success: false,
          message: "Invalid log level.",
        });
      }

      filter.level = level;
    }

    // Filter by environment.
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

    // Search log messages.
    if (search) {
      filter.message = {
        $regex: search,
        $options: "i",
      };
    }

    const currentPage = Math.max(1, Number(page) || 1);
    const pageSize = Math.min(100, Math.max(1, Number(limit) || 20));
    const skip = (currentPage - 1) * pageSize;

    const [logs, total] = await Promise.all([
      Log.find(filter)
        .populate("applicationId", "name")
        .populate("serviceId", "name")
        .sort({ timestamp: -1, createdAt: -1 })
        .skip(skip)
        .limit(pageSize),

      Log.countDocuments(filter),
    ]);

    const formattedLogs = logs.map((log) => {
      const item = log.toObject();

      return {
        ...item,
        applicationName: item.applicationId?.name || "Unknown Application",
        serviceName: item.serviceId?.name || "Unknown Service",

        // Preserve IDs for existing frontend functionality.
        applicationId: item.applicationId?._id || item.applicationId,
        serviceId: item.serviceId?._id || item.serviceId,
      };
    });

    return res.status(200).json({
      success: true,
      total,
      page: currentPage,
      limit: pageSize,
      totalPages: Math.ceil(total / pageSize),
      logs: formattedLogs,
    });
  } catch (error) {
    console.error("Get logs error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch logs.",
    });
  }
};


export const getLogStats = async (req, res) => {
  try {
    // Find applications owned by logged-in user
    const applications = await Application.find({
      userId: req.userId,
    }).select("_id");

    const applicationIds = applications.map((app) => app._id);

    // Group logs by severity
    const stats = await Log.aggregate([
      {
        $match: {
          applicationId: { $in: applicationIds },
        },
      },
      {
        $group: {
          _id: "$level",
          count: { $sum: 1 },
        },
      },
    ]);

    // Initialize all severity counts
    const result = {
      totalLogs: 0,
      DEBUG: 0,
      INFO: 0,
      WARN: 0,
      ERROR: 0,
      FATAL: 0,
    };

    // Fill counts from MongoDB results
    stats.forEach((item) => {
      result[item._id] = item.count;
      result.totalLogs += item.count;
    });

    return res.status(200).json({
      success: true,
      stats: result,
    });
  } catch (error) {
    console.error("Log statistics error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch log statistics.",
    });
  }
};
