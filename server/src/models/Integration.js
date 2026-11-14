import mongoose from "mongoose";

const integrationSchema = new mongoose.Schema(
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
      required: true,
      index: true,
    },

    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    type: {
      type: String,
      enum: ["NODE_SDK", "BROWSER_SDK", "OPENTELEMETRY", "HTTP_API"],
      required: true,
    },

    environment: {
      type: String,
      enum: ["development", "staging", "production"],
      required: true,
      default: "development",
    },

    // Private server-side credential.
    credentialHash: {
      type: String,
      default: null,
      select: false,
    },

    credentialPrefix: {
      type: String,
      default: undefined,
      unique: true,
      sparse: true,
      index: true,
    },

    // Public identifier for browser integrations.
    // It is not a secret and must have restricted usage.
    publicKey: {
      type: String,
      default: undefined,
      unique: true,
      sparse: true,
    },

    // Allowed website origins for browser integrations.
    allowedOrigins: {
      type: [String],
      default: [],
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    lastEventAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  },
);

integrationSchema.index({
  applicationId: 1,
  serviceId: 1,
  environment: 1,
});

const Integration = mongoose.model("Integration", integrationSchema);

export default Integration;
