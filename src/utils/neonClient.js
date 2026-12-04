import { SESSION_USER_KEY } from '../data/gameConfig';

export function getSavedSessionUser() {
  try {
    return localStorage.getItem(SESSION_USER_KEY) || '';
  } catch {
    return '';
  }
}

export function setSavedSessionUser(username) {
  try {
    if (username) localStorage.setItem(SESSION_USER_KEY, username);
    else localStorage.removeItem(SESSION_USER_KEY);
  } catch {
    // ignore
  }
}

export async function checkNeonHealth() {
  try {
    const res = await fetch('/api/health');
    if (!res.ok) return { ok: false, configured: false };
    return await res.json();
  } catch {
    return { ok: false, configured: false };
  }
}

export async function authNeonUser(action, username, password, initialState = null) {
  const res = await fetch('/api/auth', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, username, password, initialState }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Không thể kết nối Neon');
  }
  return data.user;
}

export async function changeNeonPassword(username, currentPassword, newPassword) {
  const res = await fetch('/api/auth', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      action: 'change_password',
      username,
      password: currentPassword,
      newPassword,
    }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Không thể đổi mật khẩu');
  }
  return data;
}

export async function fetchSaveFromNeon(username) {
  try {
    const res = await fetch(`/api/save?username=${encodeURIComponent(username)}`, { cache: 'no-store' });
    if (!res.ok) return null;
    const data = await res.json();
    if (!data?.ok || !data.gameState) return null;
    return { gameState: data.gameState, updatedAt: Number(data.updatedAt || 0) };
  } catch {
    return null;
  }
}

// Trả về: { status: 'ok', updatedAt } | { status: 'conflict', latest } | { status: 'error' }
export async function syncSaveToNeon(username, gameState, baseUpdatedAt) {
  if (!username) return { status: 'error' };
  try {
    const res = await fetch('/api/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, gameState, baseUpdatedAt }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.status === 409 && data?.latest?.gameState) {
      return { status: 'conflict', latest: data.latest };
    }
    if (!res.ok || !data?.ok) return { status: 'error' };
    return { status: 'ok', updatedAt: Number(data.updatedAt || 0) };
  } catch {
    return { status: 'error' };
  }
}

export async function fetchLeaderboardFromNeon() {
  try {
    const res = await fetch('/api/leaderboard');
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data.entries) ? data.entries : [];
  } catch {
    return [];
  }
}

export async function syncCasinoRoom(payload = null) {
  try {
    const res = await fetch('/api/casino', {
      method: payload ? 'POST' : 'GET',
      headers: payload ? { 'Content-Type': 'application/json' } : undefined,
      body: payload ? JSON.stringify(payload) : undefined,
    });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data.players) ? data.players : [];
  } catch {
    return [];
  }
}

export async function syncCardRooms(payload = null) {
  const res = await fetch('/api/card-rooms', {
    method: payload ? 'POST' : 'GET',
    headers: payload ? { 'Content-Type': 'application/json' } : undefined,
    body: payload ? JSON.stringify(payload) : undefined,
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Lỗi phòng đánh bài');
  }
  return Array.isArray(data.rooms) ? data.rooms : [];
}

export async function syncAdminPanel(payload = null) {
  const res = await fetch('/api/admin-users', {
    method: payload ? 'POST' : 'GET',
    headers: payload ? { 'Content-Type': 'application/json' } : undefined,
    body: payload ? JSON.stringify(payload) : undefined,
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Lỗi quản lý hệ thống');
  }
  return {
    users: Array.isArray(data.users) ? data.users : [],
    rooms: Array.isArray(data.rooms) ? data.rooms : [],
    logs: Array.isArray(data.logs) ? data.logs : [],
    notice: data.notice || '',
  };
}

export async function syncNeighbors(username, payload = null) {
  const url = payload ? '/api/neighbors' : `/api/neighbors?username=${encodeURIComponent(username || '')}`;
  const res = await fetch(url, {
    method: payload ? 'POST' : 'GET',
    headers: payload ? { 'Content-Type': 'application/json' } : undefined,
    body: payload ? JSON.stringify(payload) : undefined,
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Lỗi kết nối hàng xóm');
  }
  return data;
}

export async function syncChat(channel = 'global', payload = null) {
  const url = payload ? '/api/chat' : `/api/chat?channel=${encodeURIComponent(channel)}`;
  const res = await fetch(url, {
    method: payload ? 'POST' : 'GET',
    headers: payload ? { 'Content-Type': 'application/json' } : undefined,
    body: payload ? JSON.stringify({ ...payload, channel }) : undefined,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Lỗi chat');
  return Array.isArray(data.messages) ? data.messages : [];
}
