
import mongoose from "mongoose";

const incidentSchema = new mongoose.Schema(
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

    // Resolved from the authenticated integration credential.
    // Null supports legacy application-level credentials.
    environment: {
      type: String,
      enum: ["development", "staging", "production"],
      default: null,
      index: true,
    },

    fingerprint: {
      type: String,
      required: true,
    },

    title: {
      type: String,
      required: true,
      trim: true,
    },

    errorType: {
      type: String,
      default: "UnknownError",
    },

    severity: {
      type: String,
      enum: ["LOW", "MEDIUM", "HIGH", "CRITICAL"],
      default: "MEDIUM",
    },

    status: {
      type: String,
      enum: ["OPEN", "INVESTIGATING", "RESOLVED", "IGNORED"],
      default: "OPEN",
    },

    occurrenceCount: {
      type: Number,
      default: 1,
    },

    firstSeen: {
      type: Date,
      default: Date.now,
    },

    lastSeen: {
      type: Date,
      default: Date.now,
    },

    relatedLogIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Log",
      },
    ],
  },
  {
    timestamps: true,
  }
);

incidentSchema.index({
  applicationId: 1,
  lastSeen: -1,
});

incidentSchema.index({
  applicationId: 1,
  serviceId: 1,
  environment: 1,
  lastSeen: -1,
});

// Active incidents must be unique for the same
// application, service and environment-specific fingerprint.
incidentSchema.index(
  {
    applicationId: 1,
    serviceId: 1,
    fingerprint: 1,
  },
  {
    unique: true,
    partialFilterExpression: {
      status: { $in: ["OPEN", "INVESTIGATING"] },
    },
  }
);

const Incident = mongoose.model("Incident", incidentSchema);

export default Incident;
