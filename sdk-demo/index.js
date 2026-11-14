import SentinelOps from "sentinelops";

SentinelOps.init({
  apiKey: process.env.SENTINELOPS_API_KEY,
  endpoint: "http://localhost:5000/api/v1/logs/ingest",

  onError: (error, details) => {
    console.log("\nCustom error callback triggered!");
    console.log("Error:", error.message);
    console.log("Type:", details.type);
    console.log("Dropped logs:", details.droppedLogs);
  }
});

async function main() {
  console.log("Starting failure callback test...");

  try {
    await Promise.all([
      SentinelOps.logger.error("Callback test error 1"),
      SentinelOps.logger.error("Callback test error 2"),
      SentinelOps.logger.error("Callback test error 3")
    ]);
  } catch (error) {
    console.log("Expected failure:", error.message);
  }

  await SentinelOps.shutdown();
  console.log("Test completed.");
  console.log("\nSDK Statistics:");
console.log(SentinelOps.getStats());
}

main().catch(console.error);