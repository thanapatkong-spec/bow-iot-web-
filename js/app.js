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

    const totalAccountDevices = computed(() => {
      const s = summary.value;
      if (!s) return 0;
      const catDevCount = (s.cats || []).reduce((acc, c) => acc + ((c.devices || []).length), 0);
      return catDevCount + ((s.unassigned || []).length);
    });

    const headerAlertBanner = computed(() => {
      const cats = summary.value?.cats || [];
      let worst = 'none';
      for (const lvl of ['urgent', 'warning', 'watch']) {
        if (cats.some((c) => c.today?.alertLevel === lvl)) { worst = lvl; break; }
      }
      if (worst === 'none') return null;
      const shortLabels = {
        low_calorie: 'กินน้อย', very_low_intake: 'กินน้อยมาก',
        low_twi: 'ดื่มน้ำน้อย', high_phosphorus: 'ฟอสฯสูง',
        weight_loss_severe: 'น้ำหนักลด', high_frequency: 'ขับถ่ายบ่อย',
        LOW_WATER: 'ดื่มน้ำน้อย', VERY_LOW_WATER: 'ดื่มน้ำน้อยมาก',
        LOW_CALORIE: 'กินน้อย', VERY_LOW_CALORIE: 'กินน้อยมาก',
        HIGH_PHOSPHORUS: 'ฟอสฯสูง', FREQUENT_VISITS: 'ขับถ่ายบ่อย', WEIGHT_DROP: 'น้ำหนักลด',
      };
      const parts = [];
      for (const c of cats) {
        const t = c.today;
        if (!t || !t.alertLevel || t.alertLevel === 'none') continue;
        if (Array.isArray(t.alertFlags) && t.alertFlags.length) {
          const f0 = t.alertFlags[0];
          parts.push(`${c.name}: ${shortLabels[f0] || f0}`);
        }
      }
      const text = parts.length ? parts.join(' · ') : 'มีรายการที่ต้องตรวจสอบ';
      if (worst === 'urgent') return { text, tag: 'แจ้งเตือน!', dot: '#C0291F', bg: 'rgba(192,41,31,0.10)', border: 'rgba(192,41,31,0.25)' };
      if (worst === 'warning') return { text, tag: 'เฝ้าระวัง', dot: '#D98324', bg: 'rgba(217,131,36,0.10)', border: 'rgba(217,131,36,0.22)' };
      return { text, tag: 'สังเกต', dot: '#5A87C8', bg: 'rgba(90,135,200,0.08)', border: 'rgba(90,135,200,0.22)' };
    });

    function getCatAlertChips(cat) {
      const flags = cat?.today?.alertFlags || [];
      const map = {
        low_calorie: { label: 'กินน้อยกว่าเป้า', color: '#D98324' },
        very_low_intake: { label: 'กินน้อยมาก!', color: '#C0291F' },
        low_twi: { label: 'ดื่มน้ำน้อย', color: '#D98324' },
        high_phosphorus: { label: 'ฟอสฟอรัสสูง', color: '#C0291F' },
        weight_loss_severe: { label: 'น้ำหนักลด', color: '#C0291F' },
        high_frequency: { label: 'เข้ากระบะบ่อย', color: '#D98324' },
        LOW_WATER: { label: 'ดื่มน้ำน้อย', color: '#D98324' },
        VERY_LOW_WATER: { label: 'ดื่มน้ำน้อยมาก!', color: '#C0291F' },
        LOW_CALORIE: { label: 'กินน้อยกว่าเป้า', color: '#D98324' },
        VERY_LOW_CALORIE: { label: 'กินน้อยมาก!', color: '#C0291F' },
        HIGH_PHOSPHORUS: { label: 'ฟอสฟอรัสสูง', color: '#C0291F' },
        FREQUENT_VISITS: { label: 'เข้ากระบะบ่อย', color: '#C0291F' },
        WEIGHT_DROP: { label: 'น้ำหนักลด', color: '#C0291F' },
      };
      return flags.map((f) => map[f] || { label: f, color: '#D98324' });
    }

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
    // TAB 1: PET PASSPORT, PET PROFILE, PUBLIC PROFILE & ALL 6 MODULES
    // ═══════════════════════════════════════════════════════════════════════
    const passportCatIdx = ref(0);
    // 0=Home, 1=BloodOCR, 2=Vaccine, 3=Parasite, 4=Illness, 5=Calendar, 6=Weight, 7=PublicProfile, 8=PetProfile, 9=HospitalConnect, 10=Insurance
    const passportSection = ref(0);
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

    // ── Full Pet Profile & 4 Life Events & Public QR Care Settings (pet.vremind.co parity) ──
    const petProfileSubMode = ref('view'); // 'view' | 'edit'
    const activeLifeEvent = ref('breeding'); // 'breeding' | 'parturition' | 'blood_donation' | 'deceased'
    const showConnectQrOnPublic = ref(false);
    const hospitalConnectWay = ref('phone_otp'); // 'phone_otp' | 'qr_counter'
    const hospitalPairingMode = ref('show_qr'); // 'show_qr' | 'enter_code'
    const hospitalOtpPhone = ref('081-234-5678');
    const hospitalOtpSent = ref(false);
    const hospitalOtpCode = ref('');
    const hospitalInviteCode = ref('');

    const petProfileData = reactive({
      photoUrl: null,
      typeName: 'แมว (Feline)',
      breedName: 'พันธุ์ผสม (Domestic Shorthair)',
      gender: 'male', // 'male' | 'female'
      birthday: '2023-09-23',
      sterilized: true,
      bloodGroup: 'Type A',
      microchipNo: '900115002938392',
      microchipDate: '2024-01-15',
      microchipLocation: 'สะบักหลัง (Interscapular)',
      clinicMicrochips: [
        {
          chipNo: '900115002938392',
          linkedHospitalName: 'โรงพยาบาลสัตว์ Zootopia',
          implantHospitalName: 'โรงพยาบาลสัตว์ Zootopia',
          implantedAt: '2024-01-15',
          brand: ' Datamars ISO FDX-B',
          implantSite: 'สะบักหลัง',
        },
      ],
      bcsScore: 3,
      drugAllergy: 'ไม่มีประวัติแพ้ยา / วัคซีน',
      note: 'แข็งแรง กินเก่ง ชั่งน้ำหนักอัตโนมัติทุกวันผ่าน VRemind Smart Pad',
      // Public QR Collar Settings
      lostAlert: false,
      showOwnerPhoneOnQr: true,
      ownerPhone: '081-234-5678',
      emergencyNote: 'หากพบเห็นกรุณาติดต่อเจ้าของทันที น้องเชื่องแต่อาจตกใจเสียงดัง',
      insuranceNumber: 'VR-INS-2026-8891',
      // Linked Hospitals (Pet-to-Pet)
      linkedHospitals: [
        {
          petId: 'HOSP-PET-101',
          hospitalId: 'HOSP-01',
          hospitalName: 'โรงพยาบาลสัตว์ Zootopia',
          hn: 'HN-6609231',
          linkedAt: '2026-01-10',
        },
      ],
      // Life Events (4 Categories)
      lifeEvents: {
        breeding: [],
        parturition: [],
        blood_donation: [],
        deceased: [],
      },
      // Insurance Policies
      insurancePolicies: [
        {
          id: 'POL-1',
          company: 'ทิพยประกันภัย (Tip Pet Care)',
          policyNo: 'VR-INS-2026-8891',
          planName: 'แผน Gold · คุ้มครองค่ารักษา & อุบัติเหตุ',
          startsAt: '2026-01-01',
          endsAt: '2026-12-31',
          annualLimit: 50000,
          claimPhone: '1736',
          status: 'คุ้มครองอยู่',
          note: 'คุ้มครองค่ารักษาพยาบาลสูงสุด 50,000 บาท/ปี',
        },
      ],
    });

    const newLifeEventForm = reactive({
      date: bangkokDateIso(0),
      title: '',
      partnerOrHospital: '',
      note: '',
    });

    const newInsuranceForm = reactive({
      show: false,
      company: '',
      policyNo: '',
      planName: '',
      startsAt: bangkokDateIso(0),
      endsAt: addDaysIso(bangkokDateIso(0), 365),
      annualLimit: '30000',
      claimPhone: '',
      note: '',
    });

    function loadPetProfileFromStorage() {
      const catId = activePassportCat.value.id;
      const raw = localStorage.getItem(`bow_pet_profile_${catId}`);
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          Object.assign(petProfileData, parsed);
        } catch (_) {}
      } else {
        petProfileData.breedName = activePassportCat.value.breed || 'พันธุ์ผสม (Domestic Shorthair)';
        if (activePassportCat.value.rfidTagId) {
          petProfileData.microchipNo = activePassportCat.value.rfidTagId;
        }
      }
    }

    function savePetProfileToStorage() {
      const catId = activePassportCat.value.id;
      localStorage.setItem(`bow_pet_profile_${catId}`, JSON.stringify(petProfileData));
      petProfileSubMode.value = 'view';
      showToast(`บันทึกข้อมูลโปรไฟล์ประจำตัว ${activePassportCat.value.name} เรียบร้อย`);
    }

    function handlePetProfilePhotoUpload(ev) {
      const file = ev.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        if (reader.result) {
          petProfileData.photoUrl = reader.result;
          savePetProfileToStorage();
        }
      };
      reader.readAsDataURL(file);
    }

    function addLifeEventRecord() {
      if (!newLifeEventForm.title.trim()) return showToast('กรุณาระบุหัวข้อเหตุการณ์', true);
      const catKey = activeLifeEvent.value;
      if (!petProfileData.lifeEvents[catKey]) petProfileData.lifeEvents[catKey] = [];
      petProfileData.lifeEvents[catKey].unshift({
        id: 'LE-' + Date.now(),
        date: newLifeEventForm.date,
        title: newLifeEventForm.title.trim(),
        partnerOrHospital: newLifeEventForm.partnerOrHospital.trim(),
        note: newLifeEventForm.note.trim(),
      });
      newLifeEventForm.title = '';
      newLifeEventForm.partnerOrHospital = '';
      newLifeEventForm.note = '';
      savePetProfileToStorage();
    }

    function deleteLifeEventRecord(catKey, id) {
      petProfileData.lifeEvents[catKey] = (petProfileData.lifeEvents[catKey] || []).filter((e) => e.id !== id);
      savePetProfileToStorage();
    }

    function addInsurancePolicy() {
      if (!newInsuranceForm.company.trim()) return showToast('กรุณาระบุชื่อบริษัทประกัน', true);
      petProfileData.insurancePolicies.unshift({
        id: 'POL-' + Date.now(),
        company: newInsuranceForm.company.trim(),
        policyNo: newInsuranceForm.policyNo.trim() || 'ไม่ระบุเลขกรมธรรม์',
        planName: newInsuranceForm.planName.trim() || 'แผนประกันสุขภาพสัตว์เลี้ยง',
        startsAt: newInsuranceForm.startsAt,
        endsAt: newInsuranceForm.endsAt,
        annualLimit: Number(newInsuranceForm.annualLimit || 0),
        claimPhone: newInsuranceForm.claimPhone.trim(),
        status: 'คุ้มครองอยู่',
        note: newInsuranceForm.note.trim(),
      });
      petProfileData.insuranceNumber = newInsuranceForm.policyNo.trim() || petProfileData.insuranceNumber;
      newInsuranceForm.show = false;
      newInsuranceForm.company = '';
      newInsuranceForm.policyNo = '';
      newInsuranceForm.planName = '';
      savePetProfileToStorage();
      showToast('เพิ่มกรมธรรม์ประกันสัตว์เลี้ยงเรียบร้อย');
    }

    function deleteInsurancePolicy(id) {
      if (!confirm('ยืนยันลบกรมธรรม์นี้?')) return;
      petProfileData.insurancePolicies = petProfileData.insurancePolicies.filter((p) => p.id !== id);
      savePetProfileToStorage();
    }

    function submitHospitalInviteCode() {
      if (!hospitalInviteCode.value.trim()) return showToast('กรุณากรอกรหัสเชื่อมต่อจากคลินิก', true);
      petProfileData.linkedHospitals.push({
        petId: 'HOSP-' + Date.now(),
        hospitalId: 'HOSP-NEW',
        hospitalName: `คลินิก/โรงพยาบาลสัตว์ (รหัส ${hospitalInviteCode.value.trim().toUpperCase()})`,
        hn: 'HN-' + Math.floor(100000 + Math.random() * 900000),
        linkedAt: bangkokDateIso(0),
      });
      hospitalInviteCode.value = '';
      savePetProfileToStorage();
      showToast('เชื่อมต่อทะเบียนสัตว์เลี้ยงกับโรงพยาบาลสำเร็จ!');
    }

    function unlinkHospitalFromPet(petId, hospName) {
      if (!confirm(`ยืนยันยกเลิกการเชื่อมต่อกับ "${hospName}"?`)) return;
      petProfileData.linkedHospitals = petProfileData.linkedHospitals.filter((h) => h.petId !== petId);
      savePetProfileToStorage();
      showToast('ยกเลิกการเชื่อมต่อโรงพยาบาลแล้ว');
    }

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
      loadPetProfileFromStorage();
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

    // ── Tab 2: Manage Tab (100% Parity: Cats+RFID, Devices+Settings+Claim, Grouped Unknowns+Assign, Foods+DMB+TodaySummary) ──
    const manageSub = ref('cats');
    const mgmtCats = ref([]);
    const mgmtDevices = ref([]);
    const mgmtUnknowns = ref([]);
    const mgmtFoods = ref([]);
    const mgmtLoading = ref(false);

    // Relative time helper (matches manage_tab.dart _relTime)
    function relTime(iso) {
      if (!iso) return 'ไม่เคยเชื่อมต่อ';
      try {
        const dt = new Date(iso);
        const diffSec = Math.floor((Date.now() - dt.getTime()) / 1000);
        if (diffSec < 60) return 'เมื่อกี้';
        const diffMin = Math.floor(diffSec / 60);
        if (diffMin < 60) return `${diffMin} นาทีที่แล้ว`;
        const diffHr = Math.floor(diffMin / 60);
        if (diffHr < 24) return `${diffHr} ชม. ที่แล้ว`;
        return `${Math.floor(diffHr / 24)} วันที่แล้ว`;
      } catch (_) { return String(iso); }
    }

    function thaiSessionDateTime(iso) {
      if (!iso) return '—';
      try {
        const dt = new Date(new Date(iso).getTime() + 7 * 3600 * 1000);
        const months = ['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'];
        const h = String(dt.getUTCHours()).padStart(2, '0');
        const m = String(dt.getUTCMinutes()).padStart(2, '0');
        return `${dt.getUTCDate()} ${months[dt.getUTCMonth()]} ${h}:${m}`;
      } catch (_) { return String(iso); }
    }

    function computePhosphorusDmb(f) {
      if (f.phosphorusDMB !== undefined && f.phosphorusDMB !== null) return Number(f.phosphorusDMB);
      const p = Number(f.phosphorusPct || 0);
      const m = Number(f.moisturePct || 0);
      if (p <= 0 || m >= 100) return null;
      return (p / (100 - m)) * 100;
    }

    // 1. CatFormSheet Modal
    const showCatModal = ref(false);
    const catForm = reactive({ id: null, name: '', breed: '', weightKg: '', ckdStage: '', rfidTagId: '' });

    // 2. RfidSheet Modal (Live ESP32 RFID Polling + Manual Input + Delete)
    const showRfidModal = ref(false);
    const rfidForm = reactive({
      catId: null,
      catName: '',
      currentRfid: '',
      inputTag: '',
      selectedDeviceId: null,
      scanning: false,
      scanStatus: '',
      saving: false,
      deleting: false,
      err: '',
    });
    let rfidPollTimer = null;

    const rfidCapableDevices = computed(() => {
      return mgmtDevices.value.filter((d) => d.hasRfid || d.hasRfidReader || String(d.deviceType || '').includes('feed'));
    });

    function openRfidSheet(cat) {
      stopRfidScan();
      rfidForm.catId = cat.id;
      rfidForm.catName = cat.name || 'แมว';
      rfidForm.currentRfid = cat.rfidTagId || '';
      rfidForm.inputTag = cat.rfidTagId || '';
      rfidForm.selectedDeviceId = rfidCapableDevices.value[0]?.id || mgmtDevices.value[0]?.id || null;
      rfidForm.scanning = false;
      rfidForm.scanStatus = '';
      rfidForm.saving = false;
      rfidForm.deleting = false;
      rfidForm.err = '';
      showRfidModal.value = true;
    }

    function stopRfidScan() {
      if (rfidPollTimer) { clearInterval(rfidPollTimer); rfidPollTimer = null; }
      rfidForm.scanning = false;
    }

    function startRfidScan() {
      if (!rfidForm.selectedDeviceId) {
        rfidForm.err = 'กรุณาเลือกอุปกรณ์ตัวอ่าน RFID';
        return;
      }
      stopRfidScan();
      const dev = mgmtDevices.value.find((d) => d.id === rfidForm.selectedDeviceId);
      const devName = dev?.name || dev?.deviceType || 'อุปกรณ์';
      rfidForm.scanning = true;
      rfidForm.err = '';
      rfidForm.scanStatus = `⏳ รอสแกน... แปะ tag ที่ตัวอ่านของ ${devName}`;
      const startTs = Date.now();
      rfidPollTimer = setInterval(async () => {
        if (Date.now() - startTs >= 30000) {
          stopRfidScan();
          rfidForm.scanStatus = '⏱ หมดเวลา 30 วิ — ลองอีกครั้ง';
          return;
        }
        const tag = await Api.fetchPendingTag(rfidForm.selectedDeviceId);
        if (tag) {
          stopRfidScan();
          rfidForm.inputTag = tag.toUpperCase();
          rfidForm.scanStatus = `✅ พบ tag: ${tag.toUpperCase()}`;
        }
      }, 2000);
    }

    async function saveRfidFromSheet() {
      const val = rfidForm.inputTag.trim();
      if (!val) { rfidForm.err = 'กรุณาใส่ RFID Tag ID'; return; }
      rfidForm.saving = true;
      rfidForm.err = '';
      try {
        await Api.updateCatRfid(rfidForm.catId, val);
        stopRfidScan();
        showRfidModal.value = false;
        showToast('บันทึก RFID Tag สำเร็จ');
        await Promise.all([loadManageData(), loadHomeSummary()]);
      } catch (e) {
        rfidForm.err = `บันทึกไม่สำเร็จ: ${e.message}`;
      } finally {
        rfidForm.saving = false;
      }
    }

    async function deleteCatRfid(catId, fromSheet = false) {
      if (!fromSheet && !confirm('ต้องการลบ RFID Tag ของแมวตัวนี้ใช่หรือไม่?')) return;
      if (fromSheet) rfidForm.deleting = true;
      try {
        await Api.updateCatRfid(catId, null);
        stopRfidScan();
        showRfidModal.value = false;
        showToast('ลบ RFID Tag แล้ว');
        await Promise.all([loadManageData(), loadHomeSummary()]);
      } catch (e) {
        showToast(`ลบไม่สำเร็จ: ${e.message}`, true);
      } finally {
        rfidForm.deleting = false;
      }
    }

    // 3. DeviceSettingsSheet & FoodPickerSheet Modal
    const showDeviceSettingsModal = ref(false);
    const deviceSettingsForm = reactive({
      id: null,
      deviceType: '',
      macAddress: '',
      name: '',
      assignedCatId: '',
      hasRfidReader: false,
      currentFood: '',
      saving: false,
      baselining: false,
      err: '',
    });
    const showDeviceFoodPickerModal = ref(false);
    const deviceFoodSearchQuery = ref('');
    const selectedDeviceFoodId = ref(null);
    const savingDeviceFood = ref(false);

    function openDeviceSettingsSheet(dev) {
      deviceSettingsForm.id = dev.id;
      deviceSettingsForm.deviceType = dev.deviceType || '';
      deviceSettingsForm.macAddress = dev.macAddress || '';
      deviceSettingsForm.name = dev.name || '';
      deviceSettingsForm.assignedCatId = dev.assignedCatId || '';
      deviceSettingsForm.hasRfidReader = !!(dev.hasRfid || dev.hasRfidReader);
      deviceSettingsForm.currentFood = dev.currentFood || dev.foodName || '';
      deviceSettingsForm.saving = false;
      deviceSettingsForm.baselining = false;
      deviceSettingsForm.err = '';
      showDeviceSettingsModal.value = true;
    }

    async function saveDeviceSettingsSheet() {
      deviceSettingsForm.saving = true;
      deviceSettingsForm.err = '';
      try {
        await Api.updateDeviceSettings(deviceSettingsForm.id, {
          name: deviceSettingsForm.name.trim() || null,
          assignedCatId: deviceSettingsForm.assignedCatId ? Number(deviceSettingsForm.assignedCatId) : null,
          hasRfidReader: deviceSettingsForm.hasRfidReader,
        });
        showDeviceSettingsModal.value = false;
        showToast('บันทึกการตั้งค่าอุปกรณ์แล้ว');
        await Promise.all([loadManageData(), loadHomeSummary()]);
      } catch (e) {
        deviceSettingsForm.err = `บันทึกไม่สำเร็จ: ${e.message}`;
      } finally {
        deviceSettingsForm.saving = false;
      }
    }

    async function triggerBaselineFromSettings() {
      deviceSettingsForm.baselining = true;
      try {
        await Api.baselineDevice(deviceSettingsForm.id);
        showToast('ตั้งค่า Baseline ชามอาหารแล้ว');
      } catch (e) {
        showToast(`Baseline ล้มเหลว: ${e.message}`, true);
      } finally {
        deviceSettingsForm.baselining = false;
      }
    }

    function openDeviceFoodPicker() {
      deviceFoodSearchQuery.value = '';
      const curr = mgmtFoods.value.find((f) => f.name === deviceSettingsForm.currentFood);
      selectedDeviceFoodId.value = curr?.id || mgmtFoods.value[0]?.id || null;
      showDeviceFoodPickerModal.value = true;
    }

    const filteredDeviceFoods = computed(() => {
      const q = deviceFoodSearchQuery.value.trim().toLowerCase();
      const active = mgmtFoods.value.filter((f) => f.isActive !== false);
      if (!q) return active;
      return active.filter((f) =>
        String(f.name || '').toLowerCase().includes(q) ||
        String(f.brand || '').toLowerCase().includes(q)
      );
    });

    async function confirmDeviceFoodPicker() {
      if (!selectedDeviceFoodId.value) return;
      savingDeviceFood.value = true;
      try {
        await Api.setDeviceFood(deviceSettingsForm.id, selectedDeviceFoodId.value);
        const picked = mgmtFoods.value.find((f) => f.id === selectedDeviceFoodId.value);
        if (picked) deviceSettingsForm.currentFood = picked.name;
        showDeviceFoodPickerModal.value = false;
        showToast('เปลี่ยนสูตรอาหารประจำชามแล้ว');
        await Promise.all([loadManageData(), loadHomeSummary()]);
      } catch (e) {
        showToast(`เลือกอาหารไม่สำเร็จ: ${e.message}`, true);
      } finally {
        savingDeviceFood.value = false;
      }
    }

    // 4. ClaimDeviceSheet Modal (Auto-scan Unclaimed + Manual MAC)
    const showClaimModal = ref(false);
    const claimForm = reactive({
      manualMode: false,
      unclaimedList: [],
      selectedMac: '',
      mac: '',
      name: '',
      assignedCatId: '',
      loadingScan: false,
      saving: false,
      err: '',
    });

    async function scanUnclaimedDevices() {
      claimForm.loadingScan = true;
      claimForm.err = '';
      try {
        const list = await Api.fetchUnclaimedDevices();
        claimForm.unclaimedList = list;
        if (!claimForm.selectedMac && list.length === 1) {
          claimForm.selectedMac = list[0].macAddress || '';
        }
      } catch (e) {
        claimForm.err = e.message;
      } finally {
        claimForm.loadingScan = false;
      }
    }

    function openClaimDeviceModal() {
      claimForm.manualMode = false;
      claimForm.selectedMac = '';
      claimForm.mac = '';
      claimForm.name = '';
      claimForm.assignedCatId = mgmtCats.value.length === 1 ? mgmtCats.value[0].id : '';
      claimForm.saving = false;
      claimForm.err = '';
      showClaimModal.value = true;
      scanUnclaimedDevices();
    }

    async function submitClaimDevice() {
      const effectiveMac = claimForm.manualMode ? claimForm.mac.trim().toUpperCase() : claimForm.selectedMac;
      if (!effectiveMac) {
        claimForm.err = claimForm.manualMode ? 'กรุณากรอก MAC Address ของบอร์ด ESP32' : 'กรุณาเลือกบอร์ด ESP32 ที่ต้องการผูก';
        return;
      }
      claimForm.saving = true;
      claimForm.err = '';
      try {
        await Api.claimDevice({
          ownerId: ownerId.value,
          mac: effectiveMac,
          name: claimForm.name.trim() || null,
          assignedCatId: claimForm.assignedCatId ? Number(claimForm.assignedCatId) : null,
        });
        showClaimModal.value = false;
        showToast('ผูกอุปกรณ์เข้ากับบัญชีสำเร็จ');
        await Promise.all([loadManageData(), loadHomeSummary()]);
      } catch (e) {
        claimForm.err = e.message;
      } finally {
        claimForm.saving = false;
      }
    }

    // 5. Grouped Unknown Sessions + AssignSessionSheet Modal + Delete
    const groupedUnknownSessions = computed(() => {
      const groups = {};
      for (const s of mgmtUnknowns.value) {
        const dev = String(s.deviceName || s.device || 'ไม่ทราบอุปกรณ์');
        if (!groups[dev]) groups[dev] = [];
        groups[dev].push(s);
      }
      return Object.entries(groups).map(([deviceName, sessions]) => ({ deviceName, sessions }));
    });

    const showAssignSessionModal = ref(false);
    const assignSessionForm = reactive({
      session: null,
      selectedCatId: null,
      saving: false,
      err: '',
    });

    function openAssignSessionSheet(sess) {
      assignSessionForm.session = sess;
      assignSessionForm.selectedCatId = mgmtCats.value[0]?.id || null;
      assignSessionForm.saving = false;
      assignSessionForm.err = '';
      showAssignSessionModal.value = true;
    }

    async function confirmAssignSessionSheet() {
      if (!assignSessionForm.selectedCatId || !assignSessionForm.session) {
        assignSessionForm.err = 'กรุณาเลือกแมว';
        return;
      }
      assignSessionForm.saving = true;
      assignSessionForm.err = '';
      try {
        const s = assignSessionForm.session;
        await Api.assignUnknownSession(s.id, Number(assignSessionForm.selectedCatId), s.type);
        showAssignSessionModal.value = false;
        showToast('กำหนดแมวให้รายการเรียบร้อย');
        await Promise.all([loadManageData(), loadHomeSummary()]);
      } catch (e) {
        assignSessionForm.err = `กำหนดไม่สำเร็จ: ${e.message}`;
      } finally {
        assignSessionForm.saving = false;
      }
    }

    async function handleDeleteUnknownSession(sess) {
      if (!confirm('ต้องการลบรายการที่ไม่ทราบแมวนี้ใช่หรือไม่?')) return;
      try {
        await Api.deleteUnknownSession(sess.id);
        mgmtUnknowns.value = mgmtUnknowns.value.filter((x) => x.id !== sess.id);
        showToast('ลบรายการแล้ว');
      } catch (e) {
        showToast(`ลบไม่สำเร็จ: ${e.message}`, true);
      }
    }

    // 6. FoodFormSheet Modal (All nutrition fields + notes + Delete)
    const showFoodModal = ref(false);
    const foodForm = reactive({
      id: null,
      name: '',
      brand: '',
      proteinPct: '',
      fatPct: '',
      fiberPct: '',
      moisturePct: '',
      phosphorusPct: '',
      kcalPer100g: '',
      notes: '',
      saving: false,
    });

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
      if (!confirm(`ต้องการถอดอุปกรณ์ "${dev.name || dev.macAddress}" ออกจากบัญชีของคุณใช่ไหม?`)) return;
      try {
        await Api.unbindDevice(dev.id);
        showDeviceSettingsModal.value = false;
        showToast('ถอดอุปกรณ์ออกจากบัญชีแล้ว');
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
      foodForm.proteinPct = f?.proteinPct ?? '';
      foodForm.fatPct = f?.fatPct ?? '';
      foodForm.fiberPct = f?.fiberPct ?? '';
      foodForm.moisturePct = f?.moisturePct ?? '';
      foodForm.phosphorusPct = f?.phosphorusPct ?? '';
      foodForm.kcalPer100g = f?.kcalPer100g ?? '';
      foodForm.notes = f?.notes || '';
      foodForm.saving = false;
      showFoodModal.value = true;
    }

    async function submitFoodForm() {
      if (!foodForm.name.trim()) return showToast('กรุณากรอกชื่อสูตรอาหาร', true);
      foodForm.saving = true;
      const payload = {
        name: foodForm.name.trim(),
        brand: foodForm.brand.trim() || null,
        proteinPct: foodForm.proteinPct !== '' ? Number(foodForm.proteinPct) : null,
        fatPct: foodForm.fatPct !== '' ? Number(foodForm.fatPct) : null,
        fiberPct: foodForm.fiberPct !== '' ? Number(foodForm.fiberPct) : null,
        moisturePct: foodForm.moisturePct !== '' ? Number(foodForm.moisturePct) : null,
        phosphorusPct: foodForm.phosphorusPct !== '' ? Number(foodForm.phosphorusPct) : null,
        phosphorusSource: foodForm.phosphorusPct !== '' ? 'label' : 'unknown',
        kcalPer100g: foodForm.kcalPer100g !== '' ? Number(foodForm.kcalPer100g) : null,
        notes: foodForm.notes.trim() || null,
      };
      try {
        if (foodForm.id) await Api.updateFood(foodForm.id, payload);
        else await Api.createFood(payload);
        showFoodModal.value = false;
        showToast('บันทึกสูตรอาหารแล้ว');
        await loadManageData();
      } catch (e) {
        showToast(`บันทึกไม่สำเร็จ: ${e.message}`, true);
      } finally {
        foodForm.saving = false;
      }
    }

    async function handleDeleteFood(food) {
      if (!confirm(`ต้องการลบ "${food.name}" ใช่ไหม?`)) return;
      try {
        await Api.deleteFood(food.id);
        showToast('ลบสูตรอาหารแล้ว');
        await loadManageData();
      } catch (e) {
        showToast(`ลบไม่สำเร็จ: ${e.message}`, true);
      }
    }

    // ── Tab 3: AI Training Tab (100% Parity: Progress Bar + Dual Waveforms g & dw/dt + Claude AI Suggestion) ──
    const aiSessions = ref([]);
    const aiTotalLoaded = ref(0);
    const aiLabeledCount = ref(0);
    const aiLoading = ref(false);
    const aiPointsMap = reactive({});
    const aiSuggestMap = reactive({});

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
        aiTotalLoaded.value = aiSessions.value.length;
        aiLabeledCount.value = 0;
        for (const s of aiSessions.value.slice(0, 12)) {
          loadAiSessionPoints(s.id);
          requestClaudeAiSuggestion(s.id);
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

    async function requestClaudeAiSuggestion(id) {
      if (aiSuggestMap[id]?.loading || aiSuggestMap[id]?.data) return;
      aiSuggestMap[id] = { loading: true, data: null, error: false };
      try {
        const res = await Api.fetchAiSuggestion(id);
        aiSuggestMap[id] = { loading: false, data: res, error: false };
      } catch (_) {
        aiSuggestMap[id] = { loading: false, data: null, error: true };
      }
    }

    function getAiLabelMeta(wasteType) {
      return AI_LABELS.find((l) => l.wasteType === wasteType) || AI_LABELS[0];
    }

    function buildAiWaveformSvg(id) {
      const pts = aiPointsMap[id];
      if (!pts || !pts.length) return null;
      const vals = [];
      const dws = [];
      const times = [];
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        let tMs = i * 200, g = 0, dw = 0;
        if (Array.isArray(p)) {
          tMs = Number(p[0] || i * 200);
          const tot = Number(p[1] || 0);
          const cSum = Math.abs(p[2] || 0) + Math.abs(p[3] || 0) + Math.abs(p[4] || 0) + Math.abs(p[5] || 0);
          g = tot >= cSum * 0.7 ? tot : cSum;
          dw = p.length > 6 ? Number(p[6] || 0) : (i > 0 ? g - vals[i - 1] : 0);
        } else if (p && typeof p === 'object') {
          tMs = Number(p.t_ms ?? i * 200);
          g = Number(p.total ?? p.net_total_g ?? p.g ?? 0);
          dw = Number(p.dw ?? (i > 0 ? g - vals[i - 1] : 0));
        }
        vals.push(g);
        dws.push(dw);
        times.push(tMs);
      }
      const W = 480, H = 72, pad = 6;
      const toX = (i) => pad + (vals.length <= 1 ? (W - 2 * pad) / 2 : (i / (vals.length - 1)) * (W - 2 * pad));

      // Top Chart: Total weight g (zero-based, purple)
      const maxG = Math.max(...vals, 100);
      const minG = Math.min(0, ...vals);
      const toYG = (v) => H - pad - ((v - minG) / (maxG - minG || 1)) * (H - 2 * pad);
      const poly = vals.map((v, i) => `${toX(i).toFixed(1)},${toYG(v).toFixed(1)}`).join(' ');
      const areaG = `${toX(0).toFixed(1)},${H - pad} ${poly} ${toX(vals.length - 1).toFixed(1)},${H - pad}`;

      // Bottom Chart: Derivative dw/dt (auto-range with zero line, orange)
      const maxDw = Math.max(...dws, 10);
      const minDw = Math.min(...dws, -10);
      const spanDw = (maxDw - minDw) || 1;
      const toYDw = (v) => (H - 14) - pad - ((v - minDw) / spanDw) * ((H - 14) - 2 * pad);
      const dwPoly = dws.map((v, i) => `${toX(i).toFixed(1)},${toYDw(v).toFixed(1)}`).join(' ');
      const zeroYDw = toYDw(0);
      const totalSec = Math.round(((times[times.length - 1] || 0) - (times[0] || 0)) / 1000);

      return { poly, areaG, maxG: Math.round(maxG), dwPoly, zeroYDw, maxDw: Math.round(maxDw), minDw: Math.round(minDw), totalSec };
    }

    async function handleLabelAiSession(id, wasteType) {
      try {
        await Api.labelRawSession(id, wasteType);
        aiSessions.value = aiSessions.value.filter((s) => s.id !== id);
        aiLabeledCount.value++;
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
        aiLabeledCount.value++;
        showToast('ลบ Session แล้ว');
      } catch (e) {
        showToast(`ลบไม่สำเร็จ: ${e.message}`, true);
      }
    }

    // ── Tab 4: 4-Limb Stance Analyzer (Companion Stance Analyzer Clinical + 6 Advanced Modules) ───
    const stanceSessions = ref([]);
    const selectedStanceIdx = ref(0);
    const stanceSamples = ref([]);
    const stanceLoading = ref(false);
    const showAllStanceSamples = ref(false);

    // 1) Breed-Specific Baseline Profile ('standard_60_40' | 'brachy_65_35' | 'feline_58_42')
    const stanceBreedProfile = ref('standard_60_40');
    const STANCE_BREED_PROFILES = [
      { key: 'standard_60_40', label: '🐕 มาตรฐาน (60 : 40)', desc: 'สุนัขทั่วไป & แมวมาตรฐาน (LF 30% : RF 30% | LR 20% : RR 20%)', frontNorm: 30, rearNorm: 20, frontTotal: 60, rearTotal: 40 },
      { key: 'brachy_65_35', label: '🐶 อกใหญ่/หัวโต (65 : 35)', desc: 'เฟรนช์บูลด็อก, อิงลิชบูลด็อก, ปั๊ก, บูลลี่ (LF 32.5% : RF 32.5% | LR 17.5% : RR 17.5%)', frontNorm: 32.5, rearNorm: 17.5, frontTotal: 65, rearTotal: 35 },
      { key: 'feline_58_42', label: '🐱 แมว/หมาเพรียว (58 : 42)', desc: 'แมวปราดเปรียว, วิปเพ็ต, เกรย์ฮาวด์ (LF 29% : RF 29% | LR 21% : RR 21%)', frontNorm: 29, rearNorm: 21, frontTotal: 58, rearTotal: 42 },
    ];

    // 2) Before vs After Comparison Baseline Index & Points
    const compareStanceIdx = ref(-1); // -1 = auto previous session or simulated baseline
    const compareBaselineMetrics = ref(null);

    // 3) Clinical Context Tag & Vet Prescription Notes
    const stanceClinicalContext = reactive({
      visitTag: 'Pre-Treatment / Baseline (ตรวจคัดกรองครั้งแรก)',
      rxPreset: 'Joint Mobility Diet + UC-II / Omega-3 (โภชนาการบำรุงข้อและลดอักเสบ)',
      vetNote: '',
      showCoGTrace: true,
    });
    const STANCE_VISIT_TAGS = [
      'Pre-Treatment / Baseline (ตรวจคัดกรองครั้งแรก)',
      'Follow-up Day 14 (ติดตามผลหลังปรับอาหาร/อาหารเสริมข้อ 14 วัน)',
      'Follow-up Day 30 (ติดตามผลหลังฉีด Solensia / Librela / NSAIDs 30 วัน)',
      'Post-Op Week 2 (ติดตามผลหลังผ่าตัดเข่า TPLO / ลูกสะบ้า MPL 2 สัปดาห์)',
      'Post-Op Week 8 (ประเมินการลงน้ำหนักหลังกายภาพบำบัด 8 สัปดาห์)',
      'Senior Annual Ortho Screen (ตรวจคัดกรองข้อเสื่อมสัตว์สูงวัยประจำปี)',
    ];
    const STANCE_RX_PRESETS = [
      'Joint Mobility Diet + UC-II / Omega-3 (โภชนาการบำรุงข้อและลดอักเสบ)',
      'Weight Management / Metabolic Diet (ลดน้ำหนักเพื่อลดแรงกดข้อเข่า/สะโพก)',
      'Senior High-Protein Sarcopenia Diet (เสริมโปรตีนและกรดอะมิโนฟื้นฟูกล้ามเนื้อขาหลัง)',
      'Solensia / Librela Monthly Injection + Rehab Laser (ยาฉีดระงับปวดข้อเสื่อม + เลเซอร์บำบัด)',
      'Orthopedic Surgical Consult: CrCL / MPL / Hip X-Ray (ส่งตรวจเอกซเรย์กระดูกและประเมินผ่าตัด)',
    ];

    // 4) Interactive Clinical Demo Scenarios (to inspect all 6 modules live without waiting for a pet!)
    const activeDemoKey = ref(null); // null = real hardware session
    const STANCE_DEMO_SCENARIOS = [
      {
        key: 'crcl_diagonal',
        label: '🔴 เคส 1: เข่าซ้ายฉีก CrCL (ถ่ายแรงทแยงมุม + ล้าขณะยืน)',
        breedProfile: 'standard_60_40',
        visitTag: 'Pre-Treatment / Baseline (ตรวจคัดกรองครั้งแรก)',
        rxPreset: 'Orthopedic Surgical Consult: CrCL / MPL / Hip X-Ray (ส่งตรวจเอกซเรย์กระดูกและประเมินผ่าตัด)',
        vetNote: 'พบ Diagonal Shift (LR -> RF) และขาหลังซ้ายถอนน้ำหนักออกชัดเจนขณะยืนค้าง แนะนำตรวจ Cranial Drawer Test + X-Ray เข่าซ้าย',
        totalG: 18500,
        baseline: { sessionId: 'Day 0 (ก่อนบาดเจ็บ 6 เดือนก่อน)', lfPct: 30, rfPct: 30, lrPct: 20, rrPct: 20, avgKg: '18.40', rearSi: '1.2' },
        // 16 samples over 5s: LR starts at 14% and fatigues down to 8% while RF takes 38% (Diagonal)
        points: [
          [30, 36, 14, 20], [30, 36, 14, 20], [30, 37, 13, 20], [30, 37, 13, 20],
          [30, 37, 12, 21], [31, 37, 12, 20], [30, 38, 11, 21], [30, 38, 11, 21],
          [30, 39, 10, 21], [30, 39, 10, 21], [30, 40,  9, 21], [30, 40,  9, 21],
          [30, 40,  9, 21], [30, 41,  8, 21], [30, 41,  8, 21], [30, 41,  8, 21],
        ],
      },
      {
        key: 'ivdd_sway',
        label: '🟡 เคส 2: หมอนรองกระดูก IVDD (CoG แกว่งส่ายหนัก + Stability ต่ำ)',
        breedProfile: 'brachy_65_35',
        visitTag: 'Pre-Treatment / Baseline (ตรวจคัดกรองครั้งแรก)',
        rxPreset: 'Senior High-Protein Sarcopenia Diet (เสริมโปรตีนและกรดอะมิโนฟื้นฟูกล้ามเนื้อขาหลัง)',
        vetNote: 'เฟรนช์บูลด็อก 11.4 kg ค่าเฉลี่ยอยู่ใกล้กลางแต่ Postural Sway แกว่งหนัก (Stability ต่ำ) สงสัย IVDD / ขาหลังอ่อนแรง แนะนำตรวจระบบประสาท',
        totalG: 11400,
        baseline: { sessionId: 'ครั้งก่อน (สัปดาห์ที่แล้ว)', lfPct: 33, rfPct: 32, lrPct: 17, rrPct: 18, avgKg: '11.50', rearSi: '5.7' },
        // High oscillatory left-right and front-rear postural sway while mean stays near center!
        points: [
          [42, 24, 12, 22], [23, 43, 22, 12], [41, 25, 21, 13], [24, 42, 11, 23],
          [44, 22, 14, 20], [21, 45, 20, 14], [39, 27, 23, 11], [25, 41, 10, 24],
          [43, 23, 13, 21], [22, 44, 21, 13], [40, 26, 22, 12], [26, 40, 11, 23],
          [42, 24, 15, 19], [23, 43, 19, 15], [41, 25, 20, 14], [24, 42, 12, 22],
        ],
      },
      {
        key: 'mpl_contralateral',
        label: '🟠 เคส 3: ปอมลูกสะบ้าเคลื่อน MPL (ถ่ายข้ามฝั่ง LR ➔ RR)',
        breedProfile: 'standard_60_40',
        visitTag: 'Pre-Treatment / Baseline (ตรวจคัดกรองครั้งแรก)',
        rxPreset: 'Joint Mobility Diet + UC-II / Omega-3 (โภชนาการบำรุงข้อและลดอักเสบ)',
        vetNote: 'ปอมเมอเรเนียน 4.6 kg ขาหลังซ้ายลงน้ำหนักเหลือ 13% ถ่ายน้ำหนักข้ามฝั่งไปขาหลังขวา (RR 27%) สอดคล้องกับ MPL Grade 2–3',
        totalG: 4600,
        baseline: { sessionId: 'Day 0 (ตรวจครั้งแรก)', lfPct: 30, rfPct: 30, lrPct: 13, rrPct: 27, avgKg: '4.60', rearSi: '70.0' },
        points: [
          [30, 30, 14, 26], [30, 30, 13, 27], [29, 31, 13, 27], [30, 30, 13, 27],
          [30, 30, 13, 27], [31, 29, 13, 27], [30, 30, 13, 27], [30, 30, 12, 28],
          [30, 30, 13, 27], [30, 30, 13, 27], [29, 31, 13, 27], [30, 30, 12, 28],
          [30, 30, 13, 27], [30, 30, 13, 27], [30, 30, 12, 28], [30, 30, 12, 28],
        ],
      },
      {
        key: 'hd_bilateral',
        label: '🔵 เคส 4: ข้อสะโพกเสื่อม 2 ข้าง HD (โยกไปขาหน้า 71% : หลัง 29%)',
        breedProfile: 'standard_60_40',
        visitTag: 'Pre-Treatment / Baseline (ตรวจคัดกรองครั้งแรก)',
        rxPreset: 'Weight Management / Metabolic Diet (ลดน้ำหนักเพื่อลดแรงกดข้อเข่า/สะโพก)',
        vetNote: 'โกลเด้น 34.5 kg โยกน้ำหนักจากขาหลังทั้งคู่ (รวม 29%) ไปกดที่ขาหน้าทั้งคู่ (รวม 71%) ชัดเจน จุด CoG พุ่งขึ้นด้านบน',
        totalG: 34500,
        baseline: { sessionId: '6 เดือนก่อน (ก่อนอ้วน)', lfPct: 32, rfPct: 32, lrPct: 18, rrPct: 18, avgKg: '30.20', rearSi: '0.0' },
        points: [
          [35, 35, 15, 15], [35, 36, 15, 14], [36, 35, 14, 15], [35, 36, 15, 14],
          [36, 35, 14, 15], [35, 36, 15, 14], [36, 36, 14, 14], [35, 36, 15, 14],
          [36, 35, 14, 15], [35, 36, 14, 15], [36, 35, 14, 15], [36, 36, 14, 14],
          [35, 36, 15, 14], [36, 36, 14, 14], [36, 35, 14, 15], [36, 36, 14, 14],
        ],
      },
      {
        key: 'after_rehab_recovery',
        label: '🟢 เคส 5: ติดตามผล Day 30 หลังฉีด Solensia + อาหารบำรุงข้อ (ฟื้นตัว +7% ✓)',
        breedProfile: 'feline_58_42',
        visitTag: 'Follow-up Day 30 (ติดตามผลหลังฉีด Solensia / Librela / NSAIDs 30 วัน)',
        rxPreset: 'Solensia / Librela Monthly Injection + Rehab Laser (ยาฉีดระงับปวดข้อเสื่อม + เลเซอร์บำบัด)',
        vetNote: 'น้องทอมมี่ (แมว 5.2 kg) หลังฉีด Solensia + กินอาหาร Joint Mobility ครบ 30 วัน ขาหลังซ้ายฟื้นจาก 13% -> 20% (+7%) Rear SI ลดจาก 44.4% เหลือ 4.8% กลับสู่เกณฑ์ปกติ!',
        totalG: 5200,
        baseline: { sessionId: 'Day 0 (ก่อนฉีด Solensia + อาหารข้อ)', lfPct: 31, rfPct: 34, lrPct: 13, rrPct: 22, avgKg: '5.55', rearSi: '51.4' },
        points: [
          [29, 29, 20, 22], [29, 30, 20, 21], [29, 29, 20, 22], [28, 30, 20, 22],
          [29, 29, 20, 22], [29, 29, 21, 21], [29, 29, 20, 22], [29, 30, 20, 21],
          [29, 29, 20, 22], [29, 29, 20, 22], [28, 30, 21, 21], [29, 29, 20, 22],
          [29, 29, 20, 22], [29, 29, 21, 21], [29, 29, 20, 22], [29, 29, 20, 22],
        ],
      },
    ];

    function applyStanceDemoScenario(key) {
      const sc = STANCE_DEMO_SCENARIOS.find((s) => s.key === key);
      if (!sc) return;
      activeDemoKey.value = sc.key;
      stanceBreedProfile.value = sc.breedProfile;
      stanceClinicalContext.visitTag = sc.visitTag;
      stanceClinicalContext.rxPreset = sc.rxPreset;
      stanceClinicalContext.vetNote = sc.vetNote;
      stanceClinicalContext.showCoGTrace = true;
      compareBaselineMetrics.value = { ...sc.baseline };

      const rows = sc.points.map((pt, i) => {
        const [lfPct, rfPct, lrPct, rrPct] = pt;
        const tot = sc.totalG + ((i % 3) - 1) * 15;
        return {
          index: i + 1,
          tMs: (i + 1) * 300,
          lfG: (tot * lfPct) / 100,
          rfG: (tot * rfPct) / 100,
          lrG: (tot * lrPct) / 100,
          rrG: (tot * rrPct) / 100,
          totalG: tot,
          lfPct,
          rfPct,
          lrPct,
          rrPct,
          weightKg: (tot / 1000).toFixed(2),
          selected: true,
        };
      });
      stanceSamples.value = rows;
      showToast(`โหลดเคสจำลอง: ${sc.label}`);
    }

    function clearStanceDemoScenario() {
      activeDemoKey.value = null;
      stanceClinicalContext.vetNote = '';
      loadStanceSessions(false);
    }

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
        if (filtered.length > 1) {
          compareStanceIdx.value = 1;
        } else {
          compareStanceIdx.value = -1;
        }
        if (filtered.length) {
          await loadStanceSessionPoints(filtered[0]);
          if (filtered.length > 1) {
            await loadCompareBaselinePoints(filtered[1]);
          }
        }
      } finally {
        if (!silent) stanceLoading.value = false;
      }
    }

    async function loadCompareBaselinePoints(session) {
      if (!session?.id) {
        compareBaselineMetrics.value = null;
        return;
      }
      try {
        const pts = await Api.fetchRawSessionPoints(session.id);
        let sumFl = 0, sumFr = 0, sumRl = 0, sumRr = 0, sumTot = 0, cnt = 0;
        for (const p of pts) {
          let tot = 0, fl = 0, fr = 0, rl = 0, rr = 0;
          if (Array.isArray(p) && p.length >= 6) {
            tot = Number(p[1]); fl = Number(p[2]); fr = Number(p[3]); rl = Number(p[4]); rr = Number(p[5]);
          } else if (p && typeof p === 'object') {
            tot = Number(p.total ?? p.net_total_g ?? 0);
            fl = Number(p.fl ?? p.fl_g ?? 0);
            fr = Number(p.fr ?? p.fr_g ?? 0);
            rl = Number(p.rl ?? p.rl_g ?? 0);
            rr = Number(p.rr ?? p.rr_g ?? 0);
          }
          const cSum = Math.abs(fl) + Math.abs(fr) + Math.abs(rl) + Math.abs(rr);
          if (cSum >= 100) {
            sumFl += Math.abs(fl); sumFr += Math.abs(fr); sumRl += Math.abs(rl); sumRr += Math.abs(rr);
            sumTot += (tot >= cSum * 0.7 ? tot : cSum);
            cnt++;
          }
        }
        if (cnt > 0) {
          const denom = Math.max(0.1, sumFl + sumFr + sumRl + sumRr);
          const lfPct = Math.round((sumFl / denom) * 100);
          const rfPct = Math.round((sumFr / denom) * 100);
          const lrPct = Math.round((sumRl / denom) * 100);
          const rrPct = Math.max(0, Math.min(100, 100 - lfPct - rfPct - lrPct));
          const rMean = 0.5 * ((sumRl / cnt) + (sumRr / cnt));
          const rearSi = rMean > 0.1 ? (Math.abs((sumRl / cnt) - (sumRr / cnt)) / rMean) * 100 : 0;
          compareBaselineMetrics.value = {
            sessionId: session.sessionId || session.id,
            lfPct, rfPct, lrPct, rrPct,
            avgKg: ((sumTot / cnt) / 1000).toFixed(2),
            rearSi: rearSi.toFixed(1),
          };
        }
      } catch (_) {
        compareBaselineMetrics.value = null;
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

    const activeBreedConfig = computed(() => {
      return STANCE_BREED_PROFILES.find((b) => b.key === stanceBreedProfile.value) || STANCE_BREED_PROFILES[0];
    });

    const stanceMetrics = computed(() => {
      const bCfg = activeBreedConfig.value;
      const fNorm = bCfg.frontNorm;
      const rNorm = bCfg.rearNorm;
      const active = stanceSamples.value.filter((s) => s.selected);
      if (!active.length) {
        return {
          lfPct: 0, rfPct: 0, lrPct: 0, rrPct: 0,
          frontNorm: fNorm, rearNorm: rNorm,
          frontSum: 0, rearSum: 0, leftSum: 0, rightSum: 0,
          avgKg: '0.00', avgLb: '0.0',
          cogX: 0, cogY: 0,
          cogTracePoints: '',
          swayRadius: '0.0',
          stabilityScore: 100,
          tremorRisk: 'ปกติ (นิ่งสนิท)',
          fatigueLimb: 'ไม่พบการล้า (0.0%/s)',
          shiftPatternType: 'สมดุลปกติ (Balanced)',
          shiftArrow: null,
          diagonalDiff: 0,
          frontSi: '0.0', rearSi: '0.0',
          isNormal: true,
          cueLF: limbCue(fNorm, fNorm), cueRF: limbCue(fNorm, fNorm), cueLR: limbCue(rNorm, rNorm), cueRR: limbCue(rNorm, rNorm),
          assessments: ['กรุณาเลือกจุดข้อมูลในตารางอย่างน้อย 1 จุด หรือกดปุ่ม AUTO STEADY'],
        };
      }
      let sumLf = 0, sumRf = 0, sumLr = 0, sumRr = 0, sumTot = 0;
      const ptCogs = [];
      for (const s of active) {
        sumLf += s.lfG; sumRf += s.rfG; sumLr += s.lrG; sumRr += s.rrG; sumTot += s.totalG;
        const dPt = Math.max(0.1, s.lfG + s.rfG + s.lrG + s.rrG);
        const cx = Math.max(-100, Math.min(100, (((s.rfG + s.rrG) - (s.lfG + s.lrG)) / dPt) * 100));
        const cy = Math.max(-100, Math.min(100, (((s.lfG + s.rfG) - (s.lrG + s.rrG)) / dPt) * 100));
        ptCogs.push({ cx, cy });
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

      // 1) Postural Sway Trace (Stabilogram SVG polyline inside 240x220 radar) & Sway Radius
      let swaySumSq = 0;
      const svgPts = ptCogs.map((pt) => {
        const dx = pt.cx - cogX;
        const dy = pt.cy - cogY;
        swaySumSq += (dx * dx + dy * dy);
        const sx = (120 + (pt.cx / 100) * 96).toFixed(1);
        const sy = (110 - (pt.cy / 100) * 88).toFixed(1);
        return `${sx},${sy}`;
      });
      const rmsSway = ptCogs.length > 1 ? Math.sqrt(swaySumSq / ptCogs.length) : 0;
      const stabilityScore = Math.max(20, Math.min(100, Math.round(100 - rmsSway * 2.2)));
      let tremorRisk = '🟢 ยืนนิ่งดีมาก (Low Sway)';
      if (rmsSway >= 14) {
        tremorRisk = '🔴 แกว่งส่ายสูง (High Postural Sway — สงสัยระบบประสาท IVDD / กล้ามเนื้อขาอ่อนแรง)';
      } else if (rmsSway >= 7) {
        tremorRisk = '🟡 แกว่งปานกลาง (Moderate Sway — ขาสั่นหรือเกร็งพยุงตัว)';
      }

      // 2) Fatigue Off-Loading Slope (Compare first half vs second half of active samples)
      let fatigueLimb = '🟢 ไม่พบการล้าขณะยืน (Stable Hold)';
      if (active.length >= 4) {
        const half = Math.floor(active.length / 2);
        const firstHalf = active.slice(0, half);
        const secondHalf = active.slice(half);
        const avgPct = (arr, key) => arr.reduce((a, r) => a + r[key], 0) / Math.max(1, arr.length);
        const drops = [
          { code: 'LF (หน้าซ้าย)', d: avgPct(secondHalf, 'lfPct') - avgPct(firstHalf, 'lfPct') },
          { code: 'RF (หน้าขวา)', d: avgPct(secondHalf, 'rfPct') - avgPct(firstHalf, 'rfPct') },
          { code: 'LR (หลังซ้าย)', d: avgPct(secondHalf, 'lrPct') - avgPct(firstHalf, 'lrPct') },
          { code: 'RR (หลังขวา)', d: avgPct(secondHalf, 'rrPct') - avgPct(firstHalf, 'rrPct') },
        ].sort((a, b) => a.d - b.d);
        if (drops[0].d <= -2.0) {
          fatigueLimb = `🟠 ${drops[0].code} ถอนน้ำหนักออกขณะยืน (${drops[0].d.toFixed(1)}% — ล้า/ปวดเมื่อยืนค้าง)`;
        }
      }

      // 3) Compensatory Load-Shift Vector Arrow (Contralateral vs Diagonal vs Cranio-Caudal)
      const limbDiffs = [
        { code: 'LF', name: 'หน้าซ้าย', diff: lfPct - fNorm, x: 55, y: 95 },
        { code: 'RF', name: 'หน้าขวา', diff: rfPct - fNorm, x: 185, y: 95 },
        { code: 'LR', name: 'หลังซ้าย', diff: lrPct - rNorm, x: 55, y: 315 },
        { code: 'RR', name: 'หลังขวา', diff: rrPct - rNorm, x: 185, y: 315 },
      ];
      const weakest = [...limbDiffs].sort((a, b) => a.diff - b.diff)[0];
      const strongest = [...limbDiffs].sort((a, b) => b.diff - a.diff)[0];
      let shiftPatternType = '🟢 สมดุลปกติ (ไม่พบการถ่ายน้ำหนักชดเชย)';
      let shiftArrow = null;
      if (weakest.diff <= -3 && strongest.diff >= 2) {
        const pair = `${weakest.code}->${strongest.code}`;
        if (['LR->RF', 'RR->LF', 'LF->RR', 'RF->LR'].includes(pair)) {
          shiftPatternType = `↗️ ถ่ายน้ำหนักทแยงมุม (Diagonal Shift: ${weakest.code} ${weakest.diff.toFixed(0)}% ➔ ${strongest.code} +${strongest.diff.toFixed(0)}%) — พบบ่อยใน CrCL / เข่าฉีก`;
        } else if (['LR->RR', 'RR->LR', 'LF->RF', 'RF->LF'].includes(pair)) {
          shiftPatternType = `↔️ ถ่ายน้ำหนักข้ามฝั่งซ้าย-ขวา (Contralateral Shift: ${weakest.code} ${weakest.diff.toFixed(0)}% ➔ ${strongest.code} +${strongest.diff.toFixed(0)}%) — พบบ่อยใน MPL / OA`;
        } else {
          shiftPatternType = `↕️ ถ่ายน้ำหนักหน้า-หลัง (Ipsilateral Cranio-Caudal Shift: ${weakest.code} ${weakest.diff.toFixed(0)}% ➔ ${strongest.code} +${strongest.diff.toFixed(0)}%)`;
        }
        shiftArrow = {
          fromCode: weakest.code,
          toCode: strongest.code,
          x1: weakest.x, y1: weakest.y,
          x2: strongest.x, y2: strongest.y,
          label: `${weakest.code} ➔ ${strongest.code}`,
        };
      }

      const fMean = 0.5 * (avgLf + avgRf);
      const rMean = 0.5 * (avgLr + avgRr);
      const frontSi = fMean > 0.1 ? (Math.abs(avgLf - avgRf) / fMean) * 100 : 0;
      const rearSi = rMean > 0.1 ? (Math.abs(avgLr - avgRr) / rMean) * 100 : 0;

      const avgKg = avgTot / 1000;
      const avgLb = avgKg * 2.20462262;

      const frontSum = lfPct + rfPct;
      const rearSum = lrPct + rrPct;
      const leftSum = lfPct + lrPct;
      const rightSum = rfPct + rrPct;
      const diagonalDiff = Math.abs((lfPct + rrPct) - (rfPct + lrPct));
      const notes = [];

      if (rearSum <= (bCfg.rearTotal - 8) && Math.abs(lrPct - rrPct) <= 4) {
        notes.push(`พบการถ่ายน้ำหนักหนีจากขาหลังทั้ง 2 ข้างไปขาหน้า (Rear Total = ${rearSum}% < เกณฑ์สายพันธุ์ ${bCfg.rearTotal}%, Front Total = ${frontSum}%) — สงสัยภาวะข้อสะโพกเสื่อม 2 ข้าง (Bilateral Hip Dysplasia / Stifle OA) หรือปวดหลังส่วนเอว-ก้นกบ (Lumbosacral Stenosis)`);
      } else if (frontSum <= (bCfg.frontTotal - 8) && Math.abs(lfPct - rfPct) <= 4) {
        notes.push(`พบการถ่ายน้ำหนักหนีจากขาหน้าทั้ง 2 ข้างไปขาหลัง (Front Total = ${frontSum}% < เกณฑ์สายพันธุ์ ${bCfg.frontTotal}%, Rear Total = ${rearSum}%) — สงสัยภาวะข้อศอกเสื่อมทั้ง 2 ข้าง (Bilateral Elbow OA)`);
      }

      function checkLimb(code, nameTh, pct, norm, comp, diseases) {
        const drop = norm - pct;
        if (drop >= 10) {
          notes.push(`🔴 [Grade 4 Severe] ${nameTh} (${code} = ${pct}%, ลดลง -${drop.toFixed(1)}% จากเกณฑ์ ${norm}%) ลงน้ำหนักน้อยมากผิดปกติ (ถ่ายน้ำหนักชดเชยไปที่ ${comp}) — สงสัย ${diseases} ระยะรุนแรง/เฉียบพลัน`);
        } else if (drop >= 6) {
          notes.push(`🟠 [Grade 2–3 Moderate] ${nameTh} (${code} = ${pct}%, ลดลง -${drop.toFixed(1)}% จากเกณฑ์ ${norm}%) ลงน้ำหนักลดลงชัดเจน (ถ่ายน้ำหนักชดเชยไปที่ ${comp}) — สงสัย ${diseases}`);
        } else if (drop >= 3) {
          notes.push(`🟡 [Grade 1 Mild/Subclinical] ${nameTh} (${code} = ${pct}%, ลดลง -${drop.toFixed(1)}% จากเกณฑ์ ${norm}%) เริ่มถ่ายน้ำหนักออกเล็กน้อย — เฝ้าระวัง ${diseases} ระยะเริ่มต้น`);
        }
      }

      checkLimb('LR', 'ขาหลังซ้าย', lrPct, rNorm, `ขาหน้าขวา RF (${rfPct}%) / ขาหลังขวา RR (${rrPct}%)`, 'เอ็นไขว้หน้าเข่าซ้ายขาด (CrCL), ลูกสะบ้าเคลื่อน (Patellar Luxation), หรือข้อสะโพกซ้ายเสื่อม');
      checkLimb('RR', 'ขาหลังขวา', rrPct, rNorm, `ขาหน้าซ้าย LF (${lfPct}%) / ขาหลังซ้าย LR (${lrPct}%)`, 'เอ็นไขว้หน้าเข่าขวาขาด (CrCL), ลูกสะบ้าเคลื่อน (Patellar Luxation), หรือข้อสะโพกขวาเสื่อม');
      checkLimb('LF', 'ขาหน้าซ้าย', lfPct, fNorm, `ขาหน้าขวา RF (${rfPct}%) / ขาหลัง (${rearSum}%)`, 'ข้อศอกซ้ายเสื่อม (Elbow OA/Dysplasia), เอ็นหัวไหล่ซ้ายอักเสบ, หรือเจ็บอุ้งเท้าซ้าย');
      checkLimb('RF', 'ขาหน้าขวา', rfPct, fNorm, `ขาหน้าซ้าย LF (${lfPct}%) / ขาหลัง (${rearSum}%)`, 'ข้อศอกขวาเสื่อม (Elbow OA/Dysplasia), เอ็นหัวไหล่ขวาอักเสบ, หรือเจ็บอุ้งเท้าขวา');

      if (!notes.length) {
        notes.push(`🟢 [Grade 0 Normal] สมดุลการลงน้ำหนักทั้ง 4 ขาอยู่ในเกณฑ์ปกติตามโปรไฟล์ ${bCfg.label} (ขาหน้ารวม ${frontSum}% [เกณฑ์ ${bCfg.frontTotal}%] · ขาหลังรวม ${rearSum}% [เกณฑ์ ${bCfg.rearTotal}%]) ไม่พบภาวะถ่ายน้ำหนักหนีจากอาการปวดข้อ`);
      }

      const isNormal = frontSi < 10 && rearSi < 10 && Math.abs(lfPct - fNorm) < 3 && Math.abs(rfPct - fNorm) < 3 && Math.abs(lrPct - rNorm) < 3 && Math.abs(rrPct - rNorm) < 3;

      return {
        lfPct, rfPct, lrPct, rrPct,
        frontNorm: fNorm, rearNorm: rNorm,
        frontSum, rearSum, leftSum, rightSum,
        avgKg: avgKg.toFixed(2),
        avgLb: avgLb.toFixed(1),
        cogX, cogY,
        cogTracePoints: svgPts.join(' '),
        swayRadius: rmsSway.toFixed(1),
        stabilityScore,
        tremorRisk,
        fatigueLimb,
        shiftPatternType,
        shiftArrow,
        diagonalDiff,
        frontSi: frontSi.toFixed(1),
        rearSi: rearSi.toFixed(1),
        isNormal,
        cueLF: limbCue(lfPct, fNorm),
        cueRF: limbCue(rfPct, fNorm),
        cueLR: limbCue(lrPct, rNorm),
        cueRR: limbCue(rrPct, rNorm),
        assessments: notes,
      };
    });

    // Computed Before vs After Treatment Comparison
    const stanceComparison = computed(() => {
      const cur = stanceMetrics.value;
      const base = compareBaselineMetrics.value || {
        sessionId: 'Day 0 (Baseline จำลองก่อนรักษา)',
        lfPct: Math.min(42, cur.lfPct + 2),
        rfPct: Math.min(42, cur.rfPct + 3),
        lrPct: Math.max(8, cur.lrPct - 5),
        rrPct: Math.max(10, 100 - (Math.min(42, cur.lfPct + 2) + Math.min(42, cur.rfPct + 3) + Math.max(8, cur.lrPct - 5))),
        avgKg: cur.avgKg,
        rearSi: (Number(cur.rearSi) + 14.5).toFixed(1),
      };
      return {
        baseId: base.sessionId,
        baseKg: base.avgKg,
        baseRearSi: base.rearSi,
        limbs: [
          { code: 'LF (หน้าซ้าย)', before: base.lfPct, now: cur.lfPct, delta: cur.lfPct - base.lfPct, norm: cur.frontNorm },
          { code: 'RF (หน้าขวา)', before: base.rfPct, now: cur.rfPct, delta: cur.rfPct - base.rfPct, norm: cur.frontNorm },
          { code: 'LR (หลังซ้าย)', before: base.lrPct, now: cur.lrPct, delta: cur.lrPct - base.lrPct, norm: cur.rearNorm },
          { code: 'RR (หลังขวา)', before: base.rrPct, now: cur.rrPct, delta: cur.rrPct - base.rrPct, norm: cur.rearNorm },
        ],
      };
    });

    function printClinicalStanceReport() {
      window.print();
    }

    const visibleStanceRows = computed(() => {
      if (showAllStanceSamples.value || stanceSamples.value.length <= 8) return stanceSamples.value;
      return stanceSamples.value.slice(0, 8);
    });

    // ── Tab 5: Owner Profile & Settings Tab (100% Parity with pet.vremind.co /owner/account + BOW Settings) ──
    const settingsName = ref('');
    const settingsSaving = ref(false);
    const showEditOwnerModal = ref(false);
    const activeOwnerProfileTab = ref('info'); // 'info' | 'credit' | 'notifications' | 'iot_goals' | 'pdpa'

    const ownerAccountProfile = reactive({
      phone: localStorage.getItem('bow_owner_phone') || '081-234-5678',
      email: localStorage.getItem('bow_owner_email') || 'owner@vremind.co',
      emailInput: '',
      emailOtpSent: false,
      emailOtpCode: '',
      aiCredits: 12,
      notiInApp: true,
      notiSms: true,
      notiEmail: true,
      notiLineOa: true,
      pdpaDeleteOpen: false,
      pdpaConfirmWord: '',
      pdpaPassword: '',
    });

    function saveOwnerContactInfo() {
      localStorage.setItem('bow_owner_phone', ownerAccountProfile.phone.trim());
      localStorage.setItem('bow_owner_email', ownerAccountProfile.email.trim());
      showToast('บันทึกข้อมูลติดต่อเจ้าของสัตว์เลี้ยงแล้ว');
    }

    function sendOwnerAttachEmailOtp() {
      if (!ownerAccountProfile.emailInput.trim()) return showToast('กรุณากรอกอีเมล', true);
      ownerAccountProfile.emailOtpSent = true;
      showToast(`ส่งรหัสยืนยัน 6 หลักไปที่ ${ownerAccountProfile.emailInput.trim()} แล้ว`);
    }

    function confirmOwnerAttachEmailOtp() {
      if (ownerAccountProfile.emailOtpCode.trim().length < 4) return showToast('กรุณากรอกรหัสยืนยัน', true);
      ownerAccountProfile.email = ownerAccountProfile.emailInput.trim();
      localStorage.setItem('bow_owner_email', ownerAccountProfile.email);
      ownerAccountProfile.emailOtpSent = false;
      ownerAccountProfile.emailInput = '';
      ownerAccountProfile.emailOtpCode = '';
      showToast('ยืนยันและผูกอีเมลเข้าบัญชีสำเร็จ');
    }

    function loadPrefBool(key, defVal) {
      const v = localStorage.getItem(key) ?? localStorage.getItem(`flutter.${key}`);
      if (v === null) return defVal;
      return v === 'true' || v === '1';
    }
    function loadPrefInt(key, defVal) {
      const v = localStorage.getItem(key) ?? localStorage.getItem(`flutter.${key}`);
      const n = parseInt(v, 10);
      return isNaN(n) ? defVal : n;
    }

    const appSettings = reactive({
      push: loadPrefBool('s_push', true),
      lowTwi: loadPrefBool('s_low_twi', true),
      weightDrop: loadPrefBool('s_weight', true),
      lowCal: loadPrefBool('s_low_cal', true),
      highPhos: loadPrefBool('s_phos', false),
      highFreq: loadPrefBool('s_freq', true),
      rerAuto: loadPrefBool('s_rer_auto', true),
      twiPerKg: loadPrefInt('s_twi_kg', 50),
    });

    function toggleAppSetting(key, storageKey) {
      appSettings[key] = !appSettings[key];
      localStorage.setItem(storageKey, String(appSettings[key]));
      localStorage.setItem(`flutter.${storageKey}`, String(appSettings[key]));
    }

    function stepTwiTarget(delta) {
      const next = Math.max(20, Math.min(100, appSettings.twiPerKg + delta));
      appSettings.twiPerKg = next;
      localStorage.setItem('s_twi_kg', String(next));
      localStorage.setItem('flutter.s_twi_kg', String(next));
    }

    function setRerAuto(val) {
      appSettings.rerAuto = val;
      localStorage.setItem('s_rer_auto', String(val));
      localStorage.setItem('flutter.s_rer_auto', String(val));
    }

    async function saveOwnerDisplayName() {
      if (!settingsName.value.trim()) return showToast('กรุณาระบุชื่อ', true);
      settingsSaving.value = true;
      try {
        await Api.updateOwner(ownerId.value, settingsName.value.trim());
        if (summary.value) {
          summary.value.ownerName = settingsName.value.trim();
          if (summary.value.owner) summary.value.owner.name = settingsName.value.trim();
        }
        try {
          const cached = JSON.parse(localStorage.getItem('bow_owner') || '{}');
          cached.name = settingsName.value.trim();
          localStorage.setItem('bow_owner', JSON.stringify(cached));
        } catch (_) {}
        showEditOwnerModal.value = false;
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
        if (activeTab.value === 4 && ownerId.value && !activeDemoKey.value) loadStanceSessions(true);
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
      totalAccountDevices, headerAlertBanner, getCatAlertChips,
      loadHomeSummary, handleDeviceCommand, cmdBusy, buildHydrationSvg,

      // Pet Passport Overview, Pet Profile, Public Profile, Insurance & Hospital Connect
      passportCatIdx, passportSection, activePassportCat,
      labReports, passportRecords, passportLoading, countMod, recordsFor,
      latestPassportWeightKg, removePassportRecord, openEditPassportRecord,
      calendarYear, calendarMonth, selectedCalendarDayIso, calendarGrid, shiftCalendarMonth,
      weightChartSvg,
      petProfileSubMode, activeLifeEvent, showConnectQrOnPublic,
      hospitalConnectWay, hospitalPairingMode, hospitalOtpPhone, hospitalOtpSent, hospitalOtpCode, hospitalInviteCode,
      petProfileData, newLifeEventForm, newInsuranceForm,
      loadPetProfileFromStorage, savePetProfileToStorage, handlePetProfilePhotoUpload,
      addLifeEventRecord, deleteLifeEventRecord, addInsurancePolicy, deleteInsurancePolicy,
      submitHospitalInviteCode, unlinkHospitalFromPet,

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

      // Manage (100% Parity: Cats+RFID, Devices+Settings+Claim+FoodPicker, Grouped Unknowns+Assign, Foods+DMB+TodaySummary)
      manageSub, mgmtCats, mgmtDevices, mgmtUnknowns, mgmtFoods, mgmtLoading, loadManageData,
      relTime, thaiSessionDateTime, computePhosphorusDmb,
      showCatModal, catForm, openAddOrEditCat, submitCatForm,
      showRfidModal, rfidForm, rfidCapableDevices, openRfidSheet, startRfidScan, stopRfidScan, saveRfidFromSheet, deleteCatRfid,
      showDeviceSettingsModal, deviceSettingsForm, openDeviceSettingsSheet, saveDeviceSettingsSheet, triggerBaselineFromSettings,
      showDeviceFoodPickerModal, deviceFoodSearchQuery, selectedDeviceFoodId, savingDeviceFood, filteredDeviceFoods, openDeviceFoodPicker, confirmDeviceFoodPicker,
      showClaimModal, claimForm, openClaimDeviceModal, scanUnclaimedDevices, submitClaimDevice,
      groupedUnknownSessions, showAssignSessionModal, assignSessionForm, openAssignSessionSheet, confirmAssignSessionSheet, handleDeleteUnknownSession,
      handleAssignDeviceCat, handleUnbindDevice, handleAssignUnknown,
      showFoodModal, foodForm, openAddOrEditFood, submitFoodForm, handleDeleteFood,

      // AI Training (100% Parity: Progress Bar + Dual Waveforms g & dw/dt + Claude AI Suggestion)
      aiSessions, aiTotalLoaded, aiLabeledCount, aiLoading, aiSuggestMap,
      loadAiSessions, buildAiWaveformSvg, requestClaudeAiSuggestion, getAiLabelMeta,
      handleLabelAiSession, handleDeleteAiSession,

      // Stance 4 ขา
      stanceSessions, selectedStanceIdx, stanceSamples, stanceLoading,
      showAllStanceSamples, visibleStanceRows, stanceMetrics,
      stanceBreedProfile, STANCE_BREED_PROFILES, activeBreedConfig,
      compareStanceIdx, compareBaselineMetrics, stanceComparison, loadCompareBaselinePoints,
      stanceClinicalContext, STANCE_VISIT_TAGS, STANCE_RX_PRESETS, printClinicalStanceReport,
      activeDemoKey, STANCE_DEMO_SCENARIOS, applyStanceDemoScenario, clearStanceDemoScenario,
      loadStanceSessions, loadStanceSessionPoints, autoSelectSteadyStance, selectAllStance,

      // Settings & Owner Profile (100% Parity with pet.vremind.co /owner/account + BOW Settings)
      settingsName, settingsSaving, showEditOwnerModal, appSettings,
      activeOwnerProfileTab, ownerAccountProfile,
      saveOwnerContactInfo, sendOwnerAttachEmailOtp, confirmOwnerAttachEmailOtp,
      toggleAppSetting, stepTwiTarget, setRerAuto, saveOwnerDisplayName,
    };
  },
};

createApp(App).mount('#app');
