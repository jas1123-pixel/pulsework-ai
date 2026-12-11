const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1"]);

export function resolveApiUrl(configuredUrl, loc = window.location, isDev = import.meta.env.DEV) {
  const defaultApiUrl = `${loc.protocol}//${loc.hostname}:5050/api`;
  const rawUrl = (configuredUrl || defaultApiUrl).replace(/\/+$/, "");
  const normalizedUrl = /\/api$/i.test(rawUrl) ? rawUrl : `${rawUrl}/api`;

  try {
    const parsed = new URL(normalizedUrl);
    if (isDev && LOOPBACK_HOSTS.has(parsed.hostname) && (parsed.port || "80") === "5050") {
      return "/api";
    }
    if (LOOPBACK_HOSTS.has(loc.hostname) && LOOPBACK_HOSTS.has(parsed.hostname)) {
      parsed.hostname = loc.hostname;
      return parsed.toString().replace(/\/+$/, "");
    }
  } catch {
    // Keep relative or non-standard URLs as-is.
  }

  return normalizedUrl;
}

export const API_URL = resolveApiUrl(import.meta.env.VITE_API_URL);
const SESSION_KEY = "pulsework-session";

export const getApiUrl = (path) => `${API_URL}${path}`;

export function getSession() {
  const saved = localStorage.getItem(SESSION_KEY);
  if (!saved) return null;

  try {
    const session = JSON.parse(saved);
    if (!session?.user) return null;
    if (session.token) {
      const cleanSession = { user: session.user, csrfToken: session.csrfToken };
      localStorage.setItem(SESSION_KEY, JSON.stringify(cleanSession));
      return cleanSession;
    }
    return session;
  } catch {
    localStorage.removeItem(SESSION_KEY);
    return null;
  }
}

export function saveSession(session) {
  localStorage.setItem(
    SESSION_KEY,
    JSON.stringify({
      user: session.user,
      csrfToken: session.csrfToken,
    })
  );
}

export function clearSession() {
  localStorage.removeItem(SESSION_KEY);
}

export async function apiRequest(path, { auth = true, ...options } = {}) {
  const headers = new Headers(options.headers);
  if (options.body && !(options.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const method = (options.method || "GET").toUpperCase();
  if (["POST", "PUT", "PATCH", "DELETE"].includes(method)) {
    const session = getSession();

    if (session?.csrfToken) {
      headers.set("x-csrf-token", session.csrfToken);
    }
  }

  let response;
  try {
    response = await fetch(`${API_URL}${path}`, { ...options, headers, credentials: "include" });
  } catch {
    throw new Error("Cannot reach the PulseWork API. Check that the backend is running.");
  }

  let body;
  try {
    body = await response.json();
  } catch {
    body = null;
  }

  if (!response.ok) {
    if (response.status === 401 && auth) {
      clearSession();
      window.dispatchEvent(new Event("pulsework:session-expired"));
    }
    const fieldErrors = body?.errors ? Object.values(body.errors).join(" ") : "";
    throw new Error(fieldErrors || body?.message || `API request failed (${response.status})`);
  }

  return body;
}
