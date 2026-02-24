import axios from 'axios';

// GOOD: Axios instance with base configuration
// - baseURL from environment variable (defaults to localhost)
// - 10 second timeout to prevent hanging requests
// - Content-Type header for JSON requests
const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// GOOD: Request interceptor to add correlation ID
// - Generates UUID for each request
// - X-Request-ID header allows tracing requests across services
apiClient.interceptors.request.use((config) => {
  config.headers['X-Request-ID'] = crypto.randomUUID();
  return config;
});

// GOOD: Response interceptor to extract error from envelope and preserve retryability
// Backend returns errors in format: { error: { code, message, details, retryable }, requestId }
// This interceptor:
// 1. Extracts the error message from the envelope
// 2. Preserves retryability metadata (infrastructure errors can be retried)
// 3. Creates enhanced Error with code, retryable, and details properties
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    // Extract error data from response envelope
    const errorData = error.response?.data?.error;
    const message = errorData?.message || 'An error occurred';
    const retryable = errorData?.retryable || false;
    const code = errorData?.code || 'UNKNOWN_ERROR';

    // Create enhanced error with retryability metadata
    const enhancedError = new Error(message);
    (enhancedError as any).code = code;
    (enhancedError as any).retryable = retryable;
    (enhancedError as any).details = errorData?.details;

    // EXTENSION: Could implement automatic retry logic for retryable errors
    // if (retryable && config.retryCount < 3) {
    //   config.retryCount = (config.retryCount || 0) + 1;
    //   return retryWithBackoff(config);
    // }

    return Promise.reject(enhancedError);
  }
);

export default apiClient;

// BAD: No interceptors, no error extraction
// export default axios.create({ baseURL: 'http://localhost:3000' });

// BAD: No request ID correlation
// Client errors can't be traced back to server logs

// BAD: No retryability metadata
// Client doesn't know if error is transient (retry) or permanent (don't retry)
