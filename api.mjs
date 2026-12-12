// API client for the assets Edge Function. Endpoints per DEPLOY-PLAN.md
// section 3: GET /api/inventory, POST /api/submit, plus the shared
// Standard 5 contract (GET /api/app-status, POST /api/app-reports).

function apiBase() {
  if (typeof window !== "undefined") {
    const q = new URLSearchParams(window.location.search).get("api");
    if (q) return q.replace(/\/$/, "");
    if (window.ASSETS_CONFIG && window.ASSETS_CONFIG.apiBase)
      return window.ASSETS_CONFIG.apiBase.replace(/\/$/, "");
  }
  return "";
}

async function request(path, opts) {
  const res = await fetch(apiBase() + path, {
    headers: { "Content-Type": "application/json" },
    ...opts,
  });
  let body = null;
  try {
    body = await res.json();
  } catch {
    body = null;
  }
  if (!res.ok) {
    const err = new Error("api_" + res.status);
    err.status = res.status;
    err.body = body;
    throw err;
  }
  return body;
}

export function getAppStatus() {
  return request("/api/app-status", { method: "GET" });
}

export function getInventory() {
  return request("/api/inventory", { method: "GET" });
}

export function submitFunnel(payload) {
  return request("/api/submit", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function submitReport(report) {
  return request("/api/app-reports", {
    method: "POST",
    body: JSON.stringify(report),
  });
}
