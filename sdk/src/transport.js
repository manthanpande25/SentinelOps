
import { getClientConfig } from "./client.js";

const BATCH_SIZE = 20;
const FLUSH_INTERVAL = 5000;
const MAX_QUEUE_SIZE = 1000;
const MAX_RETRIES = 3;
const REQUEST_TIMEOUT = 10000;

const stats = {
  logsSent: 0,
  logsDropped: 0,
  batchesSent: 0,
  batchesFailed: 0,
};

const queue = [];

let flushTimer = null;
let flushPromise = null;
let isShutdown = false;

const delay = (ms) =>
  new Promise((resolve) => setTimeout(resolve, ms));

const isRetryableNetworkError = (error) =>
  error?.name === "AbortError" ||
  error?.name === "TimeoutError" ||
  error?.name === "TypeError";

const sendBatch = async (events) => {
  const config = getClientConfig();

  const payload = {
    logs: events.map((event) => ({
      ...event.data,
      metadata: { ...config.metadata },
    })),
  };

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt += 1) {
    try {
      const response = await fetch(`${config.endpoint}/batch`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": config.apiKey,
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT),
      });

      if (!response.ok) {
        const error = new Error(
          `SentinelOps: Batch request failed (${response.status}).`
        );

        const retryable =
          response.status === 408 ||
          response.status === 429 ||
          response.status >= 500;

        if (!retryable || attempt === MAX_RETRIES) {
          throw error;
        }
      } else {
        let result = {};

        try {
          result = await response.json();
        } catch {
          // Empty or non-JSON success responses are supported.
        }

        const results = Array.isArray(result?.results)
          ? result.results
          : [];

        stats.logsSent += events.length;
        stats.batchesSent += 1;

        events.forEach((event, index) => {
          event.resolve(results[index] ?? result ?? {});
        });

        return;
      }
    } catch (error) {
      const retryable =
        isRetryableNetworkError(error) ||
        error.message?.includes("Batch request failed (408)") ||
        error.message?.includes("Batch request failed (429)") ||
        /Batch request failed \(5\d\d\)/.test(error.message || "");

      if (!retryable || attempt === MAX_RETRIES) {
        throw error;
      }
    }

    await delay(500 * (2 ** attempt));
  }
};

const reportDeliveryFailure = (error, batch) => {
  stats.batchesFailed += 1;
  stats.logsDropped += batch.length;

  batch.forEach((event) => event.reject(error));

  let config;

  try {
    config = getClientConfig();
  } catch {
    config = null;
  }

  if (config?.onError) {
    try {
      config.onError(error, {
        type: "delivery_failure",
        droppedLogs: batch.length,
        totalDroppedLogs: stats.logsDropped,
      });
    } catch (callbackError) {
      console.error(
        "SentinelOps onError callback failed:",
        callbackError.message
      );
    }
  }

  console.error("SentinelOps batch failed:", error.message);
};

const clearFlushTimer = () => {
  if (flushTimer) {
    clearTimeout(flushTimer);
    flushTimer = null;
  }
};

const scheduleFlush = () => {
  if (flushTimer || isShutdown || queue.length === 0) return;

  flushTimer = setTimeout(() => {
    flushTimer = null;
    void flushQueue();
  }, FLUSH_INTERVAL);
};

const flushQueue = () => {
  if (flushPromise) {
    return flushPromise;
  }

  if (queue.length === 0) {
    return Promise.resolve();
  }

  flushPromise = (async () => {
    while (queue.length > 0) {
      const batch = queue.splice(0, BATCH_SIZE);

      try {
        await sendBatch(batch);
      } catch (error) {
        reportDeliveryFailure(error, batch);
      }
    }
  })().finally(() => {
    flushPromise = null;

    if (queue.length > 0 && !isShutdown) {
      scheduleFlush();
    }
  });

  return flushPromise;
};


export const startTransport = () => {
  if (queue.length > 0 || flushPromise) {
    throw new Error(
      "SentinelOps: Cannot restart transport while logs are pending."
    );
  }

  isShutdown = false;
};


export const sendEvent = (event) => {
  if (isShutdown) {
    return Promise.reject(
      new Error(
        "SentinelOps: SDK has been shut down and cannot accept new logs."
      )
    );
  }

  getClientConfig();

  if (queue.length >= MAX_QUEUE_SIZE) {
    return Promise.reject(
      new Error("SentinelOps: Log queue is full.")
    );
  }

  const promise = new Promise((resolve, reject) => {
    queue.push({
      data: event,
      resolve,
      reject,
    });
  });

  if (queue.length >= BATCH_SIZE) {
    clearFlushTimer();
    void flushQueue();
  } else {
    scheduleFlush();
  }

  return promise;
};

export const flush = async () => {
  clearFlushTimer();

  while (queue.length > 0 || flushPromise) {
    if (flushPromise) {
      await flushPromise;
    } else if (queue.length > 0) {
      await flushQueue();
    }
  }
};

export const stopTransport = async () => {
  isShutdown = true;
  clearFlushTimer();

  await flush();
};

export const getStats = () => ({
  ...stats,
});


export const resetTransport = () => {
  if (flushPromise || queue.length > 0) {
    throw new Error(
      "SentinelOps: Cannot reinitialize while previous logs are pending."
    );
  }

  clearFlushTimer();
  isShutdown = false;
};
