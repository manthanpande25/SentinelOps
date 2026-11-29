import Log from "../models/Log.js";
import Incident from "../models/Incident.js";
import Application from "../models/Application.js";

export const getAnalytics = async (req, res) => {
  try {
    const { range = "7d", environment, applicationId } = req.query;

    const allowedRanges = ["7d", "30d", "90d"];

    if (!allowedRanges.includes(range)) {
      return res.status(400).json({
        success: false,
        message: "Invalid date range. Use 7d, 30d or 90d.",
      });
    }

    const allowedEnvironments = ["development", "staging", "production"];

    if (environment && !allowedEnvironments.includes(environment)) {
      return res.status(400).json({
        success: false,
        message: "Invalid environment.",
      });
    }

    // Get applications belonging to the authenticated user.
    const applications = await Application.find({
      userId: req.userId,
    }).select("_id");

    const applicationIds = applications.map((app) => app._id);
    // Restrict analytics to one application when requested.
    let allowedApplicationIds = applicationIds;

    if (applicationId) {
      const selectedApplication = applicationIds.find(
        (appId) => String(appId) === applicationId,
      );

      if (!selectedApplication) {
        return res.status(404).json({
          success: false,
          message: "Application not found.",
        });
      }

      allowedApplicationIds = [selectedApplication];
    }

    const days = Number(range.replace("d", ""));
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    startDate.setHours(0, 0, 0, 0);

    // Shared filters.
    const logMatch = {
      applicationId: { $in: allowedApplicationIds },
      timestamp: { $gte: startDate, $lte: new Date() },
    };

    const incidentMatch = {
      applicationId: { $in: allowedApplicationIds },
      firstSeen: { $gte: startDate, $lte: new Date() },
    };

    if (environment) {
      logMatch.environment = environment;
      incidentMatch.environment = environment;
    }

    // Run analytics aggregations in parallel.
    const [
      logStats,
      logVolume,
      environmentBreakdown,
      topFailingServices,
      incidentTrends,
    ] = await Promise.all([
      // Total logs and log-level distribution.
      Log.aggregate([
        { $match: logMatch },
        {
          $group: {
            _id: "$level",
            count: { $sum: 1 },
          },
        },
      ]),

      // Daily log volume.
      Log.aggregate([
        { $match: logMatch },
        {
          $group: {
            _id: {
              $dateToString: {
                format: "%Y-%m-%d",
                date: "$timestamp",
              },
            },
            count: { $sum: 1 },
            errors: {
              $sum: {
                $cond: [{ $in: ["$level", ["ERROR", "FATAL"]] }, 1, 0],
              },
            },
          },
        },
        { $sort: { _id: 1 } },
      ]),

      // Logs grouped by environment.
      Log.aggregate([
        { $match: logMatch },
        {
          $group: {
            _id: { $ifNull: ["$environment", "legacy"] },
            count: { $sum: 1 },
          },
        },
        { $sort: { count: -1 } },
      ]),

      // Services generating the most errors.
      Log.aggregate([
        {
          $match: {
            ...logMatch,
            level: { $in: ["ERROR", "FATAL"] },
            serviceId: { $ne: null },
          },
        },
        {
          $group: {
            _id: "$serviceId",
            errorCount: { $sum: 1 },
          },
        },
        { $sort: { errorCount: -1 } },
        { $limit: 5 },
        {
          $lookup: {
            from: "services",
            localField: "_id",
            foreignField: "_id",
            as: "service",
          },
        },
        {
          $unwind: {
            path: "$service",
            preserveNullAndEmptyArrays: true,
          },
        },
        {
          $project: {
            _id: 0,
            serviceId: "$_id",
            serviceName: {
              $ifNull: ["$service.name", "Unknown Service"],
            },
            errorCount: 1,
          },
        },
      ]),

      // Daily incident creation trend.
      Incident.aggregate([
        { $match: incidentMatch },
        {
          $group: {
            _id: {
              $dateToString: {
                format: "%Y-%m-%d",
                date: "$firstSeen",
              },
            },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
    ]);

    // Format log-level statistics.
    const levels = {
      DEBUG: 0,
      INFO: 0,
      WARN: 0,
      ERROR: 0,
      FATAL: 0,
    };

    logStats.forEach((item) => {
      levels[item._id] = item.count;
    });

    const totalLogs = Object.values(levels).reduce(
      (total, count) => total + count,
      0,
    );

    const totalErrors = levels.ERROR + levels.FATAL;

    const errorRate =
      totalLogs > 0 ? Number(((totalErrors / totalLogs) * 100).toFixed(2)) : 0;

    return res.status(200).json({
      success: true,
      range,
      environment: environment || "all",
      overview: {
        totalLogs,
        totalErrors,
        errorRate,
        totalIncidents: incidentTrends.reduce(
          (total, item) => total + item.count,
          0,
        ),
      },
      logLevels: levels,
      logVolume: logVolume.map((item) => ({
        date: item._id,
        total: item.count,
        errors: item.errors,
      })),
      environmentBreakdown: environmentBreakdown.map((item) => ({
        environment: item._id,
        count: item.count,
      })),
      topFailingServices,
      incidentTrends: incidentTrends.map((item) => ({
        date: item._id,
        count: item.count,
      })),
    });
  } catch (error) {
    console.error("Analytics error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch analytics.",
    });
  }
};
