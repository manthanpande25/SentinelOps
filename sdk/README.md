
# SentinelOps Node.js SDK

Official Node.js SDK for application monitoring, log ingestion and exception tracking with [SentinelOps](https://sentinelops.com).

Monitor your Node.js applications, capture errors, and send structured application logs directly to your SentinelOps dashboard.

## Features

- Structured application logging
- Five log levels: DEBUG, INFO, WARN, ERROR and FATAL
- Manual exception capture
- Custom message capture
- Automatic capture of unhandled promise rejections and uncaught exceptions
- Batched log ingestion
- Automatic retries for temporary delivery failures
- Configurable delivery error callback
- Delivery statistics
- Graceful shutdown and flushing

## Requirements

- Node.js 18 or newer
- A SentinelOps account
- A registered Node.js integration
- An active integration private API key

## Installation

Install using npm:

```bash
npm install sentinelops
```

## Quick Start

### 1. Configure environment variables

PowerShell:

```powershell
$env:SENTINELOPS_API_KEY="your-integration-private-key"
$env:SENTINELOPS_ENDPOINT="http://localhost:5000/api/v1/logs/ingest"
```

For production, use your deployed SentinelOps backend endpoint.

### 2. Initialize the SDK

Create `index.js`:

```javascript
import SentinelOps from "sentinelops";

SentinelOps.init({
  apiKey: process.env.SENTINELOPS_API_KEY,
  endpoint: process.env.SENTINELOPS_ENDPOINT,

  onError: (error, details) => {
    console.error(
      "SentinelOps delivery failure:",
      error.message,
      details
    );
  },
});

// Send a log
await SentinelOps.logger.info("Application started");

// Capture an exception
try {
  await performWork();
} catch (error) {
  await SentinelOps.captureException(error, {
    source: "application",
  });
}

// Send pending logs
await SentinelOps.flush();

// View delivery statistics
console.log(SentinelOps.getStats());

// Gracefully shut down
await SentinelOps.shutdown();
```

Replace `performWork()` with your application's actual function.

## Configuration

```javascript
SentinelOps.init({
  apiKey: "your-integration-private-key",
  endpoint: "https://your-server.com/api/v1/logs/ingest",

  onError: (error, details) => {
    console.error(error.message, details);
  },
});
```

| Option | Required | Description |
|---|---|---|
| `apiKey` | Yes | Integration private API key |
| `endpoint` | Yes | Backend log ingestion endpoint |
| `onError` | No | Callback for delivery failures |

The SDK must be initialized before logging.

## Logging

SentinelOps supports five logging levels:

```javascript
await SentinelOps.logger.debug("Debug message");

await SentinelOps.logger.info("Application started");

await SentinelOps.logger.warn("High memory usage detected");

await SentinelOps.logger.error("Database connection failed");

await SentinelOps.logger.fatal("Critical application failure");
```

### Additional log information

```javascript
await SentinelOps.logger.error("Payment failed", {
  source: "payment-service",
  errorType: "PaymentError",
});
```

Supported optional fields:

- `source`
- `errorType`
- `stackTrace`
- `request`

A timestamp is generated automatically.

## Capture Exceptions

Capture application exceptions manually:

```javascript
try {
  await performPayment();
} catch (error) {
  await SentinelOps.captureException(error, {
    source: "payment-service",
  });
}
```

The SDK records the error message, error type and stack trace.

## Capture Custom Messages

```javascript
await SentinelOps.captureMessage(
  "Database connection is unstable",
  "WARN",
  {
    source: "database",
  }
);
```

Supported levels:

- DEBUG
- INFO
- WARN
- ERROR
- FATAL

## Automatic Exception Capture

Enable automatic capture:

```javascript
SentinelOps.enableAutoCapture();
```

The SDK listens for:

- Unhandled promise rejections
- Uncaught exceptions through Node.js's `uncaughtExceptionMonitor` event

Disable automatic capture:

```javascript
SentinelOps.disableAutoCapture();
```

**Important:** Automatic exception delivery is best-effort. Node.js may terminate before asynchronous log delivery finishes. The SDK does not prevent the normal uncaught-exception termination behavior.

## Batch Delivery

The SDK uses an in-memory queue and batch transport.

Default behavior:

| Setting | Value |
|---|---|
| Batch size | 20 logs |
| Flush interval | 5 seconds |
| Maximum queue size | 1,000 logs |
| Request timeout | 10 seconds |
| Maximum retries | 3 retries |
| Retry backoff | Exponential |

The SDK retries network failures and HTTP 408, 429 and 5xx responses.

After retries are exhausted, the failed batch is dropped and the configured `onError` callback is invoked.

Exactly-once delivery is not guaranteed. Logs stored in memory do not survive process termination.

## Flush and Shutdown

Send queued logs immediately:

```javascript
await SentinelOps.flush();
```

Gracefully shut down:

```javascript
await SentinelOps.shutdown();
```

Shutdown disables automatic capture and flushes pending logs.

The SDK can be initialized again after a completed shutdown.

## Delivery Statistics

Retrieve SDK statistics:

```javascript
console.log(SentinelOps.getStats());
```

Available statistics:

| Property | Description |
|---|---|
| `logsSent` | Number of logs successfully sent |
| `logsDropped` | Number of logs dropped |
| `batchesSent` | Number of successful batches |
| `batchesFailed` | Number of failed batches |

## Environment and Ownership

SentinelOps resolves application, service, integration and environment ownership on the backend using the integration credential.

The SDK does not accept ownership identifiers or environment overrides from the client.

Each integration credential is associated with its configured environment in SentinelOps.

## Security

- Never expose private integration credentials in browser code.
- Never commit API keys to public repositories.
- Store credentials in environment variables or a secure secrets manager.
- Rotate credentials that have been exposed.
- Use HTTPS for production endpoints.
- This SDK is intended for trusted Node.js server environments.

Do not use private integration credentials in frontend applications or client-side bundles.

## Development

Run automated tests:

```bash
npm test
```

Run tests in watch mode:

```bash
npm run test:watch
```

The test suite uses mocked HTTP responses and does not require a running SentinelOps backend.

## License

MIT
