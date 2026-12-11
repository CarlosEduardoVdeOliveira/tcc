const NETWORK_ERROR_CODES = new Set([
  "ERR_NETWORK",
  "ECONNABORTED",
  "ETIMEDOUT",
  "ECONNREFUSED",
  "ENETUNREACH",
  "EHOSTUNREACH",
]);

export function isTransientNetworkError(error) {
  if (!error || error.response) return false;
  if (NETWORK_ERROR_CODES.has(error.code)) return true;
  return /network error|network request failed|timeout|timed out|connection refused/i.test(
    error.message || ""
  );
}
