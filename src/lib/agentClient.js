async function request(path, options = {}, timeoutMs = 70_000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(path, {
      ...options,
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        ...(options.headers ?? {}),
      },
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(payload.error || `请求失败（HTTP ${response.status}）`);
    }
    return payload;
  } catch (error) {
    if (error.name === "AbortError") throw new Error("Agent 响应超时，请稍后重试。");
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchAgentHealth() {
  return request("/api/health", { method: "GET" }, 5_000);
}

export async function askAgent({ message, roleId, history }) {
  return request(
    "/api/agent/chat",
    {
      method: "POST",
      body: JSON.stringify({ message, roleId, history }),
    },
    70_000,
  );
}

export async function submitApprovalChange({ approvalId, newDate, reason, idempotencyKey }) {
  return request(
    `/api/approvals/${encodeURIComponent(approvalId)}/submit`,
    {
      method: "POST",
      body: JSON.stringify({ newDate, reason, idempotencyKey }),
    },
    20_000,
  );
}
