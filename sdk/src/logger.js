
import { sendEvent } from "./transport.js";

const VALID_LEVELS = new Set([
  "DEBUG",
  "INFO",
  "WARN",
  "ERROR",
  "FATAL",
]);

const optionalString = (value, fieldName) => {
  if (value === undefined || value === null) {
    return null;
  }

  if (typeof value !== "string") {
    throw new Error(
      `SentinelOps: ${fieldName} must be a string when provided.`
    );
  }

  return value;
};

class Logger {
  log(level, message, options = {}) {
    if (typeof level !== "string" || !VALID_LEVELS.has(level)) {
      throw new Error(`SentinelOps: Invalid log level "${level}".`);
    }

    if (typeof message !== "string" || !message.trim()) {
      throw new Error(
        "SentinelOps: Log message must be a non-empty string."
      );
    }

    if (!options || typeof options !== "object" || Array.isArray(options)) {
      throw new Error("SentinelOps: Log options must be an object.");
    }

    if (
      options.request !== undefined &&
      options.request !== null &&
      (typeof options.request !== "object" || Array.isArray(options.request))
    ) {
      throw new Error(
        "SentinelOps: request must be an object when provided."
      );
    }

    const event = {
      level,
      message: message.trim(),
      errorType: optionalString(options.errorType, "errorType"),
      stackTrace: optionalString(options.stackTrace, "stackTrace"),
      source: optionalString(options.source, "source"),
      request: options.request ?? null,
      timestamp: new Date().toISOString(),
    };

    const deliveryPromise = sendEvent(event);

    // Mark ignored delivery failures as handled.
    // The original promise still rejects if the caller awaits it.
    deliveryPromise.catch(() => {});

    return deliveryPromise;
  }

  debug(message, options = {}) {
    return this.log("DEBUG", message, options);
  }

  info(message, options = {}) {
    return this.log("INFO", message, options);
  }

  warn(message, options = {}) {
    return this.log("WARN", message, options);
  }

  error(message, options = {}) {
    return this.log("ERROR", message, options);
  }

  fatal(message, options = {}) {
    return this.log("FATAL", message, options);
  }

  captureMessage(message, level = "INFO", options = {}) {
    return this.log(level, message, options);
  }

  captureException(error, options = {}) {
    if (!(error instanceof Error)) {
      throw new Error(
        "SentinelOps: captureException expects an Error object."
      );
    }

    return this.log(
      "ERROR",
      error.message || error.name || "Unknown error",
      {
        ...options,
        errorType: error.name || "Error",
        stackTrace: error.stack || null,
      }
    );
  }
}

const logger = new Logger();

export default logger;
