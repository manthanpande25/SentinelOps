
import SentinelOps from "sentinelops";

const { SENTINELOPS_API_KEY, SENTINELOPS_ENDPOINT } = process.env;

if (!SENTINELOPS_API_KEY || !SENTINELOPS_ENDPOINT) {
  throw new Error(
    "Set SENTINELOPS_API_KEY and SENTINELOPS_ENDPOINT before running."
  );
}

SentinelOps.init({
  apiKey: SENTINELOPS_API_KEY,
  endpoint: SENTINELOPS_ENDPOINT,

  onError: (error, details) => {
    console.error("SentinelOps delivery issue:", error.message, details);
  },
});

SentinelOps.enableAutoCapture();

try {
  await SentinelOps.logger.info(
    "SentinelOps SDK connection test successful",
    { source: "demo.js" }
  );

  await SentinelOps.captureException(
    new Error("Example captured exception"),
    { source: "demo.js" }
  );

  await SentinelOps.flush();

  console.log("SDK statistics:", SentinelOps.getStats());
} finally {
  await SentinelOps.shutdown();
}
