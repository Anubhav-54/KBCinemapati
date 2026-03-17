function resolveServerUrl() {
  // If deployed as a single website (server + client same origin), use same-origin by default.
  if (import.meta.env.PROD && typeof window !== "undefined") return window.location.origin;
  return import.meta.env.VITE_SERVER_URL || "http://localhost:5174";
}

export const SERVER_URL = resolveServerUrl();

export async function fetchJoinQr(baseUrl, questionId) {
  const url = new URL("/api/join-qr", SERVER_URL);
  if (baseUrl) url.searchParams.set("baseUrl", baseUrl);
  if (questionId) url.searchParams.set("questionId", questionId);
  const res = await fetch(url.toString());
  if (!res.ok) throw new Error(`QR request failed (${res.status})`);
  return await res.json();
}

