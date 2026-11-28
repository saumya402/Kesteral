export async function api(path, options = {}) {
  let res;
  try {
    res = await fetch("/api" + path, {
      credentials: "include",
      headers: { "Content-Type": "application/json", ...options.headers },
      ...options,
      body:
        options.body && typeof options.body !== "string"
          ? JSON.stringify(options.body)
          : options.body,
    });
  } catch (error) {
    if (error?.name === "AbortError") throw error;
    throw new Error(
      "Cannot reach the Kestrel API. Make sure MongoDB and the backend server are running.",
    );
  }
  if (res.status === 204) return null;
  const data = await res.json().catch(() => null);
  if (!data)
    throw new Error(
      `The API returned an invalid response (${res.status}). Check the backend terminal for the startup error.`,
    );
  if (!res.ok) {
    const error = new Error(data.error || "Request failed");
    error.code = data.code;
    error.status = res.status;
    error.retryAt = data.retryAt;
    error.retryAfterSeconds = data.retryAfterSeconds;
    error.partial = data.partial === true;
    error.operation = data.operation;
    error.requestedOutputTokens = data.requestedOutputTokens;
    error.outputTokens = data.outputTokens;
    error.visibleOutputTokens = data.visibleOutputTokens;
    error.reasoningTokens = data.reasoningTokens;
    error.finishReason = data.finishReason;
    error.presentationId = data.presentationId;
    error.diagnosticId = data.diagnosticId;
    error.used = data.used;
    error.limit = data.limit;
    error.resetAt = data.resetAt;
    error.technicalHint = data.technicalHint;
    error.provider = data.provider;
    error.model = data.model;
    error.inputTokens = data.inputTokens;
    error.validationIssues = data.validationIssues;
    throw error;
  }
  return data;
}
