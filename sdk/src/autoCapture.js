
import logger from "./logger.js";
import { flush } from "./transport.js";

let enabled = false;
let rejectionHandler = null;
let exceptionHandler = null;

const reportCaptureFailure = (error) => {
  console.error(
    "SentinelOps automatic capture failed:",
    error.message
  );
};

export const enableAutoCapture = () => {
  if (
    typeof process === "undefined" ||
    typeof process.on !== "function"
  ) {
    throw new Error(
      "SentinelOps: Automatic capture is only available in Node.js."
    );
  }

  if (enabled) return;

  rejectionHandler = (reason) => {
    const error =
      reason instanceof Error
        ? reason
        : new Error(String(reason));

    logger.captureException(error, {
      source: "unhandledRejection",
    }).catch(reportCaptureFailure);
  };

  // Node.js retains its normal uncaught-exception exit behavior.
  exceptionHandler = (error) => {
    logger.captureException(error, {
      source: "uncaughtException",
    })
      .then(() => flush())
      .catch(reportCaptureFailure);
  };

  process.on("unhandledRejection", rejectionHandler);
  process.on("uncaughtExceptionMonitor", exceptionHandler);

  enabled = true;
};

export const disableAutoCapture = () => {
  if (!enabled) return;

  process.off("unhandledRejection", rejectionHandler);
  process.off("uncaughtExceptionMonitor", exceptionHandler);

  rejectionHandler = null;
  exceptionHandler = null;

  enabled = false;
};
