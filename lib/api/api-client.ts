// lib/api/api-client.ts
// Shared API client utilities

export const DEFAULT_TIMEOUT = 45000; // 45 seconds

/**
 * Fetch with a timeout using AbortController. A caller that passes its own
 * `signal` can cancel as well (the assistant's Stop button): that rejects with
 * the browser's AbortError, while running out of time rejects with
 * "Request timeout".
 */
export async function fetchWithTimeout(
  resource: RequestInfo | URL,
  options: RequestInit & { timeout?: number } = {}
) {
  const { timeout = DEFAULT_TIMEOUT, signal: callerSignal } = options;

  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeout);
  const cancel = () => controller.abort();
  if (callerSignal?.aborted) cancel();
  callerSignal?.addEventListener("abort", cancel);

  try {
    return await fetch(resource, {
      ...options,
      signal: controller.signal,
    });
  } catch (error: any) {
    if (error.name === "AbortError" && !callerSignal?.aborted) {
      throw new Error("Request timeout");
    }
    throw error;
  } finally {
    clearTimeout(id);
    callerSignal?.removeEventListener("abort", cancel);
  }
}
