// ═════════════════════════════════════════════════════════════════════════════
// VRemind · API Client & Storage Compatibility Layer (Vue 3 Module)
// Compatible with both native localStorage and legacy Flutter Web 'flutter.*' keys
// ═════════════════════════════════════════════════════════════════════════════

import { API_ROOT, API_CAT } from './catalogs.js';

export function getStoredToken() {
  let tok = localStorage.getItem('bow_token');
  if (tok) return tok;
  const flTok = localStorage.getItem('flutter.bow_token');
  if (flTok) {
    try { return JSON.parse(flTok); } catch (_) { return flTok; }
  }
  return null;
}

export function getStoredOwnerId() {
  let id = localStorage.getItem('bow_ownerId');
  if (id) return parseInt(id, 10);
  const flId = localStorage.getItem('flutter.bow_ownerId');
  if (flId) return parseInt(flId, 10);
  return null;
}

export function saveAuthSession(token, owner) {
  localStorage.setItem('bow_token', token);
  localStorage.setItem('bow_ownerId', String(owner.id));
  localStorage.setItem('bow_owner', JSON.stringify(owner));
  // Also keep Flutter keys synced in case user switches
  localStorage.setItem('flutter.bow_token', JSON.stringify(token));
  localStorage.setItem('flutter.bow_ownerId', String(owner.id));
  localStorage.setItem('flutter.bow_owner', JSON.stringify(JSON.stringify(owner)));
}

export function clearAuthSession() {
  localStorage.removeItem('bow_token');
  localStorage.removeItem('bow_ownerId');
  localStorage.removeItem('bow_owner');
  localStorage.removeItem('flutter.bow_token');
  localStorage.removeItem('flutter.bow_ownerId');
  localStorage.removeItem('flutter.bow_owner');
}

async function req(url, options = {}) {
  const token = getStoredToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };
  const res = await fetch(url, { ...options, headers });
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch (_) { data = text; }
  if (!res.ok) {
    const errMsg = (data && data.error) ? data.error : `HTTP ${res.status}`;
    throw new Error(errMsg);
  }
  return data;
}

export function isEatingSession(s) {
  const act = String(s.activity || s.tag || '').trim();
  const rawG = Number(s.foodConsumed ?? s.food_g ?? s.amount ?? 0);
  if (rawG <= 0) return false;
  if (['FoodAdded', 'FoodRemoved', 'Sniffing', 'Play', 'BowlRemoved'].includes(act)) return false;
  return act === '' || act.startsWith('Eating') || act.startsWith('AB:') || act === 'กิน';
}

export function evaluateCatSafety(cat) {
  const t = cat.today;
  if (!t) {
    return {
      level: 'warning',
      priority: 1,
      badgeText: 'เฝ้าระวัง · รอข้อมูล',
      shortSummary: 'ยังไม่มีบันทึกการกินหรือขับถ่ายในวันนี้',
      detailMessage: 'วันนี้ยังไม่มีข้อมูลส่งมาจากอุปกรณ์ แนะนำสังเกตอาการหรือตรวจสอบว่าอุปกรณ์เปิดเชื่อมต่อ WiFi อยู่',
      color: '#D98324',
      bg: 'rgba(217, 131, 36, 0.10)',
      border: 'rgba(217, 131, 36, 0.30)',
    };
  }

  const flagLabels = {
    LOW_WATER: ['ดื่มน้ำน้อย', 'warn'],
    VERY_LOW_WATER: ['ดื่มน้ำน้อยมาก!', 'bad'],
    LOW_CALORIE: ['กินน้อยกว่าเป้า', 'warn'],
    VERY_LOW_CALORIE: ['กินน้อยมาก!', 'bad'],
    HIGH_PHOSPHORUS: ['ฟอสฟอรัสสูง', 'bad'],
    FREQUENT_VISITS: ['เข้ากระบะบ่อยมาก', 'bad'],
    WEIGHT_DROP: ['น้ำหนักลดผิดปกติ', 'bad'],
  };

  const urgentReasons = [];
  const warnReasons = [];

  for (const f of (t.alertFlags || [])) {
    const m = flagLabels[f];
    if (m) {
      if (m[1] === 'bad') urgentReasons.push(m[0]);
      else warnReasons.push(m[0]);
    }
  }

  if ((t.mealsCount || 0) === 0 || (t.foodTotal_g || 0) <= 0) {
    if (!urgentReasons.includes('กินน้อยมาก!')) warnReasons.push('ยังไม่มีบันทึกมื้ออาหารวันนี้');
  } else if ((t.foodTotal_g || 0) < 15.0 && !warnReasons.includes('กินน้อยกว่าเป้า')) {
    warnReasons.push(`กินอาหารค่อนข้างน้อย (${Number(t.foodTotal_g).toFixed(1)} g)`);
  }

  if ((t.visitsTotal || 0) > 12 && !urgentReasons.includes('เข้ากระบะบ่อยมาก')) {
    urgentReasons.push(`เข้ากระบะทรายถี่ผิดปกติ (${t.visitsTotal} ครั้ง)`);
  }

  const phosMg = (t.phosphorusTotal_g || 0) * 1000;
  if (cat.ckdStage && phosMg > 350 && !urgentReasons.includes('ฟอสฟอรัสสูง')) {
    urgentReasons.push(`ฟอสฟอรัสเกินเกณฑ์โรคไต (${phosMg.toFixed(0)} mg)`);
  }

  if (t.alertLevel === 'urgent' || urgentReasons.length > 0) {
    const all = [...urgentReasons, ...warnReasons];
    const primary = all.length ? all.join(' · ') : 'พบสัญญาณความเสี่ยงที่ต้องดูแลทันที';
    return {
      level: 'urgent',
      priority: 2,
      badgeText: 'มีความเสี่ยงสูง',
      shortSummary: primary,
      detailMessage: `มีความเสี่ยง: ${primary} — แนะนำตรวจสอบอาการน้องแมวอย่างใกล้ชิด หรือปรึกษาสัตวแพทย์หากอาการต่อเนื่อง`,
      color: '#C0291F',
      bg: 'rgba(192, 41, 31, 0.08)',
      border: 'rgba(192, 41, 31, 0.30)',
    };
  }

  if (t.alertLevel === 'warning' || t.alertLevel === 'watch' || warnReasons.length > 0) {
    const primary = warnReasons.length ? warnReasons.join(' · ') : 'มีค่าที่ควรเฝ้าระวัง';
    return {
      level: 'warning',
      priority: 1,
      badgeText: 'เฝ้าระวัง',
      shortSummary: primary,
      detailMessage: `เฝ้าระวัง: ${primary} — แนะนำกระตุ้นการกินอาหาร/ดื่มน้ำ และติดตามผลตลอดวัน`,
      color: '#D98324',
      bg: 'rgba(217, 131, 36, 0.08)',
      border: 'rgba(217, 131, 36, 0.28)',
    };
  }

  return {
    level: 'safe',
    priority: 0,
    badgeText: 'ปลอดภัย · ปกติ',
    shortSummary: 'การกินอาหาร ดื่มน้ำ และขับถ่ายอยู่ในเกณฑ์ดี',
    detailMessage: 'ปลอดภัยดี: การกินอาหาร ปริมาณน้ำที่ได้รับ (TWI) และการขับถ่ายของน้องแมวอยู่ในเกณฑ์ปกติ',
    color: '#16A06A',
    bg: 'rgba(22, 160, 106, 0.08)',
    border: 'rgba(22, 160, 106, 0.25)',
  };
}

export function bangkokDateIso(offsetDays = 0) {
  const now = new Date(Date.now() + 7 * 3600 * 1000 - offsetDays * 86400 * 1000);
  return now.toISOString().slice(0, 10);
}

export function shortTime(iso) {
  if (!iso) return '--:--';
  try {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso).slice(0, 5);
    return d.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Bangkok' });
  } catch (_) {
    return String(iso).slice(0, 5);
  }
}

export const Api = {
  // Auth
  login: (email, password) => req(`${API_ROOT}/api/auth/login`, { method: 'POST', body: JSON.stringify({ email, password }) }),
  register: (name, email, password, phone) => req(`${API_ROOT}/api/auth/register`, { method: 'POST', body: JSON.stringify({ name, email, password, phone }) }),
  fetchOwner: (ownerId) => req(`${API_ROOT}/api/owners/${ownerId}`),
  updateOwner: (ownerId, name) => req(`${API_ROOT}/api/owners/${ownerId}`, { method: 'PUT', body: JSON.stringify({ name }) }),

  // Dashboard Summary & Cat Sessions
  fetchOwnerSummary: (ownerId, date) => {
    const d = date || bangkokDateIso(0);
    return req(`${API_ROOT}/owner/api/summary/${ownerId}?date=${d}`);
  },
  fetchCatBundle: async (catId, date) => {
    const d = date || bangkokDateIso(0);
    const [foodRes, waterRes, litterRes, hydRes] = await Promise.all([
      req(`${API_ROOT}/owner/api/cats/${catId}/sessions?date=${d}`).catch(() => []),
      req(`${API_ROOT}/owner/api/cats/${catId}/water?date=${d}`).catch(() => []),
      req(`${API_ROOT}/owner/api/cats/${catId}/litter?date=${d}`).catch(() => []),
      req(`${API_ROOT}/owner/api/cats/${catId}/hydration-history?days=15`).catch(() => []),
    ]);
    const foodList = Array.isArray(foodRes) ? foodRes : (foodRes?.sessions || foodRes?.data || []);
    const waterList = Array.isArray(waterRes) ? waterRes : (waterRes?.sessions || []);
    const litterList = Array.isArray(litterRes) ? litterRes : (litterRes?.sessions || []);
    const hydList = Array.isArray(hydRes) ? hydRes : (hydRes?.history || []);
    return {
      foodSessions: foodList.filter(isEatingSession),
      waterSessions: waterList,
      litterSessions: litterList,
      hydHistory: hydList,
    };
  },

  // Device Commands
  tareDevice: (deviceId) => req(`${API_ROOT}/owner/api/devices/${deviceId}/tare`, { method: 'POST' }),
  baselineDevice: (deviceId) => req(`${API_ROOT}/owner/api/devices/${deviceId}/baseline`, { method: 'POST' }),

  // Management
  fetchMgmtCats: async (ownerId) => {
    const r = await req(`${API_ROOT}/owner/api/mgmt/cats?ownerId=${ownerId}`);
    return Array.isArray(r) ? r : (r?.cats || r?.data || []);
  },
  createCat: (payload) => req(`${API_ROOT}/owner/api/mgmt/cats`, { method: 'POST', body: JSON.stringify(payload) }),
  updateCat: (catId, payload) => req(`${API_ROOT}/owner/api/mgmt/cats/${catId}`, { method: 'PUT', body: JSON.stringify(payload) }),
  updateCatRfid: (catId, rfidTagId) => req(`${API_ROOT}/owner/api/mgmt/cats/${catId}/rfid`, { method: 'PUT', body: JSON.stringify({ rfidTagId }) }),

  fetchMgmtDevices: async (ownerId) => {
    const r = await req(`${API_ROOT}/owner/api/mgmt/devices?ownerId=${ownerId}`);
    return Array.isArray(r) ? r : (r?.devices || r?.data || []);
  },
  fetchUnclaimedDevices: async () => {
    const r = await req(`${API_ROOT}/owner/api/mgmt/devices/unclaimed`).catch(() => []);
    return Array.isArray(r) ? r : (r?.devices || r?.data || []);
  },
  fetchPendingTag: async (deviceId) => {
    const r = await req(`${API_ROOT}/api/devices/${deviceId}/pending-tag`).catch(() => null);
    return r?.tag ? String(r.tag) : null;
  },
  claimDevice: async ({ ownerId, mac, name, assignedCatId }) => {
    const data = await req(`${API_ROOT}/owner/api/mgmt/devices/claim`, {
      method: 'POST',
      body: JSON.stringify({ ownerId, mac: mac.trim().toUpperCase(), ...(name ? { name } : {}) }),
    });
    if (assignedCatId && data?.device?.id) {
      await Api.updateDeviceSettings(data.device.id, { assignedCatId });
    }
    return data;
  },
  updateDeviceSettings: (deviceId, payload) =>
    req(`${API_ROOT}/owner/api/mgmt/devices/${deviceId}/settings`, { method: 'PUT', body: JSON.stringify(payload) }),
  unbindDevice: (deviceId) =>
    req(`${API_ROOT}/owner/api/mgmt/devices/${deviceId}/settings`, {
      method: 'PUT',
      body: JSON.stringify({ ownerId: null, assignedCatId: null, status: 'unclaimed' }),
    }),
  setDeviceFood: (deviceId, foodId) =>
    req(`${API_ROOT}/owner/api/devices/${deviceId}/food`, { method: 'POST', body: JSON.stringify({ foodId }) }),

  fetchUnknownSessions: async (ownerId) => {
    const body = await req(`${API_ROOT}/owner/api/mgmt/sessions/unknown?ownerId=${ownerId}`).catch(() => []);
    if (Array.isArray(body)) return body;
    if (body && typeof body === 'object') {
      if (Array.isArray(body.sessions)) return body.sessions;
      const combined = [];
      for (const k of ['food', 'water', 'litter']) {
        if (Array.isArray(body[k])) {
          for (const item of body[k]) {
            if (k === 'food' && !isEatingSession(item)) continue;
            combined.push({
              ...item,
              type: item.type || k,
              deviceName: item.deviceName || item.device?.name,
              deviceType: item.deviceType || item.device?.deviceType,
            });
          }
        }
      }
      return combined;
    }
    return [];
  },
  assignUnknownSession: (sessionId, catId, type) => {
    if (type === 'food') return req(`${API_ROOT}/owner/api/mgmt/food-sessions/${sessionId}/assign`, { method: 'PUT', body: JSON.stringify({ catId }) });
    if (type === 'litter') return req(`${API_ROOT}/owner/api/mgmt/litter-sessions/${sessionId}/assign`, { method: 'PUT', body: JSON.stringify({ catId }) });
    return req(`${API_ROOT}/owner/api/mgmt/sessions/${sessionId}/assign`, { method: 'PUT', body: JSON.stringify({ catId }) });
  },
  deleteUnknownSession: (sessionId) => req(`${API_ROOT}/owner/api/mgmt/sessions/${sessionId}`, { method: 'DELETE' }),

  // Foods
  fetchFoods: async () => {
    const r = await req(`${API_ROOT}/api/foods`).catch(() => []);
    return Array.isArray(r) ? r : (r?.foods || []);
  },
  createFood: (payload) => req(`${API_ROOT}/api/foods`, { method: 'POST', body: JSON.stringify(payload) }),
  updateFood: (id, payload) => req(`${API_ROOT}/api/foods/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteFood: (id) => req(`${API_ROOT}/api/foods/${id}`, { method: 'DELETE' }),

  // Sense Pad Raw Sessions (AI Training & 4-Limb Stance Analyzer)
  fetchRawSessions: ({ unlabeled = true, padType = 'bow', limit = 40 } = {}) => {
    const q = new URLSearchParams();
    if (unlabeled) q.set('unlabeled', 'true');
    if (padType) q.set('padType', padType);
    q.set('limit', String(limit));
    return req(`${API_ROOT}/api/sense-pad/raw-sessions?${q.toString()}`).catch(() => []);
  },
  fetchRawSessionPoints: async (id) => {
    const r = await req(`${API_ROOT}/api/sense-pad/raw-sessions/${id}`);
    return r?.points || [];
  },
  labelRawSession: (id, wasteType) =>
    req(`${API_ROOT}/api/sense-pad/raw-sessions/${id}/label`, {
      method: 'PATCH',
      body: JSON.stringify({ wasteType, labeledBy: 'user' }),
    }),
  deleteRawSession: (id) => req(`${API_ROOT}/api/sense-pad/raw-sessions/${id}`, { method: 'DELETE' }),
  fetchAiSuggestion: (id) => req(`${API_ROOT}/api/sense-pad/raw-sessions/${id}/ai-suggest`, { method: 'POST' }),

  // Pet Passport & Blood Lab OCR
  fetchLabReports: async (catId) => {
    const r = await req(`${API_CAT}/lab-reports/${catId}`).catch(() => ({ reports: [] }));
    return r?.reports || [];
  },
  saveLabReport: (payload, dbId = null) => {
    if (dbId) return req(`${API_CAT}/lab-reports/${dbId}`, { method: 'PUT', body: JSON.stringify(payload) });
    return req(`${API_CAT}/lab-reports`, { method: 'POST', body: JSON.stringify(payload) });
  },
  deleteLabReport: (dbId) => req(`${API_CAT}/lab-reports/${dbId}`, { method: 'DELETE' }),
  runBloodOcr: (imageDataUrl, fileName) =>
    req(`${API_CAT}/lab-reports/ocr`, { method: 'POST', body: JSON.stringify({ imageDataUrl, fileName }) }),

  fetchPassportRecords: async (catId) => {
    const r = await req(`${API_CAT}/passport-records/${catId}`).catch(() => ({ records: [] }));
    return r?.records || [];
  },
  savePassportRecord: (payload, dbId = null) => {
    if (dbId) return req(`${API_CAT}/passport-records/${dbId}`, { method: 'PUT', body: JSON.stringify(payload) });
    return req(`${API_CAT}/passport-records`, { method: 'POST', body: JSON.stringify(payload) });
  },
  deletePassportRecord: (dbId) => req(`${API_CAT}/passport-records/${dbId}`, { method: 'DELETE' }),
  scanStickerOrBoxOcr: (imageDataUrl, module) =>
    req(`${API_CAT}/passport-records/ocr`, { method: 'POST', body: JSON.stringify({ imageDataUrl, module }) }),
  fetchOcrConfig: () => req(`${API_CAT}/passport-records/ocr-config`).catch(() => ({ hasGeminiKey: false, maskedKey: '' })),
  saveOcrConfig: (geminiApiKey) =>
    req(`${API_CAT}/passport-records/ocr-config`, { method: 'POST', body: JSON.stringify({ geminiApiKey }) }),
  runVetScribe: (payload) =>
    req(`${API_CAT}/passport-records/vet-scribe`, { method: 'POST', body: JSON.stringify(payload) }),
};
