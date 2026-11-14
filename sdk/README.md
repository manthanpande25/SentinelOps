# SentinelOps Node.js SDK

Official Node.js SDK for sending application logs and captured exceptions to [SentinelOps](https://sentinelops.com).

Monitor your Node.js applications, capture errors, and track application activity directly from your SentinelOps dashboard.

## Requirements

- Node.js 18 or newer
- A SentinelOps account
- A Node.js integration with a private integration API key

## Installation

Install the SDK using npm:

```bash
npm install sentinelops
```

## Quick Start

### 1. Configure environment variables

Set your SentinelOps integration credentials using environment variables.

PowerShell:

```powershell
$env:SENTINELOPS_API_KEY="your-integration-key"
$env:SENTINELOPS_ENDPOINT="https://your-sentinelops-server.com/api/v1/logs/ingest"
```

For local development, you can use your local backend endpoint:

```powershell
$env:SENTINELOPS_ENDPOINT="http://localhost:5000/api/v1/logs/ingest"
```

### 2. Initialize SentinelOps

Create or update your application's entry file:

```js
import SentinelOps from "sentinelops";

SentinelOps.init({
  apiKey: process.env.SENTINELOPS_API_KEY,
  endpoint: process.env.SENTINELOPS_ENDPOINT,

  onError: (error, details) => {
    console.error("SentinelOps delivery failure:", error.message, details);
  },
});

// Send application logs
await SentinelOps.logger.info("Application started");

await SentinelOps.logger.warn("High memory usage detected", {
  source: "server",
});

// Capture exceptions
try {
  await performWork();
} catch (error) {
  await SentinelOps.captureException(error, {
    source: "payment-service",
  });
}

// Send pending logs
await SentinelOps.flush();

// View SDK delivery statistics
console.log(SentinelOps.getStats());

// Gracefully shut down the SDK
await SentinelOps.shutdown();
```

Replace `performWork()` with your application's actual function.

## API Reference

### Initialization

```js
SentinelOps.init({
  apiKey: "your-integration-key",
  endpoint: "https://your-server.com/api/v1/logs/ingest",
  onError: (error, details) => {},
});
```

Both `apiKey` and `endpoint` are required.

### Logging

```js
await SentinelOps.logger.debug("Debug message");
await SentinelOps.logger.info("Application started");
await SentinelOps.logger.warn("Warning message");
await SentinelOps.logger.error("Something went wrong");
await SentinelOps.logger.fatal("Critical application failure");
```

Optional log information:

```js
await SentinelOps.logger.error("Payment failed", {
  source: "payment-service",
  errorType: "PaymentError",
});
```

### Exception Capture

```js
try {
  // Your application logic
} catch (error) {
  await SentinelOps.captureException(error);
}
```

### Capture a Custom Message

```js
await SentinelOps.captureMessage(
  "Database connection is unstable",
  "WARN",
  { source: "database" }
);
```

### Automatic Exception Capture

Enable automatic capture of unhandled promise rejections and uncaught exceptions:

```js
SentinelOps.enableAutoCapture();
```

Disable automatic capture:

```js
SentinelOps.disableAutoCapture();
```

Automatic capture is best-effort. In particular, Node.js may terminate the process before asynchronous exception delivery finishes.

### Flush and Shutdown

```js
await SentinelOps.flush();
await SentinelOps.shutdown();
```

Use `flush()` to send queued logs and `shutdown()` to disable automatic capture and flush pending logs before your application exits.

### Delivery Statistics

```js
console.log(SentinelOps.getStats());
```

Returns delivery statistics, including:

- `logsSent`
- `logsDropped`
- `batchesSent`
- `batchesFailed`

## Delivery Behavior

- Logs are sent in batches of up to 20.
- Partial batches are flushed after five seconds.
- Network failures, HTTP 408, HTTP 429, and HTTP 5xx responses are retried.
- Up to three retries are performed after the initial attempt.
- Exponential backoff is used between retries.
- After retries are exhausted, the batch is dropped and the configured `onError` callback is invoked.
- Logs are stored in an in-memory queue and do not survive process termination.
- Duplicate ingestion is possible if the server accepts a batch but its response is lost.

Exactly-once delivery is not guaranteed.

## Environment and Ownership

SentinelOps resolves application, service, integration, and environment ownership on the backend using the integration credential.

The SDK does not accept ownership identifiers or environment overrides from the client.

Each integration credential is associated with its configured environment in SentinelOps.

## Security

- Never expose private integration credentials in browser code.
- Never commit API keys to public repositories.
- Store credentials in environment variables or a secure secrets manager.
- Rotate credentials that have been exposed or committed.
- This SDK is intended for trusted Node.js server environments.

Do not use private integration credentials in frontend applications or client-side bundles.

## License

MIT