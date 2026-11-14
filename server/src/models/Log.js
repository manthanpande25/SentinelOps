import mongoose from "mongoose";

const logMetadataSchema = new mongoose.Schema(
  {
    sdkName: {
      type: String,
      trim: true,
      maxlength: 100,
      default: null,
    },
    sdkVersion: {
      type: String,
      trim: true,
      maxlength: 50,
      default: null,
    },
    runtime: {
      type: String,
      trim: true,
      maxlength: 50,
      default: null,
    },
    runtimeVersion: {
      type: String,
      trim: true,
      maxlength: 50,
      default: null,
    },
  },
  {
    _id: false,
  },
);

const logSchema = new mongoose.Schema(
  {
    applicationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Application",
      required: true,
      index: true,
    },

    serviceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Service",
      default: null,
      index: true,
    },

    integrationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Integration",
      default: null,
      index: true,
    },

    environment: {
      type: String,
      enum: ["development", "staging", "production"],
      default: null,
      index: true,
    },

    level: {
      type: String,
      enum: ["DEBUG", "INFO", "WARN", "ERROR", "FATAL"],
      required: true,
      default: "INFO",
    },

    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 10000,
    },

    errorType: {
      type: String,
      default: null,
    },

    stackTrace: {
      type: String,
      default: null,
      maxlength: 20000,
    },

    source: {
      type: String,
      default: null,
    },

    request: {
      method: { type: String, default: null },
      url: { type: String, default: null },
      statusCode: { type: Number, default: null },
    },

    metadata: {
      type: logMetadataSchema,
      default: () => ({}),
    },

    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  },
);

// Optimize log filtering and sorting
logSchema.index({ applicationId: 1, timestamp: -1 });
logSchema.index({ applicationId: 1, level: 1, timestamp: -1 });

const Log = mongoose.model("Log", logSchema);

export default Log;
