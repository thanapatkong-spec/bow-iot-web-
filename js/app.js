// ═════════════════════════════════════════════════════════════════════════════
// VRemind · Native Vue 3 + Tailwind CSS Clinical Web Application
// 100% Form & Design Parity with BowPassportRecordSheets & BowPassportDesignSuite
// ═════════════════════════════════════════════════════════════════════════════

import {
  BLOOD_PARAM_META,
  BLOOD_GROUPS,
  CORE_VACCINE_DISEASES,
  OPTIONAL_VACCINE_DISEASES,
  VACCINE_PRODUCTS,
  MAIN_PARASITES,
  SUB_PARASITES,
  PARASITE_PRODUCTS,
  DEFAULT_SYMPTOMS,
  VET_DIAGNOSES,
  getVetScribeDemoScenarios,
  CAT_FOOD_BRANDS,
  BCS_ITEMS,
  REMINDER_TYPES,
  ADVANCE_NOTICE_OPTIONS,
  addDaysIso,
  formatShortThaiDate,
  formatFullThaiDate,
  computeCoverageStatus,
  AI_LABELS,
  ORTHO_GRADES,
  ORTHO_PATTERNS,
  ORTHO_REFERENCES,
} from './catalogs.js';

import {
  getStoredOwnerId,
  saveAuthSession,
  clearAuthSession,
  evaluateCatSafety,
  bangkokDateIso,
  shortTime,
  Api,
} from './api.js';

const { createApp, ref, reactive, computed, onMounted, onUnmounted, watch } = window.Vue;

// ── Reusable PadGauge Component (3-Segment Zone Indicator) ─────────────────
const PadGauge = {
  props: ['title', 'value', 'low', 'high', 'unit', 'meta', 'icon', 'urgent'],
  setup(props) {
    const info = computed(() => {
      const val = Number(props.value || 0);
      const low = Number(props.low || 1);
      const high = Number(props.high || 10);
      const span = Math.max(1, high - low);
      let zone = 'good';
      let ratio = 0;
      let dotPct = ((val - low) / span);
      if (val < low) {
        zone = 'low';
        ratio = (low - val) / span;
        dotPct = 1 - Math.min(1, ratio / 1.5);
      } else if (val > high) {
        zone = 'high';
        ratio = (val - high) / span;
        dotPct = Math.min(1, ratio / 1.5);
      }
      dotPct = Math.max(0.06, Math.min(0.94, dotPct));
      const isGood = zone === 'good';
      const activeColor = isGood ? '#16A06A' : (props.urgent || ratio >= 1 ? '#C0291F' : '#D98324');
      const statusText = isGood
        ? 'อยู่ในเกณฑ์ปกติ'
        : (zone === 'low' ? 'ต่ำกว่าปกติ' : 'สูงกว่าปกติ') + ((props.urgent || ratio >= 1) ? 'มาก' : '');
      const fmtVal = Number.isInteger(val) ? String(val) : val.toFixed(1);
      return { zone, dotPct: (dotPct * 100).toFixed(1) + '%', isGood, activeColor, statusText, fmtVal };
    });
    return { info };
  },
  template: `
    <div class="mb-3.5 last:mb-0">
      <div class="flex items-center gap-2.5 mb-2">
        <div class="w-8 h-8 rounded-xl bg-slate-900/5 border border-slate-900/10 flex items-center justify-center text-sm" :style="{ color: info.activeColor }">
          {{ icon }}
        </div>
        <div class="flex-1 text-sm font-medium text-slate-700">{{ title }}</div>
        <div class="font-mono text-xl font-bold text-slate-900">{{ info.fmtVal }}</div>
        <div class="text-xs text-slate-400">{{ unit }}</div>
      </div>

      <div class="grid grid-cols-3 gap-1.5 h-4">
        <div class="relative rounded-l-md border transition-colors"
             :style="{ backgroundColor: info.zone === 'low' ? info.activeColor : '#fff', borderColor: info.zone === 'low' ? info.activeColor : '#E2E8F0' }">
          <div v-if="info.zone === 'low'" class="gauge-dot" :style="{ left: info.dotPct, borderColor: info.activeColor }"></div>
        </div>
        <div class="relative border transition-colors"
             :style="{ background: info.zone === 'good' ? 'linear-gradient(180deg,#1FB279,#16A06A)' : '#fff', borderColor: info.zone === 'good' ? '#16A06A' : '#E2E8F0' }">
          <div v-if="info.zone === 'good'" class="gauge-dot" :style="{ left: info.dotPct, borderColor: '#16A06A' }"></div>
        </div>
        <div class="relative rounded-r-md border transition-colors"
             :style="{ backgroundColor: info.zone === 'high' ? info.activeColor : '#fff', borderColor: info.zone === 'high' ? info.activeColor : '#E2E8F0' }">
          <div v-if="info.zone === 'high'" class="gauge-dot" :style="{ left: info.dotPct, borderColor: info.activeColor }"></div>
        </div>
      </div>

      <div class="grid grid-cols-3 gap-1.5 text-[10px] text-center mt-1">
        <span :style="{ color: info.zone === 'low' ? info.activeColor : '#94A3B8', fontWeight: info.zone === 'low' ? 700 : 400 }">น้อยไป</span>
        <span :style="{ color: info.zone === 'good' ? '#16A06A' : '#94A3B8', fontWeight: info.zone === 'good' ? 700 : 400 }">ปกติ</span>
        <span :style="{ color: info.zone === 'high' ? info.activeColor : '#94A3B8', fontWeight: info.zone === 'high' ? 700 : 400 }">มากไป</span>
      </div>

      <div class="flex items-center justify-between text-xs mt-1">
        <span class="text-slate-500 truncate pr-2">{{ meta || 'ไม่มีข้อมูล' }}</span>
        <span class="font-semibold shrink-0" :style="{ color: info.activeColor }">
          {{ info.isGood ? '✓ ' : (info.zone === 'low' ? '↓ ' : '↑ ') }}{{ info.statusText }}
        </span>
      </div>
    </div>
  `,
};

const App = {
  components: { PadGauge },
  setup() {
    // ── Auth State ───────────────────────────────────────────────────────────
    const ownerId = ref(getStoredOwnerId());
    const authMode = ref('login');
    const authForm = reactive({ name: '', email: '', password: '', phone: '', manualOwnerId: '' });
    const authLoading = ref(false);
    const authError = ref('');

    // ── Navigation & Clock ───────────────────────────────────────────────────
    const activeTab = ref(0);
    const clockStr = ref('');
    const toastMsg = ref('');
    const toastError = ref(false);
    let clockTimer = null;
    let stanceTimer = null;

    function showToast(msg, isErr = false) {
      toastMsg.value = msg;
      toastError.value = isErr;
      setTimeout(() => { if (toastMsg.value === msg) toastMsg.value = ''; }, 3400);
    }

    function updateClock() {
      const now = new Date(Date.now() + 7 * 3600 * 1000);
      clockStr.value = now.toISOString().slice(11, 19);
    }

    // ── Home Tab State ───────────────────────────────────────────────────────
    const summary = ref(null);
    const homeLoading = ref(false);
    const homeError = ref('');
    const dateOffset = ref(0);
    const riskFilter = ref('all');
    const catBundles = reactive({});
    const cmdBusy = ref(false);

    const ownerDisplayName = computed(() => {
      const s = summary.value;
      if (s?.owner?.name) return s.owner.name;
      if (s?.ownerName) return s.ownerName;
      try {
        const cached = JSON.parse(localStorage.getItem('bow_owner') || '{}');
        if (cached?.name) return cached.name;
      } catch (_) {}
      return `Owner #${ownerId.value || ''}`;
    });

    const selectedDateIso = computed(() => bangkokDateIso(dateOffset.value));
    const dateLabel = computed(() => {
      const iso = selectedDateIso.value;
      const [y, m, d] = iso.split('-').map(Number);
      const months = ['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'];
      const dt = new Date(Date.UTC(y, m - 1, d));
      const wd = ['อา.','จ.','อ.','พ.','พฤ.','ศ.','ส.'][dt.getUTCDay()];
      const be = y + 543;
      if (dateOffset.value === 0) return `วันนี้ · ${d} ${months[m - 1]} ${be}`;
      return `${wd} ${d} ${months[m - 1]} ${be}`;
    });

    const evaluatedCats = computed(() => {
      const list = summary.value?.cats || [];
      return list
        .map((c) => ({ cat: c, safety: evaluateCatSafety(c) }))
        .sort((a, b) => b.safety.priority - a.safety.priority);
    });

    const filteredCats = computed(() => {
      return evaluatedCats.value.filter(({ safety }) => {
        if (riskFilter.value === 'all') return true;
        if (riskFilter.value === 'safe') return safety.level === 'safe';
        return safety.level === 'urgent' || safety.level === 'warning';
      });
    });

    const safetyCounts = computed(() => {
      let safe = 0, warn = 0, urgent = 0;
      for (const { safety } of evaluatedCats.value) {
        if (safety.level === 'urgent') urgent++;
        else if (safety.level === 'warning') warn++;
        else safe++;
      }
      return { safe, warn, urgent, total: evaluatedCats.value.length };
    });

    async function loadHomeSummary() {
      if (!ownerId.value) return;
      homeLoading.value = true;
      homeError.value = '';
      try {
        const apiDate = dateOffset.value === 0 ? null : selectedDateIso.value;
        const s = await Api.fetchOwnerSummary(ownerId.value, apiDate);
        summary.value = s;
        settingsName.value = s?.owner?.name || s?.ownerName || '';
        for (const c of (s.cats || [])) {
          if (!catBundles[c.id]) {
            catBundles[c.id] = {
              open: true,
              detailTab: 'hydration',
              actSub: 'food',
              loading: false,
              foodSessions: [],
              waterSessions: [],
              litterSessions: [],
              hydHistory: [],
            };
          }
          loadCatDetailBundle(c.id);
        }
      } catch (e) {
        homeError.value = e.message || String(e);
      } finally {
        homeLoading.value = false;
      }
    }

    async function loadCatDetailBundle(catId) {
      const b = catBundles[catId];
      if (!b) return;
      b.loading = true;
      try {
        const apiDate = dateOffset.value === 0 ? null : selectedDateIso.value;
        const res = await Api.fetchCatBundle(catId, apiDate);
        b.foodSessions = res.foodSessions;
        b.waterSessions = res.waterSessions;
        b.litterSessions = res.litterSessions;
        b.hydHistory = res.hydHistory;
      } finally {
        b.loading = false;
      }
    }

    function changeDate(delta) {
      const next = Math.max(0, dateOffset.value + delta);
      if (next !== dateOffset.value) {
        dateOffset.value = next;
        loadHomeSummary();
      }
    }

    async function handleDeviceCommand(dev, cmdType) {
      if (!dev || cmdBusy.value) return;
      cmdBusy.value = true;
      try {
        if (cmdType === 'tare') {
          await Api.tareDevice(dev.id);
          showToast(`ส่งคำสั่ง Tare สำเร็จ (${dev.name || dev.deviceType})`);
        } else {
          await Api.baselineDevice(dev.id);
          showToast(`ส่งคำสั่ง Baseline สำเร็จ (${dev.name || dev.deviceType})`);
        }
      } catch (e) {
        showToast(`คำสั่งล้มเหลว: ${e.message}`, true);
      } finally {
        cmdBusy.value = false;
      }
    }

    function buildHydrationSvg(catId, twiTarget) {
      const b = catBundles[catId];
      const hist = b?.hydHistory || [];
      if (!hist.length) return null;
      const twiVals = hist.map((e) => Number(e.totalTWI_ml ?? e.twi ?? 0));
      const urineVals = hist.map((e) => Number(e.urineEst_ml ?? 0));
      const maxVal = Math.max(...twiVals, ...urineVals, (twiTarget || 150) * 1.3, 20);
      const W = 500, H = 130, pad = 10;
      const toX = (i) => pad + (hist.length <= 1 ? (W - 2 * pad) / 2 : (i / (hist.length - 1)) * (W - 2 * pad));
      const toY = (v) => H - pad - (Math.max(0, v) / maxVal) * (H - 2 * pad);
      const twiPts = twiVals.map((v, i) => `${toX(i).toFixed(1)},${toY(v).toFixed(1)}`).join(' ');
      const urinePts = urineVals.map((v, i) => `${toX(i).toFixed(1)},${toY(v).toFixed(1)}`).join(' ');
      const areaPts = `${toX(0).toFixed(1)},${H - pad} ${twiPts} ${toX(twiVals.length - 1).toFixed(1)},${H - pad}`;
      return {
        twiPts,
        urinePts,
        areaPts,
        yHigh: twiTarget > 0 ? toY(twiTarget * 1.2) : null,
        yLow: twiTarget > 0 ? toY(twiTarget * 0.8) : null,
      };
    }

    // ═══════════════════════════════════════════════════════════════════════
    // TAB 1: PET PASSPORT & ALL 6 ORIGINAL MODULES (100% Form & View Parity)
    // ═══════════════════════════════════════════════════════════════════════
    const passportCatIdx = ref(0);
    const passportSection = ref(0); // 0=Home, 1=BloodOCR, 2=Vaccine, 3=Parasite, 4=Illness, 5=Calendar, 6=Weight, 7=PublicProfile
    const labReports = ref([]);
    const passportRecords = ref([]);
    const passportLoading = ref(false);
    const selectedGraphParam = ref('CREA');
    const selectedReportIdx = ref(0);
    const calendarYear = ref(new Date().getFullYear());
    const calendarMonth = ref(new Date().getMonth() + 1);
    const selectedCalendarDayIso = ref(null);

    const activePassportCat = computed(() => {
      const cats = summary.value?.cats || [];
      return cats[passportCatIdx.value] || cats[0] || { id: 1, name: 'ทอมมี่', breed: 'พันธุ์ผสม' };
    });

    function countMod(mod) {
      return passportRecords.value.filter((r) => r.module === mod).length;
    }

    function recordsFor(mod) {
      return passportRecords.value.filter((r) => r.module === mod);
    }

    const latestPassportWeightKg = computed(() => {
      const wRecs = recordsFor('weight');
      if (wRecs.length && wRecs[0].payload?.weightKg) return Number(wRecs[0].payload.weightKg);
      if (activePassportCat.value.weightAvg_g) return Number(activePassportCat.value.weightAvg_g) / 1000;
      return 4.20;
    });

    async function loadPassportData() {
      const catId = activePassportCat.value.id;
      passportLoading.value = true;
      try {
        const [labs, recs] = await Promise.all([
          Api.fetchLabReports(catId),
          Api.fetchPassportRecords(catId),
        ]);
        labReports.value = labs.sort((a, b) => String(a.date).localeCompare(String(b.date)));
        passportRecords.value = recs.sort((a, b) => String(b.date).localeCompare(String(a.date)));
        selectedReportIdx.value = Math.max(0, labReports.value.length - 1);
        const hasCurr = labReports.value.some((r) => getReportParamVal(r, selectedGraphParam.value) !== null);
        if (!hasCurr) {
          for (const code of Object.keys(BLOOD_PARAM_META)) {
            if (labReports.value.some((r) => getReportParamVal(r, code) !== null)) {
              selectedGraphParam.value = code;
              break;
            }
          }
        }
      } finally {
        passportLoading.value = false;
      }
    }

    // ── Gemini Vision AI Key Config Modal ────────────────────────────────────
    const showGeminiKeyModal = ref(false);
    const geminiConfig = reactive({ hasKey: false, maskedKey: '', inputKey: '', saving: false });

    async function openGeminiApiKeyDialog() {
      showGeminiKeyModal.value = true;
      geminiConfig.inputKey = '';
      const cfg = await Api.fetchOcrConfig();
      geminiConfig.hasKey = !!cfg.hasGeminiKey;
      geminiConfig.maskedKey = cfg.maskedKey || '';
    }

    async function saveGeminiApiKey() {
      if (!geminiConfig.inputKey.trim()) return;
      geminiConfig.saving = true;
      try {
        await Api.saveOcrConfig(geminiConfig.inputKey.trim());
        showGeminiKeyModal.value = false;
        showToast('✅ บันทึก Gemini API Key สำเร็จ! พร้อมสแกนสติกเกอร์ด้วย Gemini Vision AI');
      } catch (e) {
        showToast(`บันทึกไม่สำเร็จ: ${e.message}`, true);
      } finally {
        geminiConfig.saving = false;
      }
    }

    // ── 1. Vaccine Record Sheet (100% Original Form + Sticker OCR + Catalog Picker) ──
    const showVaccineModal = ref(false);
    const vaccineForm = reactive({
      dbId: null,
      date: bangkokDateIso(0),
      items: [],
      vetName: '',
      licenseNo: '',
      clinicName: '',
      notes: '',
      autoCreateReminder: true,
      saving: false,
    });
    const showVaccinePickerModal = ref(false);
    const vaccinePickerTargetIdx = ref(0);
    const vaccinePickerQuery = ref('');

    function createEmptyVaccineItem(recordDate) {
      const due = addDaysIso(recordDate, 365);
      return {
        brandName: '',
        diseases: [],
        lotNo: '',
        expDate: '',
        protectionEndDate: due,
        nextDueDate: due,
        stickerImageUrl: null,
        ocrScanning: false,
        ocrStatusMsg: null,
      };
    }

    function openVaccineRecordSheet(editRec = null) {
      const dt = editRec?.date || bangkokDateIso(0);
      vaccineForm.dbId = editRec?.id || editRec?.dbId || null;
      vaccineForm.date = dt;
      const p = editRec?.payload || {};
      vaccineForm.vetName = p.vetName || '';
      vaccineForm.licenseNo = p.licenseNo || '';
      vaccineForm.clinicName = p.clinicName || '';
      vaccineForm.notes = p.notes || '';
      vaccineForm.autoCreateReminder = true;
      vaccineForm.saving = false;
      if (Array.isArray(p.items) && p.items.length) {
        vaccineForm.items = p.items.map((it) => ({
          brandName: it.brandName || '',
          diseases: [...(it.diseases || [])],
          lotNo: it.lotNo || '',
          expDate: it.expDate || '',
          protectionEndDate: it.protectionEndDate || addDaysIso(dt, 365),
          nextDueDate: it.nextDueDate || addDaysIso(dt, 365),
          stickerImageUrl: it.stickerImageUrl || null,
          ocrScanning: false,
          ocrStatusMsg: null,
        }));
      } else {
        vaccineForm.items = [createEmptyVaccineItem(dt)];
      }
      showVaccineModal.value = true;
    }

    function onVaccineDateChange() {
      for (const it of vaccineForm.items) {
        const due = addDaysIso(vaccineForm.date, 365);
        it.protectionEndDate = due;
        it.nextDueDate = due;
      }
    }

    function addVaccineItem() {
      vaccineForm.items.push(createEmptyVaccineItem(vaccineForm.date));
    }

    function openVaccineProductPicker(idx) {
      vaccinePickerTargetIdx.value = idx;
      vaccinePickerQuery.value = '';
      showVaccinePickerModal.value = true;
    }

    const filteredVaccineCatalog = computed(() => {
      const q = vaccinePickerQuery.value.trim().toLowerCase();
      if (!q) return VACCINE_PRODUCTS;
      return VACCINE_PRODUCTS.filter((p) => p.brand.toLowerCase().includes(q) || p.subtitle.toLowerCase().includes(q));
    });

    function selectVaccineFromCatalog(prod) {
      const it = vaccineForm.items[vaccinePickerTargetIdx.value];
      if (it) {
        it.brandName = prod.brand;
        it.diseases = [...prod.diseases];
        const due = addDaysIso(vaccineForm.date, prod.days || 365);
        it.protectionEndDate = due;
        it.nextDueDate = due;
      }
      showVaccinePickerModal.value = false;
    }

    function handleVaccineStickerUpload(ev, idx) {
      const file = ev.target.files?.[0];
      if (!file) return;
      const it = vaccineForm.items[idx];
      const reader = new FileReader();
      reader.onload = async () => {
        const url = reader.result;
        it.stickerImageUrl = url;
        it.ocrScanning = true;
        it.ocrStatusMsg = '🔍 กำลังสแกนอ่าน ชื่อวัคซีน, Lot No. และวันหมดอายุ จากรูป...';
        try {
          const res = await Api.scanStickerOrBoxOcr(url, 'vaccine');
          const d = res?.data;
          if (d) {
            if (d.detectedName) it.brandName = d.detectedName;
            if (d.lotNo) it.lotNo = d.lotNo;
            if (d.expDate) it.expDate = d.expDate;
            if (Array.isArray(d.diseases) && d.diseases.length) it.diseases = d.diseases;
            const due = addDaysIso(vaccineForm.date, d.protectionDays || 365);
            it.protectionEndDate = due;
            it.nextDueDate = due;
            const parts = [];
            if (d.detectedName) parts.push(`ชื่อ: ${d.detectedName}`);
            if (d.lotNo) parts.push(`Lot: ${d.lotNo}`);
            if (d.expDate) parts.push(`EXP: ${formatShortThaiDate(d.expDate)}`);
            const isGemini = String(res.engine || '').includes('gemini');
            it.ocrStatusMsg = parts.length
              ? `${isGemini ? '✨ Gemini Vision AI อ่านสำเร็จ' : '✅ OCR อ่านสำเร็จ'} — ${parts.join(' · ')}`
              : 'ℹ️ แนบรูปแล้ว (สามารถเลือกชื่อวัคซีนหรือพิมพ์ Lot/วันหมดอายุเพิ่มเติมด้านล่าง)';
          } else {
            it.ocrStatusMsg = 'ℹ️ แนบรูปแล้ว (สามารถเลือกชื่อวัคซีนหรือพิมพ์ Lot/วันหมดอายุเพิ่มเติมด้านล่าง)';
          }
        } catch (_) {
          it.ocrStatusMsg = 'ℹ️ แนบรูปแล้ว (สามารถเลือกชื่อวัคซีนหรือพิมพ์ Lot/วันหมดอายุเพิ่มเติมด้านล่าง)';
        } finally {
          it.ocrScanning = false;
        }
      };
      reader.readAsDataURL(file);
    }

    function getDiseaseName(dKey) {
      const all = [...CORE_VACCINE_DISEASES, ...OPTIONAL_VACCINE_DISEASES];
      return all.find((e) => e.key === dKey)?.name || dKey;
    }

    async function submitVaccineRecord() {
      const valid = vaccineForm.items
        .filter((i) => String(i.brandName || '').trim() !== '')
        .map((i) => ({
          brandName: i.brandName.trim(),
          diseases: i.diseases || [],
          lotNo: i.lotNo || '',
          expDate: i.expDate || '',
          protectionEndDate: i.protectionEndDate,
          nextDueDate: i.nextDueDate,
          stickerImageUrl: i.stickerImageUrl,
        }));
      if (!valid.length) {
        return showToast('กรุณาเลือกชื่อวัคซีนที่ได้รับอย่างน้อย 1 รายการ', true);
      }
      vaccineForm.saving = true;
      const titleStr = valid.map((i) => i.brandName).join(' + ');
      try {
        await Api.savePassportRecord({
          catId: activePassportCat.value.id,
          module: 'vaccine',
          date: vaccineForm.date,
          title: titleStr,
          autoCreateReminder: vaccineForm.autoCreateReminder,
          payload: {
            items: valid,
            vetName: vaccineForm.vetName.trim(),
            licenseNo: vaccineForm.licenseNo.trim(),
            clinicName: vaccineForm.clinicName.trim(),
            notes: vaccineForm.notes.trim(),
          },
        }, vaccineForm.dbId);
        showVaccineModal.value = false;
        showToast('บันทึกข้อมูลวัคซีนเรียบร้อย');
        await loadPassportData();
      } catch (e) {
        showToast(`บันทึกไม่สำเร็จ: ${e.message}`, true);
      } finally {
        vaccineForm.saving = false;
      }
    }

    // ── 2. Parasite Record Sheet (100% Original Form + Box OCR + Catalog Picker) ──
    const showParasiteModal = ref(false);
    const parasiteForm = reactive({
      dbId: null,
      date: bangkokDateIso(0),
      items: [],
      clinicName: '',
      notes: '',
      autoCreateReminder: true,
      saving: false,
    });
    const showParasitePickerModal = ref(false);
    const parasitePickerTargetIdx = ref(0);
    const parasitePickerQuery = ref('');

    function createEmptyParasiteItem(recordDate) {
      const due = addDaysIso(recordDate, 30);
      return {
        productName: '',
        coveredParasites: [],
        lotNo: '',
        expDate: '',
        protectionEndDate: due,
        nextDueDate: due,
        images: [],
        ocrScanning: false,
        ocrStatusMsg: null,
      };
    }

    function openParasiteRecordSheet(editRec = null) {
      const dt = editRec?.date || bangkokDateIso(0);
      parasiteForm.dbId = editRec?.id || editRec?.dbId || null;
      parasiteForm.date = dt;
      const p = editRec?.payload || {};
      parasiteForm.clinicName = p.clinicName || '';
      parasiteForm.notes = p.notes || '';
      parasiteForm.autoCreateReminder = true;
      parasiteForm.saving = false;
      if (Array.isArray(p.items) && p.items.length) {
        parasiteForm.items = p.items.map((it) => ({
          productName: it.productName || '',
          coveredParasites: [...(it.coveredParasites || [])],
          lotNo: it.lotNo || '',
          expDate: it.expDate || '',
          protectionEndDate: it.protectionEndDate || addDaysIso(dt, 30),
          nextDueDate: it.nextDueDate || addDaysIso(dt, 30),
          images: [...(it.images || [])],
          ocrScanning: false,
          ocrStatusMsg: null,
        }));
      } else {
        parasiteForm.items = [createEmptyParasiteItem(dt)];
      }
      showParasiteModal.value = true;
    }

    function onParasiteDateChange() {
      for (const it of parasiteForm.items) {
        const due = addDaysIso(parasiteForm.date, 30);
        it.protectionEndDate = due;
        it.nextDueDate = due;
      }
    }

    function addParasiteItem() {
      parasiteForm.items.push(createEmptyParasiteItem(parasiteForm.date));
    }

    function openParasiteProductPicker(idx) {
      parasitePickerTargetIdx.value = idx;
      parasitePickerQuery.value = '';
      showParasitePickerModal.value = true;
    }

    const filteredParasiteCatalog = computed(() => {
      const q = parasitePickerQuery.value.trim().toLowerCase();
      if (!q) return PARASITE_PRODUCTS;
      return PARASITE_PRODUCTS.filter((p) => p.product.toLowerCase().includes(q) || p.subtitle.toLowerCase().includes(q));
    });

    function selectParasiteFromCatalog(prod) {
      const it = parasiteForm.items[parasitePickerTargetIdx.value];
      if (it) {
        it.productName = prod.product;
        it.coveredParasites = [...prod.parasites];
        const due = addDaysIso(parasiteForm.date, prod.days || 30);
        it.protectionEndDate = due;
        it.nextDueDate = due;
      }
      showParasitePickerModal.value = false;
    }

    function handleParasiteBoxUpload(ev, idx) {
      const file = ev.target.files?.[0];
      if (!file) return;
      const it = parasiteForm.items[idx];
      const reader = new FileReader();
      reader.onload = async () => {
        const url = reader.result;
        it.images.push(url);
        it.ocrScanning = true;
        it.ocrStatusMsg = '🔍 กำลังสแกนอ่าน ชื่อยาป้องกันพยาธิ, Lot No. และวันหมดอายุ...';
        try {
          const res = await Api.scanStickerOrBoxOcr(url, 'parasite');
          const d = res?.data;
          if (d) {
            if (d.detectedName) it.productName = d.detectedName;
            if (d.lotNo) it.lotNo = d.lotNo;
            if (d.expDate) it.expDate = d.expDate;
            if (Array.isArray(d.coveredParasites) && d.coveredParasites.length) it.coveredParasites = d.coveredParasites;
            const due = addDaysIso(parasiteForm.date, d.protectionDays || 30);
            it.protectionEndDate = due;
            it.nextDueDate = due;
            const parts = [];
            if (d.detectedName) parts.push(`ชื่อยา: ${d.detectedName}`);
            if (d.lotNo) parts.push(`Lot: ${d.lotNo}`);
            if (d.expDate) parts.push(`EXP: ${formatShortThaiDate(d.expDate)}`);
            it.ocrStatusMsg = parts.length
              ? `✅ OCR อ่านสำเร็จ — ${parts.join(' · ')}`
              : 'ℹ️ แนบรูปแล้ว (สามารถเลือกชื่อยาหรือพิมพ์ Lot/วันหมดอายุเพิ่มเติม)';
          } else {
            it.ocrStatusMsg = 'ℹ️ แนบรูปแล้ว (สามารถเลือกชื่อยาหรือพิมพ์ Lot/วันหมดอายุเพิ่มเติม)';
          }
        } catch (_) {
          it.ocrStatusMsg = 'ℹ️ แนบรูปแล้ว (สามารถเลือกชื่อยาหรือพิมพ์ Lot/วันหมดอายุเพิ่มเติม)';
        } finally {
          it.ocrScanning = false;
        }
      };
      reader.readAsDataURL(file);
    }

    async function submitParasiteRecord() {
      const valid = parasiteForm.items
        .filter((i) => String(i.productName || '').trim() !== '')
        .map((i) => ({
          productName: i.productName.trim(),
          coveredParasites: i.coveredParasites || [],
          lotNo: i.lotNo || '',
          expDate: i.expDate || '',
          protectionEndDate: i.protectionEndDate,
          nextDueDate: i.nextDueDate,
          images: i.images || [],
        }));
      if (!valid.length) {
        return showToast('กรุณาเลือกชื่อยาป้องกันพยาธิอย่างน้อย 1 รายการ', true);
      }
      parasiteForm.saving = true;
      const titleStr = valid.map((i) => i.productName).join(' + ');
      try {
        await Api.savePassportRecord({
          catId: activePassportCat.value.id,
          module: 'parasite',
          date: parasiteForm.date,
          title: titleStr,
          autoCreateReminder: parasiteForm.autoCreateReminder,
          payload: {
            items: valid,
            clinicName: parasiteForm.clinicName.trim(),
            notes: parasiteForm.notes.trim(),
          },
        }, parasiteForm.dbId);
        showParasiteModal.value = false;
        showToast('บันทึกการป้องกันพยาธิเรียบร้อย');
        await loadPassportData();
      } catch (e) {
        showToast(`บันทึกไม่สำเร็จ: ${e.message}`, true);
      } finally {
        parasiteForm.saving = false;
      }
    }

    // ── 3. Illness Record Sheet + 🎙️ AI Ambient Vet Scribe (100% Original Form) ──
    const showIllnessModal = ref(false);
    const illnessForm = reactive({
      dbId: null,
      date: bangkokDateIso(0),
      time: '12:30',
      title: '',
      symptomOptions: [...DEFAULT_SYMPTOMS],
      selectedSymptoms: [],
      customSymptomInput: '',
      details: '',
      diagnosisOptions: [...VET_DIAGNOSES],
      diagnosis: VET_DIAGNOSES[0],
      recorderName: 'สัตวแพทย์ / เจ้าของบันทึก',
      images: [],
      // AI Vet Scribe
      transcript: '',
      generatedSoap: null,
      scribeEngine: '',
      isGeneratingSoap: false,
      isRecordingMic: false,
      recordingSeconds: 0,
      recordedAudioDataUrl: null,
      uploadedAudioName: '',
      scribeStatusMsg: '',
      saving: false,
    });
    let speechRecognition = null;
    let micRecordTimer = null;

    const vetScribeDemos = computed(() => getVetScribeDemoScenarios(activePassportCat.value.name));

    function openIllnessRecordSheet(editRec = null) {
      const dt = editRec?.date || bangkokDateIso(0);
      const p = editRec?.payload || {};
      illnessForm.dbId = editRec?.id || editRec?.dbId || null;
      illnessForm.date = dt;
      illnessForm.time = p.time || '12:30';
      illnessForm.title = editRec?.title || p.title || '';
      illnessForm.symptomOptions = [...DEFAULT_SYMPTOMS];
      illnessForm.selectedSymptoms = [...(p.symptoms || [])];
      for (const s of illnessForm.selectedSymptoms) {
        if (!illnessForm.symptomOptions.includes(s)) illnessForm.symptomOptions.push(s);
      }
      illnessForm.details = p.details || '';
      illnessForm.diagnosisOptions = [...VET_DIAGNOSES];
      if (p.diagnosis && !illnessForm.diagnosisOptions.includes(p.diagnosis)) {
        illnessForm.diagnosisOptions.unshift(p.diagnosis);
      }
      illnessForm.diagnosis = p.diagnosis || VET_DIAGNOSES[0];
      illnessForm.recorderName = p.recorderName || 'สัตวแพทย์ / เจ้าของบันทึก';
      illnessForm.images = [...(p.images || [])];
      illnessForm.transcript = p.soapNote?.transcript || '';
      illnessForm.generatedSoap = p.soapNote || null;
      illnessForm.scribeEngine = p.scribeEngine || '';
      illnessForm.isGeneratingSoap = false;
      illnessForm.isRecordingMic = false;
      illnessForm.recordingSeconds = 0;
      illnessForm.recordedAudioDataUrl = null;
      illnessForm.uploadedAudioName = '';
      illnessForm.scribeStatusMsg = '';
      illnessForm.saving = false;
      showIllnessModal.value = true;
    }

    function toggleSymptomChip(sym) {
      const idx = illnessForm.selectedSymptoms.indexOf(sym);
      if (idx >= 0) illnessForm.selectedSymptoms.splice(idx, 1);
      else illnessForm.selectedSymptoms.push(sym);
    }

    function addCustomSymptomChip() {
      const val = prompt('พิมพ์อาการที่พบเพิ่มเติม:');
      if (val && val.trim()) {
        const s = val.trim();
        if (!illnessForm.symptomOptions.includes(s)) illnessForm.symptomOptions.push(s);
        if (!illnessForm.selectedSymptoms.includes(s)) illnessForm.selectedSymptoms.push(s);
      }
    }

    function handleIllnessImageUpload(ev) {
      const file = ev.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        if (reader.result) illnessForm.images.push(reader.result);
      };
      reader.readAsDataURL(file);
    }

    function handleIllnessAudioUpload(ev) {
      const file = ev.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        illnessForm.recordedAudioDataUrl = reader.result;
        illnessForm.uploadedAudioName = `${file.name} (${(file.size / 1024).toFixed(1)} KB)`;
        illnessForm.scribeStatusMsg = `📂 แนบไฟล์เสียง ${illnessForm.uploadedAudioName} สำเร็จ — กดปุ่ม "✨ แปลงเสียงเป็น SOAP Note" ด้านล่างได้เลย`;
      };
      reader.readAsDataURL(file);
    }

    async function toggleMicRecording() {
      const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (illnessForm.isRecordingMic) {
        if (micRecordTimer) clearInterval(micRecordTimer);
        try { speechRecognition?.stop(); } catch (_) {}
        illnessForm.isRecordingMic = false;
        illnessForm.scribeStatusMsg = `⏹️ หยุดอัดเสียงแล้ว (${illnessForm.recordingSeconds} วินาที) — กำลังสร้าง SOAP Note...`;
        await runVetScribe(illnessForm.recordingSeconds || 20);
        return;
      }

      illnessForm.transcript = '';
      illnessForm.recordingSeconds = 0;
      illnessForm.isRecordingMic = true;
      illnessForm.scribeStatusMsg = '🔴 กำลังฟังเสียงภาษาไทย... พูดอาการได้เลย ข้อความจะขึ้นสดในกล่องด้านล่าง';
      micRecordTimer = setInterval(() => { illnessForm.recordingSeconds++; }, 1000);

      if (SpeechRec) {
        try {
          speechRecognition = new SpeechRec();
          speechRecognition.lang = 'th-TH';
          speechRecognition.continuous = true;
          speechRecognition.interimResults = true;
          let finalTxt = '';
          speechRecognition.onresult = (event) => {
            let interim = '';
            for (let i = event.resultIndex; i < event.results.length; ++i) {
              if (event.results[i].isFinal) finalTxt += event.results[i][0].transcript + ' ';
              else interim += event.results[i][0].transcript;
            }
            illnessForm.transcript = (finalTxt + interim).trim();
          };
          speechRecognition.start();
        } catch (_) {}
      }
    }

    async function applyVetScribeDemo(demo) {
      illnessForm.transcript = demo.transcript;
      await runVetScribe(demo.durationSec);
    }

    async function runVetScribe(overrideDur = null) {
      const txt = illnessForm.transcript.trim();
      if (!txt && !illnessForm.recordedAudioDataUrl) {
        illnessForm.scribeStatusMsg = '⚠️ กรุณากดอัดเสียงพูดใส่ไมโครโฟน พิมพ์อาการลงในช่องข้อความ หรือคลิกเลือกเคสจำลองด้านบนก่อนครับ';
        return;
      }
      illnessForm.isGeneratingSoap = true;
      illnessForm.scribeStatusMsg = 'กำลังวิเคราะห์คำพูด → แปลงเป็น SOAP Note + รายการยา...';
      try {
        const res = await Api.runVetScribe({
          audioDataUrl: illnessForm.recordedAudioDataUrl || '',
          transcriptText: txt,
          catName: activePassportCat.value.name,
          species: 'แมว',
          durationSec: overrideDur || illnessForm.recordingSeconds || 45,
        });
        if (res?.ok && res?.data) {
          const soap = res.data;
          illnessForm.generatedSoap = soap;
          illnessForm.scribeEngine = res.engine || 'gemini-3.8-flash-scribe';
          if (soap.chiefComplaint) illnessForm.title = soap.chiefComplaint;
          if (Array.isArray(soap.symptoms) && soap.symptoms.length) {
            illnessForm.selectedSymptoms = [];
            for (const s of soap.symptoms) {
              if (!illnessForm.symptomOptions.includes(s)) illnessForm.symptomOptions.push(s);
              illnessForm.selectedSymptoms.push(s);
            }
          }
          const diag = soap.matchedCatalogDiagnosis || soap.assessment || '';
          if (diag) {
            if (!illnessForm.diagnosisOptions.includes(diag)) illnessForm.diagnosisOptions.unshift(diag);
            illnessForm.diagnosis = diag;
          }
          const medsList = (soap.medications || [])
            .map((m) => (typeof m === 'object' ? `• ${m.name || ''} (${m.dosage || ''}) — ${m.frequency || ''} ${m.note ? '[' + m.note + ']' : ''}` : `• ${m}`))
            .join('\n');
          illnessForm.details =
            `[S - Subjective]\n${soap.subjective || '-'}\n\n` +
            `[O - Objective]\n${soap.objective || '-'}\n\n` +
            `[A - Assessment]\n${soap.assessment || '-'}\n\n` +
            `[P - Plan]\n${soap.plan || '-'}\n\n` +
            `[รายการยาที่สั่งจ่าย]\n${medsList || '-'}\n\n` +
            `[สรุปคำแนะนำส่งแอปเจ้าของ]\n${soap.clientSummary || '-'}`;
          illnessForm.scribeStatusMsg = '✅ สร้าง SOAP Note สำเร็จและกรอกลงฟอร์มด้านล่างให้อัตโนมัติแล้ว!';
        }
      } catch (e) {
        illnessForm.scribeStatusMsg = `⚠️ สร้าง SOAP Note ไม่สำเร็จ: ${e.message}`;
      } finally {
        illnessForm.isGeneratingSoap = false;
      }
    }

    async function submitIllnessRecord() {
      const titleText = illnessForm.title.trim() || (illnessForm.selectedSymptoms.length ? illnessForm.selectedSymptoms.join(', ') : 'บันทึกอาการป่วย');
      illnessForm.saving = true;
      try {
        await Api.savePassportRecord({
          catId: activePassportCat.value.id,
          module: 'illness',
          date: illnessForm.date,
          title: titleText,
          payload: {
            time: illnessForm.time,
            title: titleText,
            symptoms: [...illnessForm.selectedSymptoms],
            details: illnessForm.details.trim(),
            diagnosis: illnessForm.diagnosis,
            recorderName: illnessForm.recorderName.trim(),
            images: [...illnessForm.images],
            ...(illnessForm.generatedSoap ? { soapNote: illnessForm.generatedSoap } : {}),
            ...(illnessForm.scribeEngine ? { scribeEngine: illnessForm.scribeEngine } : {}),
          },
        }, illnessForm.dbId);
        showIllnessModal.value = false;
        showToast('บันทึกอาการป่วย & SOAP Note เรียบร้อย');
        await loadPassportData();
      } catch (e) {
        showToast(`บันทึกไม่สำเร็จ: ${e.message}`, true);
      } finally {
        illnessForm.saving = false;
      }
    }

    // ── 4. Weight Record Sheet + 5-Column BCS + Food Selector (100% Original Form) ──
    const showWeightModal = ref(false);
    const weightForm = reactive({
      dbId: null,
      date: bangkokDateIso(0),
      weightKg: '4.20',
      bcsScore: 3,
      selectedFoods: ['Royal Canin Indoor'],
      recorderName: 'เจ้าของบันทึกเอง',
      saving: false,
    });
    const showFoodPickerModal = ref(false);
    const foodPickerQuery = ref('');
    const foodPickerCatalog = ref([...CAT_FOOD_BRANDS]);

    function openWeightRecordSheet(editRec = null) {
      const dt = editRec?.date || bangkokDateIso(0);
      const p = editRec?.payload || {};
      weightForm.dbId = editRec?.id || editRec?.dbId || null;
      weightForm.date = dt;
      const w = p.weightKg !== undefined ? Number(p.weightKg) : latestPassportWeightKg.value;
      weightForm.weightKg = Number(w || 4.2).toFixed(2);
      weightForm.bcsScore = Number(p.bcsScore || 3);
      weightForm.selectedFoods = Array.isArray(p.foods) && p.foods.length ? [...p.foods] : ['Royal Canin Indoor'];
      weightForm.recorderName = p.recorderName || 'เจ้าของบันทึกเอง';
      weightForm.saving = false;
      showWeightModal.value = true;
    }

    function stepWeight(delta) {
      const cur = parseFloat(weightForm.weightKg) || 4.0;
      const next = Math.max(0.1, cur + delta);
      weightForm.weightKg = next.toFixed(2);
    }

    function toggleFoodSelection(brand) {
      const idx = weightForm.selectedFoods.indexOf(brand);
      if (idx >= 0) weightForm.selectedFoods.splice(idx, 1);
      else weightForm.selectedFoods.push(brand);
    }

    function addCustomFoodBrand() {
      const q = foodPickerQuery.value.trim();
      if (!q) return;
      if (!foodPickerCatalog.value.includes(q)) foodPickerCatalog.value.unshift(q);
      if (!weightForm.selectedFoods.includes(q)) weightForm.selectedFoods.push(q);
      foodPickerQuery.value = '';
    }

    async function submitWeightRecord() {
      const w = parseFloat(weightForm.weightKg);
      if (isNaN(w) || w <= 0) return showToast('กรุณาระบุน้ำหนักที่ถูกต้อง', true);
      weightForm.saving = true;
      const bcsObj = BCS_ITEMS.find((b) => b.score === weightForm.bcsScore) || BCS_ITEMS[2];
      try {
        await Api.savePassportRecord({
          catId: activePassportCat.value.id,
          module: 'weight',
          date: weightForm.date,
          title: `${w.toFixed(2)} kg (${bcsObj.short})`,
          payload: {
            weightKg: Number(w.toFixed(2)),
            bcsScore: weightForm.bcsScore,
            bcsLabel: bcsObj.short,
            foods: [...weightForm.selectedFoods],
            recorderName: weightForm.recorderName.trim(),
          },
        }, weightForm.dbId);
        showWeightModal.value = false;
        showToast('บันทึกน้ำหนัก & อัปเดตกราฟเรียบร้อย');
        await loadPassportData();
      } catch (e) {
        showToast(`บันทึกไม่สำเร็จ: ${e.message}`, true);
      } finally {
        weightForm.saving = false;
      }
    }

    // ── 5. Reminder Record Sheet + Step 2 Summary Confirmation (100% Original Form) ──
    const showReminderModal = ref(false);
    const reminderForm = reactive({
      dbId: null,
      date: bangkokDateIso(0),
      time: '12:40',
      reminderType: 'วัคซีน',
      title: '',
      details: '',
      location: '',
      advanceNotice: 'ก่อน 1 วัน',
      showSummaryStep: false,
      saving: false,
    });

    function openReminderRecordSheet(editRec = null, initDate = null) {
      const p = editRec?.payload || {};
      reminderForm.dbId = editRec?.id || editRec?.dbId || null;
      reminderForm.date = editRec?.date || initDate || bangkokDateIso(0);
      reminderForm.time = p.time || '12:40';
      reminderForm.reminderType = p.reminderType || 'วัคซีน';
      reminderForm.title = editRec?.title || p.title || '';
      reminderForm.details = p.details || '';
      reminderForm.location = p.location || '';
      reminderForm.advanceNotice = p.advanceNotice || 'ก่อน 1 วัน';
      reminderForm.showSummaryStep = false;
      reminderForm.saving = false;
      showReminderModal.value = true;
    }

    async function submitReminderRecord() {
      const titleText = reminderForm.title.trim() || `นัด${reminderForm.reminderType}`;
      reminderForm.saving = true;
      try {
        await Api.savePassportRecord({
          catId: activePassportCat.value.id,
          module: 'reminder',
          date: reminderForm.date,
          title: titleText,
          payload: {
            time: reminderForm.time,
            reminderType: reminderForm.reminderType,
            title: titleText,
            details: reminderForm.details.trim(),
            location: reminderForm.location.trim(),
            advanceNotice: reminderForm.advanceNotice,
          },
        }, reminderForm.dbId);
        showReminderModal.value = false;
        showToast('บันทึกนัดหมาย/แจ้งเตือนเรียบร้อย');
        await loadPassportData();
      } catch (e) {
        showToast(`บันทึกไม่สำเร็จ: ${e.message}`, true);
      } finally {
        reminderForm.saving = false;
      }
    }

    async function removePassportRecord(rec) {
      if (!confirm('ลบรายการนี้ใช่หรือไม่?')) return;
      try {
        await Api.deletePassportRecord(rec.id || rec.dbId);
        showToast('ลบรายการเรียบร้อย');
        await loadPassportData();
      } catch (e) {
        showToast(`ลบไม่สำเร็จ: ${e.message}`, true);
      }
    }

    function openEditPassportRecord(rec) {
      if (rec.module === 'vaccine') openVaccineRecordSheet(rec);
      else if (rec.module === 'parasite') openParasiteRecordSheet(rec);
      else if (rec.module === 'illness') openIllnessRecordSheet(rec);
      else if (rec.module === 'weight') openWeightRecordSheet(rec);
      else openReminderRecordSheet(rec);
    }

    // Calendar Grid Computation for Section 5
    const calendarGrid = computed(() => {
      const y = calendarYear.value;
      const m = calendarMonth.value;
      const firstDay = new Date(y, m - 1, 1).getDay();
      const daysInMonth = new Date(y, m, 0).getDate();
      const remDates = new Set(recordsFor('reminder').map((r) => r.date));
      const cells = [];
      for (let i = 0; i < firstDay; i++) cells.push({ day: '', iso: null });
      for (let d = 1; d <= daysInMonth; d++) {
        const iso = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        cells.push({
          day: String(d),
          iso,
          hasReminder: remDates.has(iso),
          selected: selectedCalendarDayIso.value === iso,
        });
      }
      return cells;
    });

    function shiftCalendarMonth(delta) {
      const dt = new Date(calendarYear.value, calendarMonth.value - 1 + delta, 1);
      calendarYear.value = dt.getFullYear();
      calendarMonth.value = dt.getMonth() + 1;
      selectedCalendarDayIso.value = null;
    }

    // Weight Chart SVG for Section 6
    const weightChartSvg = computed(() => {
      const recs = [...recordsFor('weight')].sort((a, b) => String(a.date).localeCompare(String(b.date)));
      const pts = recs.map((r) => ({ date: r.date, val: Number(r.payload?.weightKg || 0) })).filter((p) => p.val > 0);
      if (!pts.length) return null;
      const maxW = Math.max(6.0, ...pts.map((p) => p.val + 1.2));
      const W = 580, H = 180, padX = 36, padY = 24;
      const toX = (i) => padX + (pts.length <= 1 ? (W - 2 * padX) / 2 : (i / (pts.length - 1)) * (W - 2 * padX));
      const toY = (v) => H - padY - (v / maxW) * (H - 2 * padY);
      const poly = pts.map((p, i) => `${toX(i).toFixed(1)},${toY(p.val).toFixed(1)}`).join(' ');
      const dots = pts.map((p, i) => ({ cx: toX(i), cy: toY(p.val), val: p.val.toFixed(2), date: formatShortThaiDate(p.date) }));
      return { W, H, poly, dots };
    });

    // ── Blood Lab OCR (54 Parameters) ────────────────────────────────────────
    const showBloodModal = ref(false);
    const bloodForm = reactive({
      dbId: null,
      editIdx: null,
      date: bangkokDateIso(0),
      labName: '',
      clinicName: '',
      notes: '',
      imageDataUrl: null,
      ocrBusy: false,
      ocrStatus: '',
      params: {},
    });

    function getReportParamVal(report, code) {
      const item = (report.items || []).find((i) => String(i.code).toUpperCase() === String(code).toUpperCase());
      return item ? Number(item.value) : null;
    }

    const sortedBloodParamKeys = computed(() => {
      return Object.keys(BLOOD_PARAM_META).sort((a, b) => {
        const ca = labReports.value.filter((r) => getReportParamVal(r, a) !== null).length;
        const cb = labReports.value.filter((r) => getReportParamVal(r, b) !== null).length;
        return cb - ca;
      });
    });

    const bloodChartData = computed(() => {
      const code = selectedGraphParam.value;
      const meta = BLOOD_PARAM_META[code] || BLOOD_PARAM_META.CREA;
      const pts = [];
      for (const r of labReports.value) {
        const v = getReportParamVal(r, code);
        if (v !== null) pts.push({ date: r.date, lab: r.labName || 'Lab', val: v });
      }
      const latest = pts.length ? pts[pts.length - 1].val : null;
      const prev = pts.length >= 2 ? pts[pts.length - 2].val : null;
      const pctDiff = (latest !== null && prev !== null && prev > 0) ? ((latest - prev) / prev) * 100 : null;
      let status = 'ปกติ (Normal)', statusColor = '#16A34A';
      if (latest !== null) {
        if (latest > meta.max) { status = 'สูงกว่าเกณฑ์ (HIGH)'; statusColor = '#DC2626'; }
        else if (latest < meta.min) { status = 'ต่ำกว่าเกณฑ์ (LOW)'; statusColor = '#2563EB'; }
      }
      if (!pts.length) return { meta, pts: [], latest, pctDiff, status, statusColor, svg: null };

      let minY = Math.min(meta.min * 0.6, ...pts.map((p) => p.val * 0.8));
      let maxY = Math.max(meta.max * 1.25, ...pts.map((p) => p.val * 1.15));
      if (minY < 0) minY = 0;
      if (maxY <= minY) maxY = minY + 10;
      const W = 640, H = 210, padX = 36, padY = 22;
      const toX = (i) => padX + (pts.length <= 1 ? (W - 2 * padX) / 2 : (i / (pts.length - 1)) * (W - 2 * padX));
      const toY = (v) => H - padY - ((v - minY) / (maxY - minY)) * (H - 2 * padY);

      const poly = pts.map((p, i) => `${toX(i).toFixed(1)},${toY(p.val).toFixed(1)}`).join(' ');
      const circles = pts.map((p, i) => ({
        cx: toX(i),
        cy: toY(p.val),
        val: p.val,
        date: p.date,
        abnormal: p.val > meta.max || p.val < meta.min,
      }));
      const refTop = toY(meta.max);
      const refBot = toY(meta.min);
      return {
        meta,
        pts,
        latest,
        pctDiff,
        status,
        statusColor,
        svg: { W, H, poly, circles, refTop, refHeight: Math.max(2, refBot - refTop) },
      };
    });

    function openBloodFormModal(editRep = null, idx = null) {
      bloodForm.dbId = editRep?.id || editRep?.dbId || null;
      bloodForm.editIdx = idx;
      bloodForm.date = editRep?.date || bangkokDateIso(0);
      bloodForm.labName = editRep?.labName || '';
      bloodForm.clinicName = editRep?.clinicName || '';
      bloodForm.notes = editRep?.notes || '';
      bloodForm.imageDataUrl = editRep?.imageDataUrl || null;
      bloodForm.ocrBusy = false;
      bloodForm.ocrStatus = '';
      bloodForm.params = {};
      for (const code of Object.keys(BLOOD_PARAM_META)) {
        const v = editRep ? getReportParamVal(editRep, code) : null;
        bloodForm.params[code] = v !== null ? String(v) : '';
      }
      showBloodModal.value = true;
    }

    async function handleBloodOcrFile(ev) {
      const file = ev.target.files?.[0];
      if (!file) return;
      bloodForm.ocrBusy = true;
      bloodForm.ocrStatus = 'กำลังสแกนใบผลเลือดด้วย AI OCR (65+ ค่า)...';
      const reader = new FileReader();
      reader.onload = async () => {
        const dataUrl = reader.result;
        bloodForm.imageDataUrl = dataUrl;
        try {
          const ocrBody = await Api.runBloodOcr(dataUrl, file.name);
          const aiData = ocrBody?.data || {};
          if (aiData.date) bloodForm.date = aiData.date;
          if (aiData.labName) bloodForm.labName = aiData.labName;
          if (aiData.clinicName) bloodForm.clinicName = aiData.clinicName;
          let count = 0;
          const values = aiData.values || {};
          for (const [k, v] of Object.entries(values)) {
            const up = k.toUpperCase();
            if (BLOOD_PARAM_META[up] && v !== null && v !== '') {
              bloodForm.params[up] = String(v);
              count++;
            }
          }
          bloodForm.ocrStatus = `✅ สแกนสำเร็จ ดึงค่าเลือดได้ ${count} รายการ (ตรวจสอบ/แก้ไขด้านล่างแล้วกดบันทึก)`;
        } catch (e) {
          bloodForm.ocrStatus = `⚠️ สแกน OCR ไม่สำเร็จ (${e.message}) — สามารถกรอกตัวเลขด้านล่างได้โดยตรง`;
        } finally {
          bloodForm.ocrBusy = false;
        }
      };
      reader.readAsDataURL(file);
    }

    async function submitBloodReport() {
      const items = [];
      for (const [code, meta] of Object.entries(BLOOD_PARAM_META)) {
        const raw = String(bloodForm.params[code] || '').trim();
        if (!raw) continue;
        const val = parseFloat(raw);
        if (isNaN(val)) continue;
        items.push({
          code,
          nameTh: meta.label,
          value: val,
          unit: meta.unit,
          refMin: meta.min,
          refMax: meta.max,
        });
      }
      if (!items.length) {
        showToast('กรุณากรอกค่าเลือดอย่างน้อย 1 รายการ', true);
        return;
      }
      const payload = {
        catId: activePassportCat.value.id,
        date: bloodForm.date,
        labName: bloodForm.labName || 'ห้องปฏิบัติการคลินิก',
        clinicName: bloodForm.clinicName || '',
        notes: bloodForm.notes || '',
        rapidTests: {},
        items,
        imageDataUrl: bloodForm.imageDataUrl,
      };
      try {
        await Api.saveLabReport(payload, bloodForm.dbId);
        showBloodModal.value = false;
        showToast('บันทึกใบผลเลือดเรียบร้อย');
        await loadPassportData();
      } catch (e) {
        showToast(`บันทึกไม่สำเร็จ: ${e.message}`, true);
      }
    }

    async function removeBloodReport(rep) {
      if (!confirm('ต้องการลบใบผลเลือดนี้ใช่หรือไม่?')) return;
      try {
        await Api.deleteLabReport(rep.id || rep.dbId);
        showToast('ลบใบผลเลือดแล้ว');
        await loadPassportData();
      } catch (e) {
        showToast(`ลบไม่สำเร็จ: ${e.message}`, true);
      }
    }

    // ── Tab 2: Manage Tab (Cats, Devices, Unknown Sessions, Foods) ───────────
    const manageSub = ref('cats');
    const mgmtCats = ref([]);
    const mgmtDevices = ref([]);
    const mgmtUnknowns = ref([]);
    const mgmtFoods = ref([]);
    const mgmtLoading = ref(false);

    const showCatModal = ref(false);
    const catForm = reactive({ id: null, name: '', breed: '', weightKg: '', ckdStage: '', rfidTagId: '' });

    const showClaimModal = ref(false);
    const claimForm = reactive({ mac: '', name: '', assignedCatId: '' });

    const showFoodModal = ref(false);
    const foodForm = reactive({ id: null, name: '', brand: '', kcalPer100g: '', moisturePct: '', proteinPct: '', phosphorusPct: '' });

    async function loadManageData() {
      if (!ownerId.value) return;
      mgmtLoading.value = true;
      try {
        const [c, d, u, f] = await Promise.all([
          Api.fetchMgmtCats(ownerId.value),
          Api.fetchMgmtDevices(ownerId.value),
          Api.fetchUnknownSessions(ownerId.value),
          Api.fetchFoods(),
        ]);
        mgmtCats.value = c;
        mgmtDevices.value = d;
        mgmtUnknowns.value = u;
        mgmtFoods.value = f;
      } finally {
        mgmtLoading.value = false;
      }
    }

    function openAddOrEditCat(cat = null) {
      catForm.id = cat?.id || null;
      catForm.name = cat?.name || '';
      catForm.breed = cat?.breed || '';
      catForm.weightKg = cat?.weightAvg_g ? (Number(cat.weightAvg_g) / 1000).toFixed(2) : '';
      catForm.ckdStage = cat?.ckdStage || '';
      catForm.rfidTagId = cat?.rfidTagId || '';
      showCatModal.value = true;
    }

    async function submitCatForm() {
      if (!catForm.name.trim()) return showToast('กรุณาระบุชื่อแมว', true);
      const payload = {
        ownerId: ownerId.value,
        name: catForm.name.trim(),
        breed: catForm.breed.trim() || null,
        weightAvg_g: catForm.weightKg ? Math.round(parseFloat(catForm.weightKg) * 1000) : null,
        ckdStage: catForm.ckdStage.trim() || null,
      };
      try {
        if (catForm.id) {
          await Api.updateCat(catForm.id, payload);
          if (catForm.rfidTagId !== undefined) {
            await Api.updateCatRfid(catForm.id, catForm.rfidTagId.trim() || null);
          }
        } else {
          await Api.createCat(payload);
        }
        showCatModal.value = false;
        showToast('บันทึกข้อมูลแมวสำเร็จ');
        await Promise.all([loadManageData(), loadHomeSummary()]);
      } catch (e) {
        showToast(`บันทึกไม่สำเร็จ: ${e.message}`, true);
      }
    }

    function openClaimDeviceModal() {
      claimForm.mac = '';
      claimForm.name = '';
      claimForm.assignedCatId = mgmtCats.value[0]?.id || '';
      showClaimModal.value = true;
    }

    async function submitClaimDevice() {
      if (!claimForm.mac.trim()) return showToast('กรุณากรอก MAC Address', true);
      try {
        await Api.claimDevice({
          ownerId: ownerId.value,
          mac: claimForm.mac,
          name: claimForm.name.trim() || null,
          assignedCatId: claimForm.assignedCatId ? Number(claimForm.assignedCatId) : null,
        });
        showClaimModal.value = false;
        showToast('ผูกอุปกรณ์สำเร็จ');
        await Promise.all([loadManageData(), loadHomeSummary()]);
      } catch (e) {
        showToast(`ผูกอุปกรณ์ไม่สำเร็จ: ${e.message}`, true);
      }
    }

    async function handleAssignDeviceCat(dev, newCatId) {
      try {
        const val = newCatId ? Number(newCatId) : null;
        await Api.updateDeviceSettings(dev.id, { assignedCatId: val });
        showToast('อัปเดตการผูกแมวกับอุปกรณ์แล้ว');
        await Promise.all([loadManageData(), loadHomeSummary()]);
      } catch (e) {
        showToast(`อัปเดตไม่สำเร็จ: ${e.message}`, true);
      }
    }

    async function handleUnbindDevice(dev) {
      if (!confirm(`ยกเลิกการผูกอุปกรณ์ ${dev.name || dev.macAddress} ใช่หรือไม่?`)) return;
      try {
        await Api.unbindDevice(dev.id);
        showToast('ยกเลิกการผูกอุปกรณ์แล้ว');
        await Promise.all([loadManageData(), loadHomeSummary()]);
      } catch (e) {
        showToast(`ยกเลิกไม่สำเร็จ: ${e.message}`, true);
      }
    }

    async function handleAssignUnknown(sess, catId) {
      if (!catId) return;
      try {
        await Api.assignUnknownSession(sess.id, Number(catId), sess.type);
        showToast('ระบุเจ้าของกิจกรรมเรียบร้อย');
        await Promise.all([loadManageData(), loadHomeSummary()]);
      } catch (e) {
        showToast(`ไม่สำเร็จ: ${e.message}`, true);
      }
    }

    function openAddOrEditFood(f = null) {
      foodForm.id = f?.id || null;
      foodForm.name = f?.name || '';
      foodForm.brand = f?.brand || '';
      foodForm.kcalPer100g = f?.kcalPer100g ?? '';
      foodForm.moisturePct = f?.moisturePct ?? '';
      foodForm.proteinPct = f?.proteinPct ?? '';
      foodForm.phosphorusPct = f?.phosphorusPct ?? '';
      showFoodModal.value = true;
    }

    async function submitFoodForm() {
      if (!foodForm.name.trim()) return showToast('กรุณากรอกชื่อสูตรอาหาร', true);
      const payload = {
        name: foodForm.name.trim(),
        brand: foodForm.brand.trim() || null,
        kcalPer100g: foodForm.kcalPer100g !== '' ? Number(foodForm.kcalPer100g) : null,
        moisturePct: foodForm.moisturePct !== '' ? Number(foodForm.moisturePct) : null,
        proteinPct: foodForm.proteinPct !== '' ? Number(foodForm.proteinPct) : null,
        phosphorusPct: foodForm.phosphorusPct !== '' ? Number(foodForm.phosphorusPct) : null,
      };
      try {
        if (foodForm.id) await Api.updateFood(foodForm.id, payload);
        else await Api.createFood(payload);
        showFoodModal.value = false;
        showToast('บันทึกสูตรอาหารแล้ว');
        await loadManageData();
      } catch (e) {
        showToast(`บันทึกไม่สำเร็จ: ${e.message}`, true);
      }
    }

    // ── Tab 3: AI Training Tab ───────────────────────────────────────────────
    const aiSessions = ref([]);
    const aiLoading = ref(false);
    const aiPointsMap = reactive({});

    async function loadAiSessions() {
      if (!ownerId.value) return;
      aiLoading.value = true;
      try {
        const [raw, devs] = await Promise.all([
          Api.fetchRawSessions({ unlabeled: true, padType: 'bow', limit: 35 }),
          Api.fetchMgmtDevices(ownerId.value),
        ]);
        const myIds = new Set(devs.map((d) => Number(d.id)));
        const myMacs = new Set(devs.map((d) => String(d.macAddress || '').toUpperCase()));
        const filtered = raw.filter((s) => myIds.has(Number(s.deviceId)) || myMacs.has(String(s.macAddress || '').toUpperCase()));
        aiSessions.value = filtered.length ? filtered : raw;
        for (const s of aiSessions.value.slice(0, 12)) {
          loadAiSessionPoints(s.id);
        }
      } finally {
        aiLoading.value = false;
      }
    }

    async function loadAiSessionPoints(id) {
      if (aiPointsMap[id]) return;
      const pts = await Api.fetchRawSessionPoints(id).catch(() => []);
      aiPointsMap[id] = pts;
    }

    function buildAiWaveformSvg(id) {
      const pts = aiPointsMap[id];
      if (!pts || !pts.length) return null;
      const vals = pts.map((p) => {
        if (Array.isArray(p)) {
          const tot = Number(p[1] || 0);
          const cSum = Math.abs(p[2] || 0) + Math.abs(p[3] || 0) + Math.abs(p[4] || 0) + Math.abs(p[5] || 0);
          return tot >= cSum * 0.7 ? tot : cSum;
        }
        return Number(p.total ?? p.net_total_g ?? 0);
      });
      const maxV = Math.max(...vals, 100);
      const minV = Math.min(0, ...vals);
      const W = 480, H = 76, pad = 6;
      const toX = (i) => pad + (vals.length <= 1 ? (W - 2 * pad) / 2 : (i / (vals.length - 1)) * (W - 2 * pad));
      const toY = (v) => H - pad - ((v - minV) / (maxV - minV || 1)) * (H - 2 * pad);
      const poly = vals.map((v, i) => `${toX(i).toFixed(1)},${toY(v).toFixed(1)}`).join(' ');
      return { poly };
    }

    async function handleLabelAiSession(id, wasteType) {
      try {
        await Api.labelRawSession(id, wasteType);
        aiSessions.value = aiSessions.value.filter((s) => s.id !== id);
        showToast('บันทึกป้ายกำกับ AI แล้ว');
      } catch (e) {
        showToast(`บันทึกไม่สำเร็จ: ${e.message}`, true);
      }
    }

    async function handleDeleteAiSession(id) {
      if (!confirm('ลบ Session นี้ออกจากฐานข้อมูลใช่หรือไม่?')) return;
      try {
        await Api.deleteRawSession(id);
        aiSessions.value = aiSessions.value.filter((s) => s.id !== id);
        showToast('ลบ Session แล้ว');
      } catch (e) {
        showToast(`ลบไม่สำเร็จ: ${e.message}`, true);
      }
    }

    // ── Tab 4: 4-Limb Stance Analyzer (Companion Stance Analyzer Clinical) ───
    const stanceSessions = ref([]);
    const selectedStanceIdx = ref(0);
    const stanceSamples = ref([]);
    const stanceLoading = ref(false);
    const showAllStanceSamples = ref(false);

    function isCatStandingSession(s) {
      const act = String(s.activity || '').trim();
      if (['Waste Removed', 'Sand Added', 'Litter Box Removed', 'No Change', 'Clean', 'Scoop'].includes(act)) {
        return false;
      }
      const w = Number(s.weight_g ?? s.catWeight_g ?? 0);
      return w >= 100.0;
    }

    function applyTwoStageTrimSelection(rows) {
      const n = rows.length;
      for (let i = 0; i < n; i++) rows[i].selected = true;
      if (n >= 4) {
        let tCut = Math.round(n * 0.10);
        if (tCut < 1) tCut = 1;
        if (tCut * 2 >= n) tCut = Math.floor((n - 1) / 2);
        for (let i = 0; i < tCut; i++) {
          rows[i].selected = false;
          rows[n - 1 - i].selected = false;
        }
      }
      const activeMid = rows.filter((r) => r.selected).sort((a, b) => a.totalG - b.totalG);
      if (activeMid.length >= 3) {
        let vCut = Math.round(activeMid.length * 0.10);
        if (vCut < 1) vCut = 1;
        if (vCut * 2 >= activeMid.length) vCut = Math.floor((activeMid.length - 1) / 2);
        for (let i = 0; i < vCut; i++) {
          activeMid[i].selected = false;
          activeMid[activeMid.length - 1 - i].selected = false;
        }
      }
      if (rows.length > 0 && !rows.some((r) => r.selected)) {
        rows[Math.floor(rows.length / 2)].selected = true;
      }
    }

    async function loadStanceSessions(silent = false) {
      if (!ownerId.value) return;
      if (!silent) stanceLoading.value = true;
      try {
        const [allRaw, devs] = await Promise.all([
          Api.fetchRawSessions({ unlabeled: false, padType: 'bow', limit: 40 }),
          Api.fetchMgmtDevices(ownerId.value),
        ]);
        const myIds = new Set(devs.map((d) => Number(d.id)));
        const myMacs = new Set(devs.map((d) => String(d.macAddress || '').toUpperCase()));
        let filtered = allRaw.filter((s) => myIds.has(Number(s.deviceId)) || myMacs.has(String(s.macAddress || '').toUpperCase()));
        if (!filtered.length) filtered = allRaw;
        const standing = filtered.filter(isCatStandingSession);
        if (standing.length) filtered = standing;

        const newestId = filtered[0]?.id;
        const currentTopId = stanceSessions.value[0]?.id;
        if (silent && newestId === currentTopId) return;

        stanceSessions.value = filtered;
        selectedStanceIdx.value = 0;
        if (filtered.length) {
          await loadStanceSessionPoints(filtered[0]);
        }
      } finally {
        if (!silent) stanceLoading.value = false;
      }
    }

    async function loadStanceSessionPoints(session) {
      if (!session?.id) return;
      stanceLoading.value = true;
      try {
        const pts = await Api.fetchRawSessionPoints(session.id);
        const reportedW = Number(session.weight_g ?? session.catWeight_g ?? session.grossWeight_g ?? 0);
        const parsed = [];
        let idx = 1;
        for (const p of pts) {
          let tMs = 0, tot = 0, fl = 0, fr = 0, rl = 0, rr = 0;
          if (Array.isArray(p) && p.length >= 6) {
            tMs = Number(p[0]); tot = Number(p[1]); fl = Number(p[2]); fr = Number(p[3]); rl = Number(p[4]); rr = Number(p[5]);
          } else if (p && typeof p === 'object') {
            tMs = Number(p.t_ms || 0);
            tot = Number(p.total ?? p.net_total_g ?? 0);
            fl = Number(p.fl ?? p.fl_g ?? 0);
            fr = Number(p.fr ?? p.fr_g ?? 0);
            rl = Number(p.rl ?? p.rl_g ?? 0);
            rr = Number(p.rr ?? p.rr_g ?? 0);
          }
          const cornerSum = Math.abs(fl) + Math.abs(fr) + Math.abs(rl) + Math.abs(rr);
          const effectiveTot = tot >= cornerSum * 0.70 ? tot : cornerSum;
          if (effectiveTot >= 100.0 && cornerSum >= 50.0) {
            const safeSum = Math.max(0.1, cornerSum);
            const lfPct = Math.round((Math.abs(fl) / safeSum) * 100);
            const rfPct = Math.round((Math.abs(fr) / safeSum) * 100);
            const lrPct = Math.round((Math.abs(rl) / safeSum) * 100);
            const rrPct = Math.max(0, Math.min(100, 100 - lfPct - rfPct - lrPct));
            parsed.push({
              index: idx++,
              tMs,
              lfG: Math.abs(fl),
              rfG: Math.abs(fr),
              lrG: Math.abs(rl),
              rrG: Math.abs(rr),
              totalG: effectiveTot,
              lfPct,
              rfPct,
              lrPct,
              rrPct,
              weightKg: (effectiveTot / 1000).toFixed(2),
              selected: true,
            });
          }
        }

        if (parsed.length) {
          const maxObsG = Math.max(...parsed.map((r) => r.totalG));
          const refSteadyG = reportedW >= 100.0 ? reportedW : maxObsG;
          const minFullStandG = refSteadyG * 0.75;
          const fullStand = parsed.filter((r) => r.totalG >= minFullStandG);
          const finalRows = fullStand.length ? fullStand : parsed;
          applyTwoStageTrimSelection(finalRows);
          stanceSamples.value = finalRows;
        } else {
          stanceSamples.value = [];
        }
      } finally {
        stanceLoading.value = false;
      }
    }

    function autoSelectSteadyStance() {
      applyTwoStageTrimSelection(stanceSamples.value);
    }
    function selectAllStance(val) {
      for (const s of stanceSamples.value) s.selected = val;
    }

    function limbCue(pct, norm) {
      const diff = pct - norm;
      if (diff >= 3) {
        return { bg: '#1E90FF', text: '#FFFFFF', border: '#1D4ED8', status: `รับน้ำหนักเกินเกณฑ์ (+${diff}%)` };
      } else if (diff <= -6) {
        return { bg: '#DC2626', text: '#FFFFFF', border: '#991B1B', status: `ลงน้ำหนักน้อยมาก (${diff}%)` };
      } else if (diff <= -3) {
        return { bg: '#EA580C', text: '#FFFFFF', border: '#9A3412', status: `ลงน้ำหนักน้อยกว่าเกณฑ์ (${diff}%)` };
      }
      return { bg: '#FFFFFF', text: '#1E293B', border: '#991B1B', status: `ปกติ (เกณฑ์ ${norm}%)` };
    }

    const stanceMetrics = computed(() => {
      const active = stanceSamples.value.filter((s) => s.selected);
      if (!active.length) {
        return {
          lfPct: 0, rfPct: 0, lrPct: 0, rrPct: 0,
          avgKg: '0.00', avgLb: '0.0',
          cogX: 0, cogY: 0,
          frontSi: '0.0', rearSi: '0.0',
          isNormal: true,
          cueLF: limbCue(30, 30), cueRF: limbCue(30, 30), cueLR: limbCue(20, 20), cueRR: limbCue(20, 20),
          assessments: ['กรุณาเลือกจุดข้อมูลในตารางอย่างน้อย 1 จุด หรือกดปุ่ม AUTO STEADY'],
        };
      }
      let sumLf = 0, sumRf = 0, sumLr = 0, sumRr = 0, sumTot = 0;
      for (const s of active) {
        sumLf += s.lfG; sumRf += s.rfG; sumLr += s.lrG; sumRr += s.rrG; sumTot += s.totalG;
      }
      const n = active.length;
      const avgLf = sumLf / n, avgRf = sumRf / n, avgLr = sumLr / n, avgRr = sumRr / n, avgTot = sumTot / n;
      const denom = Math.max(0.1, avgLf + avgRf + avgLr + avgRr);
      const lfPct = Math.round((avgLf / denom) * 100);
      const rfPct = Math.round((avgRf / denom) * 100);
      const lrPct = Math.round((avgLr / denom) * 100);
      const rrPct = Math.max(0, Math.min(100, 100 - lfPct - rfPct - lrPct));

      const cogX = Math.max(-100, Math.min(100, (((avgRf + avgRr) - (avgLf + avgLr)) / denom) * 100));
      const cogY = Math.max(-100, Math.min(100, (((avgLf + avgRf) - (avgLr + avgRr)) / denom) * 100));

      const fMean = 0.5 * (avgLf + avgRf);
      const rMean = 0.5 * (avgLr + avgRr);
      const frontSi = fMean > 0.1 ? (Math.abs(avgLf - avgRf) / fMean) * 100 : 0;
      const rearSi = rMean > 0.1 ? (Math.abs(avgLr - avgRr) / rMean) * 100 : 0;

      const avgKg = avgTot / 1000;
      const avgLb = avgKg * 2.20462262;

      const frontSum = lfPct + rfPct;
      const rearSum = lrPct + rrPct;
      const notes = [];

      if (rearSum <= 32 && Math.abs(lrPct - rrPct) <= 4) {
        notes.push(`พบการถ่ายน้ำหนักหนีจากขาหลังทั้ง 2 ข้างไปขาหน้า (Rear Total = ${rearSum}% < เกณฑ์ 40%, Front Total = ${frontSum}%) — สงสัยภาวะข้อสะโพกเสื่อม 2 ข้าง (Bilateral Hip Dysplasia / Stifle OA) หรือปวดหลังส่วนเอว-ก้นกบ (Lumbosacral Stenosis)`);
      } else if (frontSum <= 52 && Math.abs(lfPct - rfPct) <= 4) {
        notes.push(`พบการถ่ายน้ำหนักหนีจากขาหน้าทั้ง 2 ข้างไปขาหลัง (Front Total = ${frontSum}% < เกณฑ์ 60%, Rear Total = ${rearSum}%) — สงสัยภาวะข้อศอกเสื่อมทั้ง 2 ข้าง (Bilateral Elbow OA)`);
      }

      function checkLimb(code, nameTh, pct, norm, comp, diseases) {
        const drop = norm - pct;
        if (drop >= 10) {
          notes.push(`🔴 [Grade 4 Severe] ${nameTh} (${code} = ${pct}%, ลดลง -${drop}% จากเกณฑ์ ${norm}%) ลงน้ำหนักน้อยมากผิดปกติ (ถ่ายน้ำหนักชดเชยไปที่ ${comp}) — สงสัย ${diseases} ระยะรุนแรง/เฉียบพลัน`);
        } else if (drop >= 6) {
          notes.push(`🟠 [Grade 2–3 Moderate] ${nameTh} (${code} = ${pct}%, ลดลง -${drop}% จากเกณฑ์ ${norm}%) ลงน้ำหนักลดลงชัดเจน (ถ่ายน้ำหนักชดเชยไปที่ ${comp}) — สงสัย ${diseases}`);
        } else if (drop >= 3) {
          notes.push(`🟡 [Grade 1 Mild/Subclinical] ${nameTh} (${code} = ${pct}%, ลดลง -${drop}% จากเกณฑ์ ${norm}%) เริ่มถ่ายน้ำหนักออกเล็กน้อย — เฝ้าระวัง ${diseases} ระยะเริ่มต้น`);
        }
      }

      checkLimb('LR', 'ขาหลังซ้าย', lrPct, 20, `ขาหน้าขวา RF (${rfPct}%) / ขาหลังขวา RR (${rrPct}%)`, 'เอ็นไขว้หน้าเข่าซ้ายขาด (CrCL), ลูกสะบ้าเคลื่อน (Patellar Luxation), หรือข้อสะโพกซ้ายเสื่อม');
      checkLimb('RR', 'ขาหลังขวา', rrPct, 20, `ขาหน้าซ้าย LF (${lfPct}%) / ขาหลังซ้าย LR (${lrPct}%)`, 'เอ็นไขว้หน้าเข่าขวาขาด (CrCL), ลูกสะบ้าเคลื่อน (Patellar Luxation), หรือข้อสะโพกขวาเสื่อม');
      checkLimb('LF', 'ขาหน้าซ้าย', lfPct, 30, `ขาหน้าขวา RF (${rfPct}%) / ขาหลัง (${rearSum}%)`, 'ข้อศอกซ้ายเสื่อม (Elbow OA/Dysplasia), เอ็นหัวไหล่ซ้ายอักเสบ, หรือเจ็บอุ้งเท้าซ้าย');
      checkLimb('RF', 'ขาหน้าขวา', rfPct, 30, `ขาหน้าซ้าย LF (${lfPct}%) / ขาหลัง (${rearSum}%)`, 'ข้อศอกขวาเสื่อม (Elbow OA/Dysplasia), เอ็นหัวไหล่ขวาอักเสบ, หรือเจ็บอุ้งเท้าขวา');

      if (!notes.length) {
        notes.push(`🟢 [Grade 0 Normal] สมดุลการลงน้ำหนักทั้ง 4 ขาอยู่ในเกณฑ์ปกติ (ขาหน้ารวม ${frontSum}% [เกณฑ์ 60%: LF 30% / RF 30%] · ขาหลังรวม ${rearSum}% [เกณฑ์ 40%: LR 20% / RR 20%]) ไม่พบภาวะถ่ายน้ำหนักหนีจากอาการปวดข้อ`);
      }

      const isNormal = frontSi < 10 && rearSi < 10 && Math.abs(lfPct - 30) < 3 && Math.abs(rfPct - 30) < 3 && Math.abs(lrPct - 20) < 3 && Math.abs(rrPct - 20) < 3;

      return {
        lfPct, rfPct, lrPct, rrPct,
        avgKg: avgKg.toFixed(2),
        avgLb: avgLb.toFixed(1),
        cogX, cogY,
        frontSi: frontSi.toFixed(1),
        rearSi: rearSi.toFixed(1),
        isNormal,
        cueLF: limbCue(lfPct, 30),
        cueRF: limbCue(rfPct, 30),
        cueLR: limbCue(lrPct, 20),
        cueRR: limbCue(rrPct, 20),
        assessments: notes,
      };
    });

    const visibleStanceRows = computed(() => {
      if (showAllStanceSamples.value || stanceSamples.value.length <= 8) return stanceSamples.value;
      return stanceSamples.value.slice(0, 8);
    });

    // ── Tab 5: Settings Tab ──────────────────────────────────────────────────
    const settingsName = ref('');
    const settingsSaving = ref(false);

    async function saveOwnerDisplayName() {
      if (!settingsName.value.trim()) return showToast('กรุณาระบุชื่อ', true);
      settingsSaving.value = true;
      try {
        await Api.updateOwner(ownerId.value, settingsName.value.trim());
        if (summary.value) {
          summary.value.ownerName = settingsName.value.trim();
          if (summary.value.owner) summary.value.owner.name = settingsName.value.trim();
        }
        showToast('บันทึกชื่อเจ้าของเรียบร้อย');
      } catch (e) {
        showToast(`บันทึกไม่สำเร็จ: ${e.message}`, true);
      } finally {
        settingsSaving.value = false;
      }
    }

    // ── Auth Handlers ────────────────────────────────────────────────────────
    async function submitAuth() {
      authError.value = '';
      authLoading.value = true;
      try {
        if (authForm.manualOwnerId && authMode.value === 'ownerId') {
          const id = parseInt(authForm.manualOwnerId, 10);
          const owner = await Api.fetchOwner(id);
          saveAuthSession('owner-direct-token', owner);
          ownerId.value = owner.id;
        } else if (authMode.value === 'login') {
          const res = await Api.login(authForm.email, authForm.password);
          saveAuthSession(res.token, res.owner);
          ownerId.value = res.owner.id;
        } else {
          const res = await Api.register(authForm.name, authForm.email, authForm.password, authForm.phone);
          saveAuthSession(res.token, res.owner);
          ownerId.value = res.owner.id;
        }
        await loadHomeSummary();
      } catch (e) {
        authError.value = e.message || 'เข้าสู่ระบบไม่สำเร็จ';
      } finally {
        authLoading.value = false;
      }
    }

    function handleLogout() {
      clearAuthSession();
      ownerId.value = null;
      summary.value = null;
    }

    function switchTab(idx) {
      activeTab.value = idx;
      window.scrollTo({ top: 0, behavior: 'instant' });
      if (idx === 0) loadHomeSummary();
      else if (idx === 1) loadPassportData();
      else if (idx === 2) loadManageData();
      else if (idx === 3) loadAiSessions();
      else if (idx === 4) loadStanceSessions();
    }

    watch(passportCatIdx, () => {
      if (activeTab.value === 1) loadPassportData();
    });

    onMounted(() => {
      updateClock();
      clockTimer = setInterval(updateClock, 1000);
      stanceTimer = setInterval(() => {
        if (activeTab.value === 4 && ownerId.value) loadStanceSessions(true);
      }, 6000);
      if (ownerId.value) {
        loadHomeSummary();
      }
    });

    onUnmounted(() => {
      if (clockTimer) clearInterval(clockTimer);
      if (stanceTimer) clearInterval(stanceTimer);
    });

    return {
      // Catalogs & Helpers
      BLOOD_PARAM_META, BLOOD_GROUPS,
      CORE_VACCINE_DISEASES, OPTIONAL_VACCINE_DISEASES, VACCINE_PRODUCTS,
      MAIN_PARASITES, SUB_PARASITES, PARASITE_PRODUCTS,
      DEFAULT_SYMPTOMS, VET_DIAGNOSES, CAT_FOOD_BRANDS, BCS_ITEMS,
      REMINDER_TYPES, ADVANCE_NOTICE_OPTIONS,
      formatShortThaiDate, formatFullThaiDate, computeCoverageStatus,
      AI_LABELS, ORTHO_GRADES, ORTHO_PATTERNS, ORTHO_REFERENCES,
      shortTime,

      // Auth & Global
      ownerId, ownerDisplayName, authMode, authForm, authLoading, authError, submitAuth, handleLogout,
      activeTab, switchTab, clockStr, toastMsg, toastError,

      // Home
      summary, homeLoading, homeError, dateOffset, dateLabel, changeDate,
      riskFilter, evaluatedCats, filteredCats, safetyCounts, catBundles,
      loadHomeSummary, handleDeviceCommand, cmdBusy, buildHydrationSvg,

      // Pet Passport Overview & Views
      passportCatIdx, passportSection, activePassportCat,
      labReports, passportRecords, passportLoading, countMod, recordsFor,
      latestPassportWeightKg, removePassportRecord, openEditPassportRecord,
      calendarYear, calendarMonth, selectedCalendarDayIso, calendarGrid, shiftCalendarMonth,
      weightChartSvg,

      // Gemini AI Key Config
      showGeminiKeyModal, geminiConfig, openGeminiApiKeyDialog, saveGeminiApiKey,

      // 1. Vaccine Sheet & Catalog Picker
      showVaccineModal, vaccineForm, openVaccineRecordSheet, onVaccineDateChange,
      addVaccineItem, handleVaccineStickerUpload, getDiseaseName, submitVaccineRecord,
      showVaccinePickerModal, vaccinePickerQuery, filteredVaccineCatalog, openVaccineProductPicker, selectVaccineFromCatalog,

      // 2. Parasite Sheet & Catalog Picker
      showParasiteModal, parasiteForm, openParasiteRecordSheet, onParasiteDateChange,
      addParasiteItem, handleParasiteBoxUpload, submitParasiteRecord,
      showParasitePickerModal, parasitePickerQuery, filteredParasiteCatalog, openParasiteProductPicker, selectParasiteFromCatalog,

      // 3. Illness Sheet & AI Ambient Vet Scribe
      showIllnessModal, illnessForm, vetScribeDemos, openIllnessRecordSheet,
      toggleSymptomChip, addCustomSymptomChip, handleIllnessImageUpload,
      handleIllnessAudioUpload, toggleMicRecording, applyVetScribeDemo, runVetScribe, submitIllnessRecord,

      // 4. Weight Sheet & BCS + Food Picker
      showWeightModal, weightForm, openWeightRecordSheet, stepWeight,
      showFoodPickerModal, foodPickerQuery, foodPickerCatalog, toggleFoodSelection, addCustomFoodBrand, submitWeightRecord,

      // 5. Reminder Sheet + Summary Step
      showReminderModal, reminderForm, openReminderRecordSheet, submitReminderRecord,

      // 6. Blood Lab OCR (54 Parameters)
      selectedGraphParam, selectedReportIdx, sortedBloodParamKeys, bloodChartData,
      showBloodModal, bloodForm, openBloodFormModal, handleBloodOcrFile, submitBloodReport, removeBloodReport,

      // Manage
      manageSub, mgmtCats, mgmtDevices, mgmtUnknowns, mgmtFoods, mgmtLoading, loadManageData,
      showCatModal, catForm, openAddOrEditCat, submitCatForm,
      showClaimModal, claimForm, openClaimDeviceModal, submitClaimDevice,
      handleAssignDeviceCat, handleUnbindDevice, handleAssignUnknown,
      showFoodModal, foodForm, openAddOrEditFood, submitFoodForm,

      // AI Training
      aiSessions, aiLoading, loadAiSessions, buildAiWaveformSvg,
      handleLabelAiSession, handleDeleteAiSession,

      // Stance 4 ขา
      stanceSessions, selectedStanceIdx, stanceSamples, stanceLoading,
      showAllStanceSamples, visibleStanceRows, stanceMetrics,
      loadStanceSessions, loadStanceSessionPoints, autoSelectSteadyStance, selectAllStance,

      // Settings
      settingsName, settingsSaving, saveOwnerDisplayName,
    };
  },
};

createApp(App).mount('#app');
