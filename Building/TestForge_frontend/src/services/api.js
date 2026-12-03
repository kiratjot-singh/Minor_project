export const API_BASE = 'http://localhost:8000';

async function fetchJson(path, options) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    throw new Error(`API error ${res.status}`);
  }
  return res.json();
}

export const api = {
  async getTests() {
    return await fetchJson('/api/tests');
  },
  async getTest(id) {
    return await fetchJson(`/api/tests/${id}`);
  },
  async createTest(payload) {
    return await fetchJson('/api/tests', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  async startRun(testId, headless = true) {
    return await fetchJson('/api/runs', {
      method: 'POST',
      body: JSON.stringify({ testId, headless }),
    });
  },
  async getTestRuns() {
    return await fetchJson('/api/runs');
  },
  async getTestRun(id) {
    return await fetchJson(`/api/runs/${id}`);
  },
  async getHistory() {
    return await fetchJson('/api/reports');
  },
  async getReports() {
    return await fetchJson('/api/reports');
  },
  async getReport(id) {
    return await fetchJson(`/api/reports/${id}`);
  },
  async getSteps() {
    return [];
  },
};
