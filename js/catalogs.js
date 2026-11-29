// ═════════════════════════════════════════════════════════════════════════════
// VRemind · Clinical Catalogs, Pet Passport Models & Blood Metadata (100% Parity)
// ═════════════════════════════════════════════════════════════════════════════

export const API_ROOT = 'https://bow-iot-backend-production-5dc4.up.railway.app';
export const API_CAT  = `${API_ROOT}/api/cat`;

export const BLOOD_PARAM_META = {
  // 1.1 ค่าไต (Kidney / Renal Panel)
  CREA:     { group: 'chem_kidney', label: 'CREA (ค่าไต Creatinine)',     unit: 'mg/dL',  min: 0.8,   max: 2.1,    color: '#018FCC' },
  BUN:      { group: 'chem_kidney', label: 'BUN (ของเสียไต)',              unit: 'mg/dL',  min: 10.0,  max: 30.0,   color: '#0284C7' },
  BUN_CREA: { group: 'chem_kidney', label: 'BUN/CREA Ratio',               unit: 'ratio',  min: 4.0,   max: 27.0,   color: '#0369A1' },
  SDMA:     { group: 'chem_kidney', label: 'SDMA (ค่าไตระยะเริ่มต้น)',     unit: 'µg/dL',  min: 0.0,   max: 14.0,   color: '#0E7490' },
  PHOS:     { group: 'chem_kidney', label: 'PHOS (ฟอสฟอรัส)',              unit: 'mg/dL',  min: 2.6,   max: 6.0,    color: '#155E75' },

  // 1.2 ค่าตับและทางเดินน้ำดี (Liver & Hepatobiliary Panel)
  ALT:      { group: 'chem_liver',  label: 'ALT / SGPT (เอนไซม์ตับ)',     unit: 'U/L',    min: 10.0,  max: 75.0,   color: '#D97706' },
  AST:      { group: 'chem_liver',  label: 'AST / SGOT (เอนไซม์ตับ)',     unit: 'U/L',    min: 10.0,  max: 60.0,   color: '#B45309' },
  ALKP:     { group: 'chem_liver',  label: 'ALKP / Alk.Phos (ท่อน้ำดี)',  unit: 'U/L',    min: 10.0,  max: 80.0,   color: '#EA580C' },
  GGT:      { group: 'chem_liver',  label: 'GGT (ทางเดินน้ำดี)',           unit: 'U/L',    min: 0.0,   max: 10.0,   color: '#C2410C' },
  TBIL:     { group: 'chem_liver',  label: 'Total Bilirubin (ดีซ่านรวม)',  unit: 'mg/dL',  min: 0.0,   max: 0.8,    color: '#9A3412' },
  DBIL:     { group: 'chem_liver',  label: 'Direct Bilirubin (ดีซ่านตรง)', unit: 'mg/dL',  min: 0.0,   max: 0.3,    color: '#7C2D12' },
  NH3:      { group: 'chem_liver',  label: 'NH3 (แอมโมเนีย)',              unit: 'µmol/L', min: 0.0,   max: 95.0,   color: '#B91C1C' },
  TBA:      { group: 'chem_liver',  label: 'Bile Acids (กรดน้ำดี)',        unit: 'µmol/L', min: 0.0,   max: 15.0,   color: '#991B1B' },

  // 1.3 โปรตีน น้ำตาล ตับอ่อน ไขมัน กล้ามเนื้อ และฮอร์โมน
  TP:       { group: 'chem_other',  label: 'TP (โปรตีนรวม)',               unit: 'g/dL',   min: 5.7,   max: 8.9,    color: '#0D9488' },
  ALB:      { group: 'chem_other',  label: 'ALB (อัลบูมิน)',               unit: 'g/dL',   min: 2.3,   max: 3.9,    color: '#0F766E' },
  GLOB:     { group: 'chem_other',  label: 'GLOB (โกลบูลิน)',              unit: 'g/dL',   min: 2.8,   max: 5.1,    color: '#115E59' },
  ALB_GLOB: { group: 'chem_other',  label: 'A/G Ratio',                    unit: 'ratio',  min: 0.45,  max: 1.2,    color: '#134E4A' },
  GLU:      { group: 'chem_other',  label: 'GLU (น้ำตาลในเลือด)',          unit: 'mg/dL',  min: 70.0,  max: 150.0,  color: '#2563EB' },
  FRU:      { group: 'chem_other',  label: 'Fructosamine (น้ำตาลสะสม)',    unit: 'µmol/L', min: 190.0, max: 365.0,  color: '#1D4ED8' },
  CHOL:     { group: 'chem_other',  label: 'CHOL (คอเลสเตอรอล)',           unit: 'mg/dL',  min: 70.0,  max: 220.0,  color: '#4F46E5' },
  TRIG:     { group: 'chem_other',  label: 'TRIG (ไตรกลีเซอไรด์)',         unit: 'mg/dL',  min: 20.0,  max: 110.0,  color: '#4338CA' },
  AMYL:     { group: 'chem_other',  label: 'AMYL (อะไมเลส/ตับอ่อน)',       unit: 'U/L',    min: 500.0, max: 1500.0, color: '#7C3AED' },
  LIPA:     { group: 'chem_other',  label: 'LIPA (ไลเปส/ตับอ่อน)',         unit: 'U/L',    min: 100.0, max: 1400.0, color: '#6D28D9' },
  CK:       { group: 'chem_other',  label: 'CK / CPK (กล้ามเนื้อ)',         unit: 'U/L',    min: 50.0,  max: 450.0,  color: '#9333EA' },
  LDH:      { group: 'chem_other',  label: 'LDH',                          unit: 'U/L',    min: 50.0,  max: 500.0,  color: '#7E22CE' },
  TT4:      { group: 'chem_other',  label: 'Total T4 (ฮอร์โมนไทรอยด์)',    unit: 'µg/dL',  min: 0.8,   max: 4.7,    color: '#DB2777' },
  SAA:      { group: 'chem_other',  label: 'SAA (ค่าการอักเสบแมว)',        unit: 'µg/mL',  min: 0.0,   max: 5.0,    color: '#BE185D' },

  // 2. อิเล็กโทรไลต์ แร่ธาตุ และก๊าซในเลือด
  NA:       { group: 'electrolyte', label: 'Na+ (โซเดียม)',                unit: 'mmol/L', min: 147.0, max: 162.0,  color: '#0284C7' },
  K:        { group: 'electrolyte', label: 'K+ (โพแทสเซียม)',              unit: 'mmol/L', min: 3.5,   max: 5.8,    color: '#0369A1' },
  NA_K:     { group: 'electrolyte', label: 'Na/K Ratio',                   unit: 'ratio',  min: 27.0,  max: 38.0,   color: '#075985' },
  CL:       { group: 'electrolyte', label: 'Cl- (คลอไรด์)',                unit: 'mmol/L', min: 112.0, max: 129.0,  color: '#0891B2' },
  CA:       { group: 'electrolyte', label: 'CA (แคลเซียมรวม)',             unit: 'mg/dL',  min: 8.2,   max: 11.8,   color: '#059669' },
  ICA:      { group: 'electrolyte', label: 'iCa (แคลเซียมอิสระ)',          unit: 'mmol/L', min: 1.1,   max: 1.4,    color: '#047857' },
  MG:       { group: 'electrolyte', label: 'MG (แมกนีเซียม)',              unit: 'mg/dL',  min: 1.8,   max: 2.6,    color: '#10B981' },
  TCO2:     { group: 'electrolyte', label: 'tCO2 / HCO3',                  unit: 'mmol/L', min: 15.0,  max: 24.0,   color: '#6366F1' },
  LACT:     { group: 'electrolyte', label: 'Lactate (แลคเตท)',             unit: 'mmol/L', min: 0.5,   max: 2.5,    color: '#4F46E5' },

  // 3. เม็ดเลือดแดงและตัวชี้วัดโลหิตจาง (CBC - RBC)
  RBC:       { group: 'cbc_rbc',    label: 'RBC (เม็ดเลือดแดง)',           unit: 'M/µL',   min: 5.0,   max: 12.20,  color: '#E11D48' },
  HCT:       { group: 'cbc_rbc',    label: 'HCT / PCV (ความเข้มข้นเลือด)', unit: '%',      min: 30.0,  max: 52.3,   color: '#DC2626' },
  HGB:       { group: 'cbc_rbc',    label: 'HGB (ฮีโมโกลบิน)',            unit: 'g/dL',   min: 8.0,   max: 16.2,   color: '#BE123C' },
  MCV:       { group: 'cbc_rbc',    label: 'MCV (ขนาดเม็ดเลือดแดง)',       unit: 'fL',     min: 35.9,  max: 55.0,   color: '#9F1239' },
  MCH:       { group: 'cbc_rbc',    label: 'MCH (ฮีโมโกลบินเฉลี่ย)',       unit: 'pg',     min: 11.8,  max: 17.5,   color: '#881337' },
  MCHC:      { group: 'cbc_rbc',    label: 'MCHC (ความเข้มข้น HGB)',      unit: 'g/dL',   min: 28.1,  max: 36.0,   color: '#EA580C' },
  RDW:       { group: 'cbc_rbc',    label: 'RDW %',                        unit: '%',      min: 14.0,  max: 27.0,   color: '#D97706' },
  RDW_SD:    { group: 'cbc_rbc',    label: 'RDW-SD',                       unit: 'fL',     min: 25.0,  max: 45.0,   color: '#B45309' },
  RETIC:     { group: 'cbc_rbc',    label: 'RETIC (เม็ดเลือดแดงตัวอ่อน)',  unit: 'K/µL',   min: 3.0,   max: 50.0,   color: '#E11D48' },
  RETIC_PCT: { group: 'cbc_rbc',    label: '%RETIC',                       unit: '%',      min: 0.0,   max: 1.5,    color: '#F43F5E' },
  RET_HE:    { group: 'cbc_rbc',    label: 'RET-He',                       unit: 'pg',     min: 13.0,  max: 20.0,   color: '#9F1239' },
  NRBC:      { group: 'cbc_rbc',    label: 'nRBC',                         unit: '/100WBC',min: 0.0,   max: 1.0,    color: '#881337' },

  // 4. เม็ดเลือดขาวและเกล็ดเลือด (CBC - WBC & PLT)
  WBC:      { group: 'cbc_wbc',     label: 'WBC (เม็ดเลือดขาวรวม)',        unit: 'K/µL',   min: 2.87,  max: 19.50,  color: '#7C3AED' },
  NEU:      { group: 'cbc_wbc',     label: 'NEU จำนวน (นิวโทรฟิล)',        unit: 'K/µL',   min: 2.30,  max: 10.29,  color: '#6D28D9' },
  NEU_PCT:  { group: 'cbc_wbc',     label: '%NEU (นิวโทรฟิล %)',          unit: '%',      min: 35.0,  max: 75.0,   color: '#7E22CE' },
  BAND:     { group: 'cbc_wbc',     label: 'Band จำนวน (ตัวอ่อน)',         unit: 'K/µL',   min: 0.00,  max: 0.30,   color: '#5B21B6' },
  BAND_PCT: { group: 'cbc_wbc',     label: '%Band',                        unit: '%',      min: 0.0,   max: 3.0,    color: '#4C1D95' },
  LYM:      { group: 'cbc_wbc',     label: 'LYM จำนวน (ลิมโฟไซต์)',        unit: 'K/µL',   min: 0.92,  max: 6.88,   color: '#4F46E5' },
  LYM_PCT:  { group: 'cbc_wbc',     label: '%LYM (ลิมโฟไซต์ %)',          unit: '%',      min: 20.0,  max: 55.0,   color: '#4338CA' },
  MONO:     { group: 'cbc_wbc',     label: 'MONO จำนวน (โมโนไซต์)',        unit: 'K/µL',   min: 0.05,  max: 0.67,   color: '#3730A3' },
  MONO_PCT: { group: 'cbc_wbc',     label: '%MONO (โมโนไซต์ %)',          unit: '%',      min: 1.0,   max: 4.0,    color: '#312E81' },
  EOS:      { group: 'cbc_wbc',     label: 'EOS จำนวน (อีโอซิโนฟิล)',      unit: 'K/µL',   min: 0.17,  max: 1.57,   color: '#059669' },
  EOS_PCT:  { group: 'cbc_wbc',     label: '%EOS (อีโอซิโนฟิล %)',        unit: '%',      min: 2.0,   max: 12.0,   color: '#047857' },
  BASO:     { group: 'cbc_wbc',     label: 'BASO จำนวน (เบโซฟิล)',         unit: 'K/µL',   min: 0.00,  max: 0.26,   color: '#0D9488' },
  BASO_PCT: { group: 'cbc_wbc',     label: '%BASO (เบโซฟิล %)',           unit: '%',      min: 0.0,   max: 0.5,    color: '#0F766E' },
  PLT:      { group: 'cbc_plt',     label: 'PLT (เกล็ดเลือด)',            unit: 'K/µL',   min: 151.0, max: 600.0,  color: '#0D9488' },
  MPV:      { group: 'cbc_plt',     label: 'MPV (ขนาดเกล็ดเลือดเฉลี่ย)',   unit: 'fL',     min: 8.0,   max: 21.8,   color: '#0891B2' },
  PCT:      { group: 'cbc_plt',     label: 'PCT %',                        unit: '%',      min: 0.17,  max: 0.86,   color: '#0284C7' },
  PDW:      { group: 'cbc_plt',     label: 'PDW %',                        unit: '%',      min: 10.0,  max: 20.0,   color: '#0369A1' },
};

export const BLOOD_GROUPS = [
  { key: 'chem_kidney', title: '1.1 ค่าไต (Kidney / Renal Panel: CREA, BUN, SDMA, PHOS)' },
  { key: 'chem_liver',  title: '1.2 ค่าตับและทางเดินน้ำดี (Liver Panel: ALT, AST, ALKP, GGT, TBIL, NH3)' },
  { key: 'chem_other',  title: '1.3 โปรตีน น้ำตาล ตับอ่อน ไขมัน และฮอร์โมน (TP, ALB, GLU, AMYL, LIPA, TT4, SAA)' },
  { key: 'electrolyte', title: '2. อิเล็กโทรไลต์ แร่ธาตุ และก๊าซในเลือด (Na+, K+, Cl-, Ca, Mg, tCO2, Lactate)' },
  { key: 'cbc_rbc',     title: '3. เม็ดเลือดแดงและภาวะโลหิตจาง (CBC Red Blood Cells: RBC, HCT, HGB, MCV, RETIC)' },
  { key: 'cbc_wbc',     title: '4.1 เม็ดเลือดขาวแยกชนิด (CBC White Blood Cells: WBC, NEU, LYM, MONO, EOS, BASO)' },
  { key: 'cbc_plt',     title: '4.2 เกล็ดเลือด (CBC Platelets: PLT, MPV, PCT, PDW)' },
];

// ── 1. Vaccine Diseases & Product Catalog (100% Parity with BowPassportCatalogs) ──
export const CORE_VACCINE_DISEASES = [
  { key: 'rabies', name: 'โรคพิษสุนัขบ้า (Rabies)' },
  { key: 'fpv',    name: 'Feline Panleukopenia (ไข้หัดแมว FPV)' },
  { key: 'fhv',    name: 'Feline Viral Rhinotracheitis (หวัดแมว FHV-1)' },
  { key: 'fcv',    name: 'Feline Calicivirus (คาลิไซไวรัส FCV)' },
  { key: 'felv',   name: 'Feline Leukemia (ลูคีเมียแมว FeLV)' },
];

export const OPTIONAL_VACCINE_DISEASES = [
  { key: 'fip',       name: 'FIP (เยื่อบุช่องท้องอักเสบติดต่อ)' },
  { key: 'chlamydia', name: 'Chlamydophila felis (คลามิเดีย)' },
];

export const VACCINE_PRODUCTS = [
  { brand: 'Rabisin (Merial / Boehringer)',   subtitle: 'วัคซีนป้องกันโรคพิษสุนัขบ้า', diseases: ['rabies'], days: 365 },
  { brand: 'Defensor 3 (Zoetis)',             subtitle: 'วัคซีนป้องกันโรคพิษสุนัขบ้า', diseases: ['rabies'], days: 365 },
  { brand: 'Nobivac Rabies (MSD)',            subtitle: 'วัคซีนป้องกันโรคพิษสุนัขบ้า', diseases: ['rabies'], days: 365 },
  { brand: 'Felocell 3 (Zoetis)',             subtitle: 'วัคซีนรวมแมว 3 โรค (หัด + หวัดแมว FPV, FHV-1, FCV)', diseases: ['fpv', 'fhv', 'fcv'], days: 365 },
  { brand: 'Felocell 4 (Zoetis)',             subtitle: 'วัคซีนรวมแมว 4 โรค (FPV, FHV-1, FCV + Chlamydia)', diseases: ['fpv', 'fhv', 'fcv', 'chlamydia'], days: 365 },
  { brand: 'Purevax RCP (Boehringer)',        subtitle: 'วัคซีนรวมแมว 3 โรค (FPV, FHV-1, FCV)', diseases: ['fpv', 'fhv', 'fcv'], days: 365 },
  { brand: 'Purevax RCPCh FeLV (Boehringer)', subtitle: 'วัคซีนรวมแมว 5 โรค (หัด/หวัดแมว + คลามิเดีย + ลูคีเมีย)', diseases: ['fpv', 'fhv', 'fcv', 'chlamydia', 'felv'], days: 365 },
  { brand: 'Nobivac Tricat Trio (MSD)',       subtitle: 'วัคซีนรวมแมว 3 โรค (FPV, FHV-1, FCV)', diseases: ['fpv', 'fhv', 'fcv'], days: 365 },
  { brand: 'Leukocell 2 (Zoetis)',            subtitle: 'วัคซีนป้องกันโรคลูคีเมียแมว (FeLV)', diseases: ['felv'], days: 365 },
  { brand: 'Purevax FeLV (Boehringer)',       subtitle: 'วัคซีนป้องกันโรคลูคีเมียแมว (FeLV)', diseases: ['felv'], days: 365 },
  { brand: 'Bayovac R (Bayer / Elanco)',      subtitle: 'วัคซีนป้องกันโรคพิษสุนัขบ้า (Rabies)', diseases: ['rabies'], days: 365 },
  { brand: 'Rabigen Mono (Virbac)',           subtitle: 'วัคซีนป้องกันโรคพิษสุนัขบ้า (Rabies)', diseases: ['rabies'], days: 365 },
  { brand: 'Feligen CRP (Virbac)',            subtitle: 'วัคซีนรวมแมว 3 โรค (FPV, FHV-1, FCV)', diseases: ['fpv', 'fhv', 'fcv'], days: 365 },
  { brand: 'Leucogen (Virbac)',               subtitle: 'วัคซีนป้องกันโรคลูคีเมียแมว (FeLV)', diseases: ['felv'], days: 365 },
  { brand: 'Biofel PCH (Bioveta)',            subtitle: 'วัคซีนรวมแมว 3 โรค (FPV, FHV-1, FCV)', diseases: ['fpv', 'fhv', 'fcv'], days: 365 },
  { brand: 'Primucell FIP (Zoetis)',          subtitle: 'วัคซีนหยอดจมูกป้องกันโรค FIP', diseases: ['fip'], days: 365 },
];

// ── 2. Parasite Categories & Product Catalog (100% Parity) ──────────────────
export const MAIN_PARASITES = [
  { key: 'flea',      name: 'หมัด',            emoji: '🪲' },
  { key: 'tick',      name: 'เห็บ',            emoji: '🕷️' },
  { key: 'heartworm', name: 'พยาธิหนอนหัวใจ',   emoji: '❤️' },
  { key: 'roundworm', name: 'พยาธิไส้เดือน',    emoji: '🪱' },
  { key: 'mosquito',  name: 'ยุง',             emoji: '🦟' },
  { key: 'sarcoptes', name: 'ไรขี้เรื้อนแห้ง',  emoji: '🦠' },
  { key: 'demodex',   name: 'ไรขี้เรื้อนเปียก', emoji: '🩹' },
  { key: 'hookworm',  name: 'พยาธิปากขอ',       emoji: '🪝' },
];

export const SUB_PARASITES = [
  { key: 'flea_egg',        name: 'ไข่หมัด',             emoji: '🥚' },
  { key: 'flea_larva',      name: 'ตัวอ่อนหมัด',         emoji: '🐛' },
  { key: 'ear_mite',        name: 'ไรในหู',              emoji: '👂' },
  { key: 'tapeworm',        name: 'พยาธิตัวตืด',         emoji: '🎗️' },
  { key: 'bladder_worm',    name: 'พยาธิกระเพาะปัสสาวะ', emoji: '💧' },
  { key: 'lungworm',        name: 'พยาธิในปอด',          emoji: '🫁' },
  { key: 'stable_fly',      name: 'แมลงวันคอก',          emoji: '🪰' },
  { key: 'nematode',        name: 'พยาธิตัวกลม',         emoji: '➰' },
  { key: 'whipworm',        name: 'พยาธิแส้ม้า',         emoji: '🪱' },
  { key: 'eyeworm',         name: 'พยาธินัยน์ตา',        emoji: '👁️' },
  { key: 'esophageal_worm', name: 'พยาธิหลอดอาหาร',      emoji: '〰️' },
  { key: 'gi_worm',         name: 'พยาธิทางเดินอาหาร',   emoji: '🏥' },
];

export const PARASITE_PRODUCTS = [
  {
    product: 'Revolution Plus (Zoetis)',
    subtitle: 'หยดหลังคอ ป้องกันหมัด เห็บ ไรในหู พยาธิหนอนหัวใจ พยาธิตัวกลม/ปากขอ (30 วัน)',
    parasites: ['flea', 'tick', 'heartworm', 'roundworm', 'hookworm', 'flea_egg', 'flea_larva', 'ear_mite', 'nematode', 'gi_worm'],
    days: 30,
  },
  {
    product: 'Broadline (Boehringer)',
    subtitle: 'หยดหลังคอ ป้องกันครบทั้งหมัด เห็บ พยาธิหนอนหัวใจ พยาธิตัวกลม พยาธิตัวตืด (30 วัน)',
    parasites: ['flea', 'tick', 'heartworm', 'roundworm', 'hookworm', 'flea_egg', 'flea_larva', 'tapeworm', 'bladder_worm', 'lungworm', 'nematode', 'gi_worm'],
    days: 30,
  },
  {
    product: 'NexGard Combo (Boehringer)',
    subtitle: 'หยดหลังคอ ป้องกันหมัด เห็บ ไรในหู พยาธิหนอนหัวใจ พยาธิตัวตืด/ตัวกลม/ในปอด (30 วัน)',
    parasites: ['flea', 'tick', 'heartworm', 'roundworm', 'hookworm', 'ear_mite', 'tapeworm', 'lungworm', 'nematode', 'gi_worm'],
    days: 30,
  },
  {
    product: 'Advocate Cat (Elanco)',
    subtitle: 'หยดหลังคอ ป้องกันหมัด ไรในหู ไรขี้เรื้อน พยาธิหนอนหัวใจ พยาธิตัวกลม/ปอด (30 วัน)',
    parasites: ['flea', 'heartworm', 'roundworm', 'hookworm', 'sarcoptes', 'demodex', 'flea_larva', 'ear_mite', 'lungworm', 'nematode'],
    days: 30,
  },
  {
    product: 'Bravecto Plus Cat (MSD)',
    subtitle: 'หยดหลังคอ ป้องกันหมัด เห็บ ไรในหู พยาธิหนอนหัวใจ พยาธิตัวกลม/ปากขอ (นาน 90 วัน)',
    parasites: ['flea', 'tick', 'heartworm', 'roundworm', 'hookworm', 'ear_mite', 'nematode'],
    days: 90,
  },
  {
    product: 'Frontline Plus Cat (Boehringer)',
    subtitle: 'หยดหลังคอ ป้องกันหมัด ไข่หมัด ตัวอ่อนหมัด และเห็บ (30 วัน)',
    parasites: ['flea', 'tick', 'flea_egg', 'flea_larva'],
    days: 30,
  },
  {
    product: 'Drontal Cat (Elanco)',
    subtitle: 'ยาเม็ดถ่ายพยาธิในทางเดินอาหาร (พยาธิไส้เดือน พยาธิปากขอ พยาธิตัวตืด) (90 วัน)',
    parasites: ['roundworm', 'hookworm', 'tapeworm', 'nematode', 'gi_worm'],
    days: 90,
  },
  {
    product: 'Milbemax Cat (Elanco)',
    subtitle: 'ยาเม็ดถ่ายพยาธิตัวกลม ปากขอ ตัวตืด และป้องกันพยาธิหนอนหัวใจ (30 วัน)',
    parasites: ['heartworm', 'roundworm', 'hookworm', 'tapeworm', 'nematode', 'gi_worm'],
    days: 30,
  },
];

// ── 3. Symptoms, Vet Diagnoses & AI Vet Scribe Demo Scenarios ───────────────
export const DEFAULT_SYMPTOMS = [
  'ผิวหนัง', 'คัน', 'หู', 'อ้วก', 'ตา',
  'ท้องเสีย', 'ภูมิแพ้', 'เป็นแผล', 'ปาก',
  'เดินเซ', 'ไม่กินอาหาร', 'ซึม', 'ไอ/จาม', 'ปัสสาวะผิดปกติ',
];

export const VET_DIAGNOSES = [
  'ไม่ระบุ / รอผลตรวจจากสัตวแพทย์',
  'Vomitting Acute (อาเจียนเฉียบพลัน)',
  'Chronic Kidney Disease (โรคไตเรื้อรัง CKD)',
  'Feline Lower Urinary Tract Disease (กระเพาะปัสสาวะอักเสบ FLUTD)',
  'Gastroenteritis (ทางเดินอาหารอักเสบ / ท้องเสีย)',
  'Allergic Dermatitis (ผิวหนังอักเสบจากภูมิแพ้ / เชื้อรา)',
  'Upper Respiratory Infection (ไข้หวัดแมว URI)',
  'Stomatitis / Gingivitis (ช่องปากและเหงือกอักเสบ)',
  'Pancreatitis (ตับอ่อนอักเสบ)',
  'Anemia / Blood Parasite (โลหิตจาง / พยาธิเม็ดเลือด)',
];

export function getVetScribeDemoScenarios(catName) {
  return [
    {
      label: '🐱 เคส 1: ฉี่ไม่ออก/กระเพาะปัสสาวะอักเสบ (FIC)',
      durationSec: 75,
      transcript:
        `สัตวแพทย์: สวัสดีครับ วันนี้น้อง${catName} มีอาการยังไงมาครับ?\n` +
        `เจ้าของ: น้องเข้ากระบะทรายบ่อยมากตั้งแต่เมื่อคืนค่ะ เบ่งฉี่นานมากเกิน 10 รอบ แต่มีฉี่ออกแค่หยดเดียว สีออกชมพูจางๆ แล้วก็ร้องเหมือนเจ็บเวลาเบ่งค่ะ ช่วงนี้ที่บ้านเพิ่งรับแมวตัวใหม่มาด้วยค่ะ\n` +
        `สัตวแพทย์: เดี๋ยวหมอขอวัดไข้กับคลำกระเพาะปัสสาวะนะครับ... น้ำหนัก 4.2 กิโล อุณหภูมิ 101.8 ปกติ หัวใจ 180 ครั้งต่อนาที คลำกระเพาะปัสสาวะค่อนข้างตึงและเกร็งเจ็บเล็กน้อย แต่ยังบีบปัสสาวะออกได้ ยังไม่อุดตันครับ เดี๋ยวหมออัลตราซาวด์เช็กนิ่ว ให้น้ำเกลือใต้ผิวหนัง 100 ml แล้วจ่ายยาลดการหดเกร็งท่อปัสสาวะ Prazosin กับยาลดปวดลดเครียด Gabapentin กลับไปทาน 5 วันนะครับ อีก 3 วันนัดมาตรวจซ้ำครับ`,
    },
    {
      label: '🧪 เคส 2: โรคไตเรื้อรัง กินน้ำเยอะ ผอมลง (CKD)',
      durationSec: 90,
      transcript:
        `สัตวแพทย์: น้อง${catName} วันนี้มาตรวจตามอาการเรื่องน้ำหนักลดใช่ไหมครับ?\n` +
        `เจ้าของ: ใช่ค่ะ ช่วง 1 เดือนมานี้น้องกินน้ำบ่อยมาก ตักทรายแมวเจอก้อนฉี่ใหญ่เต็มกระบะทุกวัน น้ำหนักลดลงไปเยอะ ซึมลง กินอาหารเม็ดน้อยลงค่ะ\n` +
        `สัตวแพทย์: จากการตรวจร่างกาย น้ำหนัก 3.4 กิโล BCS 2.5/5 อุณหภูมิ 101.4 มีภาวะแห้งน้ำประมาณ 5% มีกลิ่นปากและเหงือกอักเสบเล็กน้อย คลำไตสองข้างขนาดค่อนข้างเล็กและผิวไม่เรียบ สงสัยภาวะโรคไตเรื้อรัง CKD IRIS Stage 2-3 ครับ เดี๋ยวหมอเจาะเลือดตรวจ BUN Creatinine SDMA อิเล็กโทรไลต์ ให้น้ำเกลือใต้ผิวหนัง RLS 100 ml จ่ายยากระตุ้นความอยากอาหาร Mirtazapine กับตัวจับฟอสฟอรัส และปรับเป็นอาหารโรคไตนะครับ นัดตรวจซ้ำอีก 7 วันครับ`,
    },
    {
      label: '🤮 เคส 3: อาเจียนเฉียบพลัน / ลำไส้อักเสบ (GI)',
      durationSec: 65,
      transcript:
        `สัตวแพทย์: วันนี้น้อง${catName} อาเจียนกี่ครั้งแล้วครับ?\n` +
        `เจ้าของ: อาเจียนตั้งแต่เช้ามืด 3 ครั้งแล้วค่ะ ครั้งแรกเป็นเศษอาหารที่กินเข้าไป ครั้งที่สองกับสามเป็นน้ำย่อยฟองสีเหลืองใส ตอนนี้ซึมมาก ไม่ยอมกินอาหารเปียกเลยค่ะ\n` +
        `สัตวแพทย์: วัดอุณหภูมิได้ 102.4 ฟาเรนไฮต์ น้ำหนัก 4.0 กิโล หัวใจเต้น 190 ครั้งต่อนาที เยื่อเมือกแห้งเล็กน้อย คลำช่องท้องลำไส้บีบตัวไวกว่าปกติแต่ไม่พบก้อนสิ่งแปลกปลอมชัดเจน วินิจฉัยเบื้องต้นเป็นกระเพาะและลำไส้อักเสบเฉียบพลันครับ วันนี้หมอฉีดยาระงับอาเจียน Cerenia ใต้ผิวหนัง ให้น้ำเกลือชดเชย และจ่ายยาลดกรด Omeprazole กับ Probiotic กลับไปทานที่บ้าน หากพรุ่งนี้ยังอาเจียนซ้ำต้องมา X-ray ช่องท้องนะครับ`,
    },
    {
      label: '🤧 เคส 4: หวัดแมว จาม น้ำมูก ขี้ตา (URI)',
      durationSec: 70,
      transcript:
        `สัตวแพทย์: น้อง${catName} มีอาการจามมากี่วันแล้วครับ?\n` +
        `เจ้าของ: จามติดกันมา 2 วันแล้วค่ะ วันนี้เริ่มมีน้ำมูกข้นๆ กับขี้ตาเกรอะทั้งสองข้าง พอเอาอาหารเปียกให้ดมก็เดินหนีเหมือนจมูกตันไม่ได้กลิ่นค่ะ\n` +
        `สัตวแพทย์: น้ำหนัก 3.8 กิโล อุณหภูมิ 102.8 มีไข้ต่ำๆ เยื่อบุตาอักเสบแดงเล็กน้อย มีน้ำมูกขาวขุ่น แต่ฟังเสียงปอดยังใสดีไม่มีปอดชื้นครับ เป็นหวัดแมวติดเชื้อทางเดินหายใจส่วนต้น เดี๋ยวหมอพ่นละอองยา Nebulization เปิดจมูกให้ 15 นาที แล้วจ่ายยาฆ่าเชื้อ Doxycycline ยาละลายเสมหะ Bromhexine และเจล L-Lysine กลับไปทานนะครับ`,
    },
    {
      label: '👁️ เคส 5: เจ็บตา / ตาแดง / เยื่อบุตาอักเสบ',
      durationSec: 55,
      transcript:
        `สัตวแพทย์: วันนี้น้อง${catName} มีอาการเจ็บตาข้างไหนมาครับ?\n` +
        `เจ้าของ: น้องเจ็บตาข้างขวาค่ะ หรี่ตาข้างเดียว ลืมตาไม่ค่อยขึ้น ตาแดงบวม มีขี้ตากับน้ำตาไหลออกมาเยอะ แล้วน้องพยายามเอาเท้าหน้าเกาตาตลอดเลยค่ะ\n` +
        `สัตวแพทย์: เดี๋ยวหมอส่องไฟตรวจตาและย้อมสีกระจกตาเช็กแผลนะครับ... เยื่อบุตาข้างขวาแดงบวมอักเสบ เดี๋ยวหมอล้างตาด้วยน้ำเกลือ จ่ายยาหยอดตาฆ่าเชื้อกับน้ำตาเทียมหยอดวันละ 4 ครั้ง และต้องใส่คอลลาร์กันเกาตาตลอด 24 ชั่วโมงนะครับ อีก 3 วันนัดมาดูตาซ้ำครับ`,
    },
  ];
}

// ── 4. Cat Food Brands & BCS Levels (`Pet weight record input.jpg`) ─────────
export const CAT_FOOD_BRANDS = [
  'Royal Canin Indoor',
  'Royal Canin Renal (อาหารโรคไต)',
  'Royal Canin Urinary S/O',
  'Royal Canin Gastrointestinal',
  'Nekko Pouch Senior',
  'Me-O (มีโอ)',
  "Hill's Prescription Diet k/d (โรคไต)",
  "Hill's Science Diet Indoor",
  'Purina Pro Plan Indoor',
  'Purina One',
  'Orijen Cat & Kitten',
  'Kaniva (คานิว่า)',
  'Pramy (พรามี่)',
];

export const BCS_ITEMS = [
  { score: 1, label: '1. Severely underweight', short: 'Severely Underweight' },
  { score: 2, label: '2. Underweight',          short: 'Underweight' },
  { score: 3, label: '3. Ideal weight',         short: 'Ideal Weight' },
  { score: 4, label: '4. Obesity',              short: 'Obesity' },
  { score: 5, label: '5. Severe obesity',       short: 'Severe Obesity' },
];

// ── 5. Reminder Types & Advance Notice Options (`Pet Reminder Record ui.jpg`) ──
export const REMINDER_TYPES = [
  'วัคซีน',
  'ป้องกันพยาธิ',
  'ตรวจเลือด',
  'ตรวจสุขภาพ/เจ็บป่วย',
  'ชั่งน้ำหนัก',
  'อาบน้ำตัดขน',
];

export const ADVANCE_NOTICE_OPTIONS = [
  'ไม่แจ้งเตือน',
  'แจ้งเตือน ณ วันนัด',
  'ก่อน 1 วัน',
  'ก่อน 3 วัน',
  'ก่อน 7 วัน',
];

// ── Date & Coverage Status Helpers (100% Parity with BowPassportCatalogs) ───
export function addDaysIso(isoDate, days) {
  const dt = isoDate ? new Date(isoDate) : new Date();
  if (isNaN(dt.getTime())) return new Date().toISOString().slice(0, 10);
  dt.setDate(dt.getDate() + Number(days || 0));
  return dt.toISOString().slice(0, 10);
}

export function formatShortThaiDate(isoDate) {
  if (!isoDate) return '-';
  const parts = String(isoDate).slice(0, 10).split('-');
  if (parts.length < 3) return isoDate;
  const y = (parseInt(parts[0], 10) + 543) % 100;
  return `${parts[2]}/${parts[1]}/${y}`;
}

export function formatFullThaiDate(isoDate) {
  if (!isoDate) return '-';
  const months = [
    'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
    'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม',
  ];
  const parts = String(isoDate).slice(0, 10).split('-');
  if (parts.length < 3) return isoDate;
  const y = parseInt(parts[0], 10) + 543;
  const m = parseInt(parts[1], 10) - 1;
  const d = parseInt(parts[2], 10);
  return `${d} ${months[m] || ''} ${y}`;
}

export function computeCoverageStatus(targetKey, records, listKeyName) {
  let latestDue = null;
  for (const r of (records || [])) {
    const items = r.payload?.items || [];
    for (const item of items) {
      const keys = item?.[listKeyName] || [];
      if (!keys.includes(targetKey)) continue;
      const dueStr = item.nextDueDate || item.protectionEndDate || '';
      if (!dueStr) continue;
      const dt = new Date(dueStr);
      if (!isNaN(dt.getTime())) {
        if (!latestDue || dt > latestDue) latestDue = dt;
      }
    }
  }
  if (!latestDue) {
    return { status: 'none', due: 'ไม่คุ้มครอง', remain: 'ไม่คุ้มครอง' };
  }
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const dueDay = new Date(latestDue.getFullYear(), latestDue.getMonth(), latestDue.getDate());
  const diffDays = Math.round((dueDay - today) / 86400000);
  const dueIso = latestDue.toISOString().slice(0, 10);
  if (diffDays >= 0) {
    return { status: 'covered', due: formatShortThaiDate(dueIso), remain: `อีก ${diffDays} วัน` };
  }
  return { status: 'overdue', due: 'เกินกำหนด', remain: `เกินมา ${Math.abs(diffDays)} วัน` };
}

export const AI_LABELS = [
  { wasteType: 'urine',        emoji: '💧', name: 'ปัสสาวะ',     color: '#2563EB', bg: '#EFF6FF' },
  { wasteType: 'urine_low',    emoji: '💧', name: 'ปัสสาวะน้อย', color: '#3B82F6', bg: '#EFF6FF' },
  { wasteType: 'feces',        emoji: '🟤', name: 'อุจจาระ',     color: '#7C3AED', bg: '#F5F3FF' },
  { wasteType: 'feces_liquid', emoji: '💩', name: 'อุจจาระเหลว', color: '#9333EA', bg: '#F5F3FF' },
  { wasteType: 'visit',        emoji: '🐾', name: 'เดินผ่าน',    color: '#4B5563', bg: '#F3F4F6' },
  { wasteType: 'sleep',        emoji: '😴', name: 'นอนหลับ',     color: '#0D9488', bg: '#F0FDFA' },
];

export const ORTHO_GRADES = [
  {
    grade: '🟢 ปกติ (Normal / Grade 0)',
    range: 'ขาหน้า 28–32% | ขาหลัง 18–22% (SI < 6%)',
    desc: 'สมดุลปกติ ไม่พบภาวะปวดข้อหรือขากะเผลก',
  },
  {
    grade: '🟡 ระยะเริ่มต้น (Mild / Grade 1)',
    range: 'ขาหน้า 25–27% | ขาหลัง 15–17% (SI 6–15%)',
    desc: 'เจ็บข้อระยะซ่อนเร้น (ตาเปล่ามักมองไม่เห็นตอนเดิน): ข้อเสื่อมระยะแรก (Early OA), สะบ้าเคลื่อนเกรด 1–2',
  },
  {
    grade: '🟠 ปานกลาง (Moderate / Grade 2–3)',
    range: 'ขาหน้า 18–24% | ขาหลัง 10–14% (SI 16–40%)',
    desc: 'เจ็บข้อชัดเจน: เอ็นไขว้หน้าเข่าขาด (CrCL Rupture), ข้อสะโพกเสื่อม (Hip Dysplasia), สะบ้าเคลื่อนเกรด 2–3',
  },
  {
    grade: '🔴 รุนแรง (Severe / Grade 4–5)',
    range: 'ขาหน้า < 18% | ขาหลัง < 10% (SI > 40%)',
    desc: 'ปวดรุนแรง/แทบไม่ลงน้ำหนัก: เอ็นไขว้หน้าขาดพร้อมหมอนรองกระดูกเข่าฉีก (Meniscal Tear), กระดูกร้าว/หัก, ข้อหลุด',
  },
];

export const ORTHO_PATTERNS = [
  {
    title: '1. เจ็บขาหลังข้างเดียว (Unilateral Hindlimb Pain)',
    desc: 'ขาหลังข้างที่เจ็บลดเหลือ 10–16% (สีส้ม/แดง) และถ่ายน้ำหนักทแยงมุมไปขาหน้าฝั่งตรงข้ามพุ่งเป็น 33–40% (สีฟ้า) → ตรวจข้อเข่า (CrCL / ลูกสะบ้าเคลื่อน) และข้อสะโพกข้างที่รับน้ำหนักน้อย',
  },
  {
    title: '2. เจ็บขาหลังทั้ง 2 ข้าง (Bilateral Hindlimb / Lumbosacral)',
    desc: 'ขาหลัง 2 ข้างดูเท่ากันแต่ผลรวมขาหลังตกต่ำกว่า < 32% (ปกติ 40%) โดยโยกน้ำหนักไปขาหน้าทั้งคู่ (> 68%, จุด CoG พุ่งขึ้นด้านบน) → ตรวจข้อสะโพกเสื่อม 2 ข้าง หรือกระดูกสันหลังส่วนเอว-ก้นกบ (LS Stenosis)',
  },
  {
    title: '3. เจ็บขาหน้าข้างเดียวหรือ 2 ข้าง (Forelimb / Elbow OA)',
    desc: 'ขาหน้าข้างที่เจ็บลดต่ำกว่า < 26% (หรือรวมขาหน้า < 52%) และถ่ายน้ำหนักถอยไปขาหลัง (> 45%, จุด CoG ถอยลงล่าง) → ตรวจข้อศอกเสื่อม (Elbow OA ซึ่งพบบ่อยที่สุดในแมวสูงอายุ) หรือข้อไหล่',
  },
  {
    title: '4. การติดตามผลหลังรักษา (Rehab & NSAIDs / Solensia / Post-TPLO)',
    desc: 'ใช้วัดเปรียบเทียบก่อน-หลังให้ยาลดปวดหรือหลังผ่าตัดเข่า (สัปดาห์ที่ 1: ~10% → สัปดาห์ที่ 4: ~15% → สัปดาห์ที่ 8–12: กลับสู่เกณฑ์ปกติ 19–20%)',
  },
];

export const ORTHO_REFERENCES = [
  {
    title: '1. Clough WT, Canapp SO, Taboada L, et al. (2018) — Veterinary Medicine and Science, 4(4): 324–331.',
    detail: '"Sensitivity and specificity of a weight distribution platform for the detection of objective lameness and orthopaedic disease" — พิสูจน์เกณฑ์มาตรฐานการกระจายน้ำหนักขณะยืน 4 ขาของสุนัขและสัตว์เลี้ยงสุขภาพดีที่ ขาหน้า 60% (LF 30% : RF 30%) และขาหลัง 40% (LR 20% : RR 20%) รวมถึงกลไกการถ่ายน้ำหนักชดเชย (Compensatory Weight Shift — สีฟ้า) ไปยังขาฝั่งตรงข้ามเมื่อขาข้างหนึ่งบาดเจ็บ (สีส้ม/แดง)',
  },
  {
    title: '2. Verdugo MR, Rahal SC, Agostinho FS, et al. (2013) — BMC Veterinary Research, 9:129 (DOI: 10.1186/1746-6148-9-129).',
    detail: '"Kinetic and temporospatial parameters in male and female cats" — ยืนยันสัดส่วนการลงน้ำหนักในแมวโตเต็มวัยสุขภาพดีทั้งเพศผู้และเพศเมียอยู่ที่ขาหน้า ~58–60% (ข้างละ ~30%) และขาหลัง ~40–42% (ข้างละ ~20%)',
  },
  {
    title: '3. Lascelles BDX, et al. (2007/2010) & Stadig SM, Bergh AK (2015) — Journal of Feline Medicine and Surgery (JFMS).',
    detail: '"Evaluation of a pressure walkway system for measurement of vertical forces in clinically normal cats and cats with osteoarthritis" — ใช้การวัดแรงกดแนวตั้งแยก 4 ขาตรวจจับภาวะข้อเสื่อม (Feline OA) ในแมวสูงอายุซึ่งมักไม่แสดงอาการเดินกะเผลกให้เห็นด้วยตาเปล่า',
  },
  {
    title: '4. Millis DL & Levine D — Canine Rehabilitation and Physical Therapy (2nd Ed., Elsevier) & Tobias KM, Johnston SA — Veterinary Surgery: Small Animal.',
    detail: 'ตำรามาตรฐานศัลยศาสตร์กระดูกและเวชศาสตร์ฟื้นฟูสัตวแพทย์ ระบุเกณฑ์ Normal Static Weight Bearing (30% : 30% : 20% : 20%) และการประเมิน Symmetry Index (SI > 6–10% บ่งชี้ภาวะ Lameness ที่มีนัยสำคัญทางคลินิก)',
  },
];
