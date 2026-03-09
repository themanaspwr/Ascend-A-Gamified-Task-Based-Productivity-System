// storage.js — API persistence layer

const API_BASE = 'http://localhost:8081/api';

export function getToken() {
  return localStorage.getItem('lifeRPG_token');
}

export function setToken(token) {
  localStorage.setItem('lifeRPG_token', token);
}

export function clearToken() {
  localStorage.removeItem('lifeRPG_token');
}

export async function loginUser(username, password) {
  const res = await fetch(`${API_BASE}/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password })
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || 'Login failed');
  }
  const data = await res.json();
  setToken(data.token);
  return data.state; // Pre-fetched state
}

export async function registerUser(username, password) {
  const res = await fetch(`${API_BASE}/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password })
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || 'Registration failed');
  }
  return true;
}

export async function saveState(state) {
  const token = getToken();
  if (!token) return; // Silent fail if not logged in (handled by interceptors usually)

  try {
    await fetch(`${API_BASE}/state`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ state })
    });
  } catch (e) {
    console.error('Failed to sync state to cloud:', e);
  }
}

export async function loadState() {
  const token = getToken();
  if (!token) return null;

  try {
    const res = await fetch(`${API_BASE}/state`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!res.ok) return null; // e.g auth expired
    const data = await res.json();
    return data.state || null;
  } catch (e) {
    console.error('Failed to load state from cloud:', e);
    return null; // Fallback to setup
  }
}

export function logout() {
  clearToken();
  window.location.reload();
}
