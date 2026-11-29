
import test, { afterEach } from "node:test";
import assert from "node:assert/strict";

import SentinelOps from "../src/index.js";

const originalFetch = globalThis.fetch;
const originalConsoleError = console.error;

afterEach(async () => {
  globalThis.fetch = originalFetch;
  console.error = originalConsoleError;

  if (SentinelOps.isInitialized()) {
    await SentinelOps.shutdown();
  }
});

const initializeSDK = (options = {}) => {
  SentinelOps.init({
    apiKey:
      "sop_sec_testprefix_abcdefghijklmnopqrstuvwxyz1234567890123456789012345678",
    endpoint: "http://localhost:5000/api/v1/logs/ingest",
    ...options,
  });
};

const mockSuccess = () => {
  let requests = [];

  globalThis.fetch = async (url, options) => {
    requests.push({
      url,
      options,
      payload: JSON.parse(options.body),
    });

    const logs = JSON.parse(options.body).logs;

    return new Response(
      JSON.stringify({
        success: true,
        count: logs.length,
        results: logs.map(() => ({
          logId: "test-log-id",
          incidentId: null,
        })),
      }),
      {
        status: 200,
        headers: {
          "Content-Type": "application/json",
        },
      }
    );
  };

  return requests;
};

test("1. SDK initialization validation", () => {
  assert.equal(SentinelOps.isInitialized(), false);

  assert.throws(
    () => SentinelOps.init({}),
    /valid integration API key/
  );

  assert.throws(
    () => SentinelOps.init({
      apiKey: "test-key",
    }),
    /explicit API endpoint/
  );

  assert.throws(
    () => SentinelOps.init({
      apiKey: "test-key",
      endpoint: "invalid-url",
    }),
    /Invalid API endpoint/
  );

  initializeSDK();

  assert.equal(SentinelOps.isInitialized(), true);
});

test("2. Logger methods and payload metadata", async () => {
  const requests = mockSuccess();

  initializeSDK();

  const promises = [
    SentinelOps.logger.debug("Debug test"),
    SentinelOps.logger.info("Info test"),
    SentinelOps.logger.warn("Warning test"),
    SentinelOps.logger.error("Error test"),
    SentinelOps.logger.fatal("Fatal test"),
  ];

  await SentinelOps.flush();
  await Promise.all(promises);

  assert.equal(requests.length, 1);

  const payload = requests[0].payload;

  assert.equal(payload.logs.length, 5);

  assert.deepEqual(
    payload.logs.map((log) => log.level),
    ["DEBUG", "INFO", "WARN", "ERROR", "FATAL"]
  );

  for (const log of payload.logs) {
    assert.equal(log.metadata.sdkName, "sentinelops-node");
    assert.equal(log.metadata.runtime, "node");
    assert.ok(log.timestamp);
  }
});

test("3. Logger input validation", () => {
  initializeSDK();

  assert.throws(
    () => SentinelOps.logger.info(""),
    /non-empty string/
  );

  assert.throws(
    () => SentinelOps.logger.log("INVALID", "Test"),
    /Invalid log level/
  );

  assert.throws(
    () => SentinelOps.logger.info("Test", {
      request: "invalid",
    }),
    /request must be an object/
  );

  assert.throws(
    () => SentinelOps.logger.captureException("Not an error"),
    /expects an Error object/
  );
});

test("4. Exception capture", async () => {
  const requests = mockSuccess();

  initializeSDK();

  const error = new TypeError("Test exception");

  const promise = SentinelOps.captureException(error);

  await SentinelOps.flush();
  await promise;

  const log = requests[0].payload.logs[0];

  assert.equal(log.level, "ERROR");
  assert.equal(log.message, "Test exception");
  assert.equal(log.errorType, "TypeError");
  assert.ok(log.stackTrace);
});

test("5. Retry after server error", async () => {
  initializeSDK();

  let attempts = 0;

  globalThis.fetch = async () => {
    attempts++;

    if (attempts === 1) {
      return new Response("Server error", {
        status: 500,
      });
    }

    return new Response(
      JSON.stringify({
        success: true,
        results: [{ logId: "retry-test" }],
      }),
      {
        status: 200,
        headers: {
          "Content-Type": "application/json",
        },
      }
    );
  };

  const promise = SentinelOps.logger.info("Retry test");

  await SentinelOps.flush();
  await promise;

  assert.equal(attempts, 2);
});

test("6. Authentication failure handling", async () => {
  initializeSDK({
    onError: (error, details) => {
      assert.match(error.message, /401/);
      assert.equal(details.type, "delivery_failure");
      assert.equal(details.droppedLogs, 1);
    },
  });

  let attempts = 0;

  globalThis.fetch = async () => {
    attempts++;

    return new Response("Unauthorized", {
      status: 401,
    });
  };

  console.error = () => {};

  const promise = SentinelOps.logger.info("Authentication test");

  await SentinelOps.flush();

  await assert.rejects(
    promise,
    /Batch request failed \(401\)/
  );

  assert.equal(attempts, 1);
});

test("7. Shutdown and reinitialization", async () => {
  mockSuccess();

  initializeSDK();

  assert.equal(SentinelOps.isInitialized(), true);

  await SentinelOps.shutdown();

  assert.equal(SentinelOps.isInitialized(), false);

  initializeSDK();

  assert.equal(SentinelOps.isInitialized(), true);

  await SentinelOps.shutdown();

  assert.equal(SentinelOps.isInitialized(), false);
});
