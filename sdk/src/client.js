
let clientConfig = null;

export const init = (options = {}) => {
  if (clientConfig) {
    throw new Error(
      "SentinelOps: SDK is already initialized. Call shutdown() before initializing again."
    );
  }

  if (!options || typeof options !== "object" || Array.isArray(options)) {
    throw new Error("SentinelOps: init() expects an options object.");
  }

  const { apiKey, endpoint, onError } = options;

  if (typeof apiKey !== "string" || !apiKey.trim()) {
    throw new Error("SentinelOps: A valid integration API key is required.");
  }

  if (typeof endpoint !== "string" || !endpoint.trim()) {
    throw new Error("SentinelOps: An explicit API endpoint is required.");
  }

  if (onError !== undefined && typeof onError !== "function") {
    throw new Error("SentinelOps: onError must be a function.");
  }

  let parsedEndpoint;

  try {
    parsedEndpoint = new URL(endpoint);
  } catch {
    throw new Error("SentinelOps: Invalid API endpoint.");
  }

  if (!["http:", "https:"].includes(parsedEndpoint.protocol)) {
    throw new Error("SentinelOps: Endpoint must use HTTP or HTTPS.");
  }

  if (parsedEndpoint.username || parsedEndpoint.password) {
    throw new Error(
      "SentinelOps: Credentials must not be embedded in the endpoint URL."
    );
  }

  clientConfig = Object.freeze({
    apiKey: apiKey.trim(),
    endpoint: parsedEndpoint.toString().replace(/\/$/, ""),
    onError: onError || null,

    metadata: Object.freeze({
      sdkName: "sentinelops-node",
      sdkVersion: "1.0.0",
      runtime: "node",
      runtimeVersion: process.version,
    }),
  });
};

export const getClientConfig = () => {
  if (!clientConfig) {
    throw new Error(
      "SentinelOps: SDK is not initialized. Call init() first."
    );
  }

  return clientConfig;
};

export const isInitialized = () => clientConfig !== null;

export const clearClientConfig = () => {
  clientConfig = null;
};
