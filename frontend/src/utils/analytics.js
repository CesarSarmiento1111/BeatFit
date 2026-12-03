const STORAGE_KEY = "fitbeat_analytics_v1";
const VISITOR_KEY = "fitbeat_analytics_visitor";

export function getAnalyticsVisitorId() {
  try {
    let id = localStorage.getItem(VISITOR_KEY);
    if (!id) {
      id = globalThis.crypto?.randomUUID?.() || `visitor-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      localStorage.setItem(VISITOR_KEY, id);
    }
    return id;
  } catch { return "visitor-local"; }
}

function readStore() {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    return {
      events: Array.isArray(value.events) ? value.events : [],
      sessions: Array.isArray(value.sessions) ? value.sessions : []
    };
  } catch {
    return { events: [], sessions: [] };
  }
}

function writeStore(store) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(store)); } catch { /* Analytics should never block the app. */ }
}

export function recordAnalyticsEvent(event) {
  const store = readStore();
  store.events.push({ ...event, at: new Date().toISOString() });
  store.events = store.events.slice(-10000);
  writeStore(store);
}

export function recordAnalyticsSession(session) {
  const store = readStore();
  store.sessions.push({ ...session, id: `visit-${store.sessions.length + 1}`, endedAt: new Date().toISOString() });
  store.sessions = store.sessions.slice(-2000);
  writeStore(store);
}

export function readAnalytics() { return readStore(); }

export function clearAnalytics() {
  try { localStorage.removeItem(STORAGE_KEY); } catch { /* Ignore unavailable storage. */ }
}
