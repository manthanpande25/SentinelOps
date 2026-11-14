
import { init, isInitialized } from "./client.js";
import logger from "./logger.js";

import {
  enableAutoCapture,
  disableAutoCapture,
} from "./autoCapture.js";

import {
  flush,
  stopTransport,
  getStats,
} from "./transport.js";

const shutdown = async () => {
  disableAutoCapture();
  await stopTransport();
};

const SentinelOps = {
  init,
  logger,

  captureMessage: (...args) =>
    logger.captureMessage(...args),

  captureException: (...args) =>
    logger.captureException(...args),

  enableAutoCapture,
  disableAutoCapture,

  flush,
  shutdown,
  getStats,

  isInitialized,
};

export {
  init,
  logger,
  isInitialized,
  enableAutoCapture,
  disableAutoCapture,
  flush,
  shutdown,
  getStats,
};

export const captureMessage = SentinelOps.captureMessage;
export const captureException = SentinelOps.captureException;

export default SentinelOps;
