
import SentinelOps from "../src/index.js";

SentinelOps.init({
  apiKey: "sop_sec_d7db739d181e8904_0ce22a40d8e808b0dd87877fddee21bfac676dc18b1dd764176c7729188a4bd3",
  endpoint: "http://localhost:5000/api/v1/logs/ingest",
});

console.log("Initialized:", SentinelOps.isInitialized());

await SentinelOps.logger.info("First SDK test");

await SentinelOps.shutdown();

console.log("After shutdown:", SentinelOps.isInitialized());

// Test reinitialization
SentinelOps.init({
  apiKey: "sop_sec_d7db739d181e8904_0ce22a40d8e808b0dd87877fddee21bfac676dc18b1dd764176c7729188a4bd3",
  endpoint: "http://localhost:5000/api/v1/logs/ingest",
});

console.log("Reinitialized:", SentinelOps.isInitialized());

await SentinelOps.shutdown();
