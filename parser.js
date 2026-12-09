/**
 * Hacettepe Üniversitesi Not Durum Belgesi (BİLSİS) ve e-Devlet Not Döküm Belgesi
 * (Transcript) ayrıştırıcı, ANO/AGNO hesaplayıcı ve dönem sonu GPA tahmin motoru.
 *
 * Saf ES modülüdür: DOM veya ağ bağımlılığı yoktur.
 * Hem tarayıcıda (app.js) hem Node testlerinde (tests/parse.test.mjs) kullanılır.
 */

export const DEFAULT_GRADE_SYSTEM = 'hacettepe';

const HACETTEPE_SCALE = Object.freeze({
  A1: 4.0,
  A2: 3.75,
  A3: 3.5,
  B1: 3.25,
  B2: 3.0,
  B3: 2.75,
  C1: 2.5,
  C2: 2.25,
  C3: 2.0,
  D: 1.75,
  F1: 0.0,
  F2: 0.0,
  F3: 0.0,
  F4: 0.0,
  F6: 0.0,
  K: 0.0,
  G: null,
  M: null,
  '--': null,
});

export const GRADE_SYSTEMS = Object.freeze({
  hacettepe: Object.freeze({
    id: 'hacettepe',
    label: 'Hacettepe (A1–F6)',
    title: 'Hacettepe Üniversitesi Not Ölçeği',
    scale: HACETTEPE_SCALE,
    minPassingPoint: 1.75,
    defaultGrade: 'B2',
    altDefaultGrade: 'A3',
    topGrade: 'A1',
    lowestGrade: Object.freeze({ grade: 'F3', points: 0.0 }),
    bulkGrades: Object.freeze(['A1', 'A2', 'A3', 'B1', 'B2', 'B3', 'C1']),
    passingGradesAsc: Object.freeze([
      { grade: 'F3', points: 0.0 },
      { grade: 'D', points: 1.75 },
      { grade: 'C3', points: 2.0 },
      { grade: 'C2', points: 2.25 },
      { grade: 'C1', points: 2.5 },
      { grade: 'B3', points: 2.75 },
      { grade: 'B2', points: 3.0 },
      { grade: 'B1', points: 3.25 },
      { grade: 'A3', points: 3.5 },
      { grade: 'A2', points: 3.75 },
      { grade: 'A1', points: 4.0 },
    ]),
    selectableGrades: Object.freeze([
      { grade: 'A1', label: 'A1 (4,00)', points: 4.0 },
      { grade: 'A2', label: 'A2 (3,75)', points: 3.75 },
      { grade: 'A3', label: 'A3 (3,50)', points: 3.5 },
      { grade: 'B1', label: 'B1 (3,25)', points: 3.25 },
      { grade: 'B2', label: 'B2 (3,00)', points: 3.0 },
      { grade: 'B3', label: 'B3 (2,75)', points: 2.75 },
      { grade: 'C1', label: 'C1 (2,50)', points: 2.5 },
      { grade: 'C2', label: 'C2 (2,25)', points: 2.25 },
      { grade: 'C3', label: 'C3 (2,00)', points: 2.0 },
      { grade: 'D', label: 'D (1,75)', points: 1.75 },
      { grade: 'F3', label: 'F3 (0,00)', points: 0.0 },
      { grade: 'F1', label: 'F1 — Devamsız (0,00)', points: 0.0 },
      { grade: 'F2', label: 'F2 — Sınava Girmedi (0,00)', points: 0.0 },
      { grade: 'G', label: 'G — Geçti (Ort. dışı)', points: null },
      { grade: 'K', label: 'K — Kaldı (0,00)', points: 0.0 },
    ]),
    referenceItems: Object.freeze([
      ['A1', '4,00'],
      ['A2', '3,75'],
      ['A3', '3,50'],
      ['B1', '3,25'],
      ['B2', '3,00'],
      ['B3', '2,75'],
      ['C1', '2,50'],
      ['C2', '2,25'],
      ['C3', '2,00'],
      ['D', '1,75'],
      ['F1–F6', '0,00'],
      ['K', '0,00'],
      ['G / M', 'Hariç'],
    ]),
    noteHtml:
      'GPA ve CGPA hesabı AKTS ağırlıklıdır: <code>Σ(katsayı × AKTS) / Σ(AKTS)</code>. <strong>G</strong> (Geçti) ve <strong>M</strong> (Muaf) ortalamaya AKTS ile girmez; <strong>F1–F6</strong> ve <strong>K</strong> 0,00 sayılır.',
  }),
  harf: Object.freeze({
    id: 'harf',
    label: 'AA–FF',
    title: 'AA–FF Not Ölçeği',
    scale: Object.freeze({
      AA: 4.0,
      BA: 3.5,
      BB: 3.0,
      CB: 2.5,
      CC: 2.0,
      DC: 1.5,
      DD: 1.0,
      FD: 0.5,
      FF: 0.0,
      G: null,
      K: null,
      M: null,
      '--': null,
    }),
    minPassingPoint: 1.0,
    defaultGrade: 'BB',
    altDefaultGrade: 'BA',
    topGrade: 'AA',
    lowestGrade: Object.freeze({ grade: 'FF', points: 0.0 }),
    bulkGrades: Object.freeze(['AA', 'BA', 'BB', 'CB', 'CC', 'DC', 'DD']),
    passingGradesAsc: Object.freeze([
      { grade: 'FF', points: 0.0 },
      { grade: 'FD', points: 0.5 },
      { grade: 'DD', points: 1.0 },
      { grade: 'DC', points: 1.5 },
      { grade: 'CC', points: 2.0 },
      { grade: 'CB', points: 2.5 },
      { grade: 'BB', points: 3.0 },
      { grade: 'BA', points: 3.5 },
      { grade: 'AA', points: 4.0 },
    ]),
    selectableGrades: Object.freeze([
      { grade: 'AA', label: 'AA (4,00)', points: 4.0 },
      { grade: 'BA', label: 'BA (3,50)', points: 3.5 },
      { grade: 'BB', label: 'BB (3,00)', points: 3.0 },
      { grade: 'CB', label: 'CB (2,50)', points: 2.5 },
      { grade: 'CC', label: 'CC (2,00)', points: 2.0 },
      { grade: 'DC', label: 'DC (1,50)', points: 1.5 },
      { grade: 'DD', label: 'DD (1,00)', points: 1.0 },
      { grade: 'FD', label: 'FD (0,50)', points: 0.5 },
      { grade: 'FF', label: 'FF (0,00)', points: 0.0 },
      { grade: 'G', label: 'G — Geçti (Ort. dışı)', points: null },
      { grade: 'K', label: 'K — Kaldı (Ort. dışı)', points: null },
    ]),
    referenceItems: Object.freeze([
      ['AA', '4,00'],
      ['BA', '3,50'],
      ['BB', '3,00'],
      ['CB', '2,50'],
      ['CC', '2,00'],
      ['DC', '1,50'],
      ['DD', '1,00'],
      ['FD', '0,50'],
      ['FF', '0,00'],
      ['G / K / M', 'Hariç'],
    ]),
    noteHtml:
      'GPA ve CGPA hesabı AKTS ağırlıklıdır: <code>Σ(katsayı × AKTS) / Σ(AKTS)</code>. <strong>DD</strong> ve üstü geçer; <strong>FD</strong> ve <strong>FF</strong> kalır. <strong>G</strong>, <strong>K</strong> ve <strong>M</strong> ortalamaya girmez.',
  }),
  plusminus: Object.freeze({
    id: 'plusminus',
    label: 'A+–F',
    title: 'A+–F Not Ölçeği',
    scale: Object.freeze({
      'A+': 4.0,
      A: 4.0,
      'A-': 3.7,
      'B+': 3.3,
      B: 3.0,
      'B-': 2.7,
      'C+': 2.3,
      C: 2.0,
      'C-': 1.7,
      'D+': 1.3,
      D: 1.0,
      'D-': 0.7,
      F: 0.0,
      G: null,
      K: null,
      M: null,
      '--': null,
    }),
    minPassingPoint: 0.7,
    defaultGrade: 'B',
    altDefaultGrade: 'A-',
    topGrade: 'A',
    lowestGrade: Object.freeze({ grade: 'F', points: 0.0 }),
    bulkGrades: Object.freeze(['A+', 'A', 'A-', 'B+', 'B', 'B-', 'C+']),
    passingGradesAsc: Object.freeze([
      { grade: 'F', points: 0.0 },
      { grade: 'D-', points: 0.7 },
      { grade: 'D', points: 1.0 },
      { grade: 'D+', points: 1.3 },
      { grade: 'C-', points: 1.7 },
      { grade: 'C', points: 2.0 },
      { grade: 'C+', points: 2.3 },
      { grade: 'B-', points: 2.7 },
      { grade: 'B', points: 3.0 },
      { grade: 'B+', points: 3.3 },
      { grade: 'A-', points: 3.7 },
      { grade: 'A', points: 4.0 },
      { grade: 'A+', points: 4.0 },
    ]),
    selectableGrades: Object.freeze([
      { grade: 'A+', label: 'A+ (4,00)', points: 4.0 },
      { grade: 'A', label: 'A (4,00)', points: 4.0 },
      { grade: 'A-', label: 'A- (3,70)', points: 3.7 },
      { grade: 'B+', label: 'B+ (3,30)', points: 3.3 },
      { grade: 'B', label: 'B (3,00)', points: 3.0 },
      { grade: 'B-', label: 'B- (2,70)', points: 2.7 },
      { grade: 'C+', label: 'C+ (2,30)', points: 2.3 },
      { grade: 'C', label: 'C (2,00)', points: 2.0 },
      { grade: 'C-', label: 'C- (1,70)', points: 1.7 },
      { grade: 'D+', label: 'D+ (1,30)', points: 1.3 },
      { grade: 'D', label: 'D (1,00)', points: 1.0 },
      { grade: 'D-', label: 'D- (0,70)', points: 0.7 },
      { grade: 'F', label: 'F (0,00)', points: 0.0 },
      { grade: 'G', label: 'G — Geçti (Ort. dışı)', points: null },
      { grade: 'K', label: 'K — Kaldı (Ort. dışı)', points: null },
    ]),
    referenceItems: Object.freeze([
      ['A+', '4,00'],
      ['A', '4,00'],
      ['A-', '3,70'],
      ['B+', '3,30'],
      ['B', '3,00'],
      ['B-', '2,70'],
      ['C+', '2,30'],
      ['C', '2,00'],
      ['C-', '1,70'],
      ['D+', '1,30'],
      ['D', '1,00'],
      ['D-', '0,70'],
      ['F', '0,00'],
      ['G / K / M', 'Hariç'],
    ]),
    noteHtml:
      'GPA ve CGPA hesabı AKTS ağırlıklıdır: <code>Σ(katsayı × AKTS) / Σ(AKTS)</code>. <strong>D-</strong> ve üstü geçer; <strong>F</strong> kalır. <strong>G</strong>, <strong>K</strong> ve <strong>M</strong> ortalamaya girmez.',
  }),
});

export const GRADE_SCALE = GRADE_SYSTEMS.hacettepe.scale;

/** Geçer/kalır sayısal katsayısı olan notlar (düşükten yükseğe, hedef önerisi için). */
export const PASSING_GRADES_ASC = GRADE_SYSTEMS.hacettepe.passingGradesAsc;

/** Tahmin ekranındaki seçilebilir harf notları. */
export const SELECTABLE_GRADES = GRADE_SYSTEMS.hacettepe.selectableGrades;

export const DEFAULT_EXPECTED_GRADE = GRADE_SYSTEMS.hacettepe.defaultGrade;

const SYSTEM_MARKERS = Object.freeze({
  hacettepe: new Set(['A1', 'A2', 'A3', 'B1', 'B2', 'B3', 'C1', 'C2', 'C3', 'F1', 'F2', 'F3', 'F4', 'F6']),
  harf: new Set(['AA', 'BA', 'BB', 'CB', 'CC', 'DC', 'DD', 'FD', 'FF']),
  plusminus: new Set(['A+', 'A-', 'B+', 'B-', 'C+', 'C-', 'D+', 'D-', 'A', 'B', 'C', 'F']),
});

/**
 * Verilen kimliğe karşılık gelen not sistemi tanımını döndürür (geçersizse hacettepe).
 * @param {string} [systemId]
 */
export function getGradeSystem(systemId) {
  return (systemId && GRADE_SYSTEMS[systemId]) || GRADE_SYSTEMS[DEFAULT_GRADE_SYSTEM];
}

/**
 * Ders harf notları dizisinden not sistemini ayırt edici harflerin sayısına göre algılar.
 * Ortak veya belirsiz notlar (D, G, K, M, --) oy vermez; algılanamazsa hacettepe döner.
 * @param {string[]} grades
 * @returns {'hacettepe' | 'harf' | 'plusminus'}
 */
export function detectGradeSystem(grades) {
  const counts = { hacettepe: 0, harf: 0, plusminus: 0 };
  for (const raw of grades || []) {
    if (!raw) continue;
    const key = String(raw).trim().toUpperCase();
    if (SYSTEM_MARKERS.hacettepe.has(key)) counts.hacettepe += 1;
    else if (SYSTEM_MARKERS.harf.has(key)) counts.harf += 1;
    else if (SYSTEM_MARKERS.plusminus.has(key)) counts.plusminus += 1;
  }
  let best = DEFAULT_GRADE_SYSTEM;
  for (const id of ['harf', 'plusminus']) {
    if (counts[id] > counts[best]) best = id;
  }
  return counts[best] > 0 ? best : DEFAULT_GRADE_SYSTEM;
}

export const FORMAT_LABELS = Object.freeze({
  bilsis: 'BİLSİS (Hacettepe)',
  edevlet: 'e-Devlet',
});

/**
 * Türkçe veya İngilizce ondalık sayıyı Number'a çevirir.
 * @param {string|number|null|undefined} value
 * @returns {number|null}
 */
export function parseDecimal(value) {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null;
  }
  if (typeof value !== 'string') return null;
  const cleaned = value.trim();
  if (!cleaned || cleaned === '--' || cleaned === '-') return null;
  const normalized = cleaned.replace(',', '.');
  const num = Number(normalized);
  return Number.isFinite(num) ? num : null;
}

/**
 * Standart yarı-yukarı 2 ondalık yuvarlama (PDF yuvarlamasıyla uyumlu).
 * @param {number} value
 * @returns {number}
 */
export function round2(value) {
  if (!Number.isFinite(value)) return 0;
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * Sayıyı Türkçe virgüllü formata çevirir.
 * @param {number|null|undefined} value
 * @param {number} decimals
 * @returns {string}
 */
export function formatTrNumber(value, decimals = 2) {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return '--';
  }
  return value.toFixed(decimals).replace('.', ',');
}

/**
 * Harf notunun 4'lük sistem katsayısını döndürür.
 * Ortalamaya girmeyen notlar (G, M, -- ve hacettepe dışı K) için null döner.
 * @param {string} grade
 * @param {string} [systemId]
 * @returns {number|null}
 */
export function getGradePoint(grade, systemId = DEFAULT_GRADE_SYSTEM) {
  if (!grade) return null;
  const key = String(grade).trim().toUpperCase();
  const { scale } = getGradeSystem(systemId);
  if (Object.prototype.hasOwnProperty.call(scale, key)) {
    return scale[key];
  }
  return null;
}

/**
 * Dosya metninden transkript formatını otomatik algılar.
 * "NOT DÖKÜM BELGESİ" → e-Devlet, "Not Durum Belgesi" → BİLSİS.
 * @param {string} text
 * @returns {'edevlet' | 'bilsis'}
 */
export function detectTranscriptFormat(text) {
  const src = String(text || '');
  if (/NOT\s+DÖKÜM\s+BELGES[İI]/i.test(src)) {
    return 'edevlet';
  }
  if (/Not\s+Durum\s+Belgesi/i.test(src)) {
    return 'bilsis';
  }
  // Başlık satırları kesilmiş metinler için yedek sezgi
  if (/\bDNO\s*:\s*\d|\bGNO\s*:\s*\d|\bTAKTS\s*:\s*\d/i.test(src)) {
    return 'edevlet';
  }
  return 'bilsis';
}

/**
 * pdf.js getTextContent().items dizisinden satır dizisi üretir.
 * Y koordinatına göre aynı satırdaki öğeleri gruplar ve X'e göre sıralar.
 * @param {Array<{str: string, transform: number[]}>} items
 * @returns {string[]}
 */
export function extractLinesFromPdfItems(items) {
  const rows = [];
  const Y_TOLERANCE = 2.5;

  for (const item of items) {
    if (!item || typeof item.str !== 'string') continue;
    const text = item.str.trim();
    if (!text) continue;
    const x = item.transform?.[4] ?? 0;
    const y = item.transform?.[5] ?? 0;

    let row = rows.find((r) => Math.abs(r.y - y) <= Y_TOLERANCE);
    if (!row) {
      row = { y, items: [] };
      rows.push(row);
    }
    row.items.push({ x, str: text });
  }

  rows.sort((a, b) => b.y - a.y);

  return rows.map((row) => {
    row.items.sort((a, b) => a.x - b.x);
    return row.items.map((i) => i.str).join('  ');
  });
}

const COURSE_GRADE_PATTERN =
  'A1|A2|A3|B1|B2|B3|C1|C2|C3|F1|F2|F3|F4|F6|AA|BA|BB|CB|CC|DC|DD|FD|FF|A\\+|A-|B\\+|B-|C\\+|C-|D\\+|D-|A|B|C|D|F|G|K|M';

// --- BİLSİS sabitleri ---

const TERM_HEADER_RE =
  /^(\d{4}-\d{4})\s+(?:(Güz|Bahar|Yaz(?:\s+Okulu)?)(?:\s+(Muafiyet))?|(Muafiyet))$/i;

const COURSE_LINE_RE = new RegExp(
  `^([A-ZÇĞİÖŞÜ]{2,6}\\d{3,4}[A-ZÇĞİÖŞÜ]?)\\s+(.+?)\\s+(\\d+(?:[.,]\\d+)?)\\s+(\\d+(?:[.,]\\d+)?)\\s+(--|\\d+(?:[.,]\\d+)?)\\s+(${COURSE_GRADE_PATTERN}|--)$`
);

const ANO_LINE_RE =
  /^ANO\s+(\d+(?:[.,]\d+)?)(?:\s+.*?(\d+(?:[.,]\d+)?)\s+(\d+(?:[.,]\d+)?))?$/i;

const AGNO_LINE_RE =
  /^AGNO\s+(\d+(?:[.,]\d+)?)(?:\s+.*?(\d+(?:[.,]\d+)?)\s+(\d+(?:[.,]\d+)?))?$/i;

const FOOTER_STOP_RE = /^(?:e-imzalıdır|A1\s*\(95-100\)|Eşd\s*:)/i;

const STATUS_SUFFIX_RE = /\s+(Tkr|Eşd|Yrn|Kld)$/i;
const EQUIV_CODE_SUFFIX_RE = /\s+([A-ZÇĞİÖŞÜ]{2,6}\d{3,4}[A-ZÇĞİÖŞÜ]?)$/;

// --- e-Devlet sabitleri ---

const EDEVLET_TERM_HEADER_RE =
  /^(\d{4}-\d{4})\s+(?:(Güz|Bahar|Yaz(?:\s+Okulu)?)(?:\s+(Dönemi|Diğer|Muafiyet))?|(Diğer|Muafiyet))(?:\s+Dersin\s+Statüsü.*|\s*$)/i;

const EDEVLET_GRADED_COURSE_RE = new RegExp(
  `^(\\*?[A-ZÇĞİÖŞÜ]{2,6}\\d{3,4}[A-ZÇĞİÖŞÜ]?)\\s+(.+?)\\s+([A-ZÇĞİÖŞÜ]{1,4}|--?)\\s+([A-Za-zÇĞİÖŞÜçğıöşü./]+|--?)\\s+(\\d+(?:[.,]\\d+)?|-)\\s+(\\d+(?:[.,]\\d+)?|-)\\s+(\\d+(?:[.,]\\d+)?)\\s+(\\d+(?:[.,]\\d+)?)\\s+(${COURSE_GRADE_PATTERN}|--)\\s+(--|-|\\d+(?:[.,]\\d+)?)(?:\\s+([A-ZÇĞİÖŞÜa-zçğıöşü0-9./-]+))?$`
);

const EDEVLET_ONGOING_COURSE_RE =
  /^(\*?[A-ZÇĞİÖŞÜ]{2,6}\d{3,4}[A-ZÇĞİÖŞÜ]?)\s+(.+?)\s+([A-ZÇĞİÖŞÜ]{1,4}|--?)\s+([A-Za-zÇĞİÖŞÜçğıöşü./]+|--?)\s+(\d+(?:[.,]\d+)?|-)\s+(\d+(?:[.,]\d+)?|-)\s+(\d+(?:[.,]\d+)?)\s+(\d+(?:[.,]\d+)?)\s+(?:(?:--|-)\s+)?(--|-)\s+(--|-)$/;

const EDEVLET_SUMMARY_LINE_RE = /\b(?:DNO|GNO)\s*:\s*\d/i;

const EDEVLET_FOOTER_STOP_RE =
  /^(?:Bu\s+belgenin\s+doğruluğunu|Açıklamalar\s*\(Explanations\)|Not\s+Baremi|\*{3}\s*BU\s+BELGE|\*{3}\s*SON\s+SATIR)/i;

const EDEVLET_PAGE_HEADER_RE =
  /^(?:HACETTEPE\s+ÜNİVERSİTESİ$|NOT\s+DÖKÜM\s+BELGES[İI])/i;

const EDEVLET_SUBHEADER_RE = /^(?:T\s+U\s+UK|Dersin\s+Statüsü)/i;

function createEmptyTerm(id, title, academicYear, season, isExemption) {
  return {
    id,
    title,
    academicYear,
    season,
    isExemption,
    courses: [],
    pdfAno: null,
    pdfTermCredit: null,
    pdfTermAkts: null,
    pdfTermPoints: null,
    pdfAgno: null,
    pdfTotalAkts: null,
    pdfTotalPoints: null,
    // Hesaplanan alanlar aşağıda doldurulacak
    calcAno: 0,
    calcAnoRounded: 0,
    calcTermCredit: 0,
    calcTermAkts: 0,
    calcTermPoints: 0,
    calcAgno: 0,
    calcAgnoRounded: 0,
    calcTotalAkts: 0,
    calcTotalPoints: 0,
    diffAno: null,
    diffAgno: null,
  };
}

/**
 * BİLSİS satırlarından öğrenci üst bilgilerini çıkarır (T.C. Kimlik No gizlilik gereği okunmaz).
 * @param {string[]} lines
 */
function parseStudentInfoBilsis(lines) {
  const info = {
    studentNo: null,
    firstName: null,
    lastName: null,
    faculty: null,
    department: null,
    programLevel: null,
    registrationDate: null,
    pdfHeaderAgno: null,
    pdfCompletedCredits: null,
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!info.studentNo) {
      const m = line.match(/Öğrenci No\s*:\s*(\d+)/i);
      if (m) info.studentNo = m[1].trim();
    }
    if (!info.programLevel) {
      const m = line.match(/Program Düzeyi\s*:\s*(.+)$/i);
      if (m) info.programLevel = m[1].trim();
    }
    if (!info.faculty) {
      const m = line.match(/Fakülte\/Enstitü\/MYO\s*:\s*(.+)$/i);
      if (m) info.faculty = m[1].trim();
    }
    if (!info.firstName) {
      const m = line.match(/Adı\s*:\s*(.+?)(?:\s{2,}|Ayrılış Tarihi|$)/i);
      if (m && m[1].trim()) info.firstName = m[1].trim();
    }
    if (!info.lastName) {
      const m = line.match(/Soyadı\s*:\s*(.+?)(?:\s{2,}|Bölüm\s*\/\s*Program|$)/i);
      if (m && m[1].trim()) info.lastName = m[1].trim();
    }
    if (!info.department) {
      const m = line.match(/Bölüm\s*\/\s*Program\s*:\s*(.+)$/i);
      if (m) info.department = m[1].trim();
    }
    if (!info.registrationDate) {
      const m = line.match(/Kayıt Tarihi\s*:\s*(\d{2}\.\d{2}\.\d{4})/i);
      if (m) info.registrationDate = m[1].trim();
    }
  }

  return info;
}

/**
 * e-Devlet künye satırlarından öğrenci ve özet doğrulama bilgilerini çıkarır
 * (T.C. Kimlik No gizlilik gereği okunmaz).
 * @param {string[]} lines
 */
function parseStudentInfoEdevlet(lines) {
  const info = {
    studentNo: null,
    firstName: null,
    lastName: null,
    faculty: null,
    department: null,
    programLevel: null,
    registrationDate: null,
    pdfHeaderAgno: null,
    pdfCompletedCredits: null,
  };

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i].trim();
    if (!line) continue;

    if (!info.studentNo) {
      const m = line.match(/Öğrenci\s+No(?:\s*\(Student\s+ID\))?\s*:\s*(\d+)/i);
      if (m) info.studentNo = m[1].trim();
    }
    if (!info.firstName) {
      const m = line.match(/^Adı(?:\s*\(Given\s+Name\))?\s*:\s*(.+)$/i);
      if (m && m[1].trim()) info.firstName = m[1].trim();
    }
    if (!info.lastName) {
      const m = line.match(/^Soyadı(?:\s*\(Surname\))?\s*:\s*(.+)$/i);
      if (m && m[1].trim()) info.lastName = m[1].trim();
    }
    if (!info.faculty && /^Eğitim\s+Birimi(?:\s|$)/i.test(line)) {
      const m = line.match(/^Eğitim\s+Birimi\s+(.+?)(?:\s+Kayıt\s+Tarihi(?:\s.*|$)|\s*$)/i);
      if (m && m[1].trim()) info.faculty = m[1].trim().replace(/\s+/g, ' ');
    }
    if (!info.department && /^Programı\/ABD\/ASD(?:\s|$)/i.test(line)) {
      const m = line.match(/^Programı\/ABD\/ASD\s+(.+?)(?:\s+Giriş\s+Tür[üu](?:\s.*|$)|\s*$)/i);
      if (m && m[1].trim()) info.department = m[1].trim().replace(/\s+/g, ' ');
    }
    if (!info.programLevel && /^Akademik\s+Derece\s+Tür[üu](?:\s|$)/i.test(line)) {
      const m = line.match(/^Akademik\s+Derece\s+Tür[üu]\s+(.+?)(?:\s+Sınıfı(?:\s.*|$)|\s*$)/i);
      if (m && m[1].trim()) info.programLevel = m[1].trim().replace(/\s+/g, ' ');
    }
    if (!info.registrationDate && /Kayıt\s+Tarihi/i.test(line)) {
      for (let k = i; k <= Math.min(i + 2, lines.length - 1); k += 1) {
        const m = lines[k].match(/(\d{2}[./]\d{2}[./]\d{4})/);
        if (m) {
          info.registrationDate = m[1].trim();
          break;
        }
      }
    }
    if (info.pdfHeaderAgno === null && /Genel\s+Not\s+Ortalaması/i.test(line)) {
      const sameLine = line.match(/Genel\s+Not\s+Ortalaması[^:\n]*:\s*(\d+(?:[.,]\d+)?)/i);
      if (sameLine) {
        info.pdfHeaderAgno = parseDecimal(sameLine[1]);
      } else {
        for (let k = i + 1; k <= Math.min(i + 2, lines.length - 1); k += 1) {
          const nextLine = lines[k].trim();
          const m = nextLine.match(/:\s*(\d+(?:[.,]\d+)?)\s*$/);
          if (m) {
            info.pdfHeaderAgno = parseDecimal(m[1]);
            break;
          }
        }
      }
    }
    if (info.pdfCompletedCredits === null && /Başarılan\s+Kredi/i.test(line)) {
      const sameLine = line.match(/Başarılan\s+Kredi[^:\n]*:\s*(\d+(?:[.,]\d+)?)/i);
      if (sameLine) {
        info.pdfCompletedCredits = parseDecimal(sameLine[1]);
      } else {
        for (let k = i + 1; k <= Math.min(i + 2, lines.length - 1); k += 1) {
          const nextLine = lines[k].trim();
          const m = nextLine.match(/:\s*(\d+(?:[.,]\d+)?)\s*$/);
          if (m) {
            info.pdfCompletedCredits = parseDecimal(m[1]);
            break;
          }
        }
      }
    }
  }

  return info;
}

/**
 * BİLSİS ders satırının ad/eşdeğer/durum orta kısmını ayrıştırır.
 * @param {string} middle
 */
function parseCourseMiddle(middle) {
  let rest = middle.trim().replace(/\s+/g, ' ');
  let status = null;
  let equivalent = null;

  const statusMatch = rest.match(STATUS_SUFFIX_RE);
  if (statusMatch) {
    status = statusMatch[1];
    rest = rest.slice(0, statusMatch.index).trim();
  }

  const equivMatch = rest.match(EQUIV_CODE_SUFFIX_RE);
  if (equivMatch) {
    equivalent = equivMatch[1];
    rest = rest.slice(0, equivMatch.index).trim();
  }

  return { name: rest, equivalent, status };
}

/**
 * BİLSİS formatındaki satırları dönemlere ve derslere ayırır.
 * @param {string[]} rawLines
 */
function parseBilsisTerms(rawLines) {
  const terms = [];
  let currentTerm = null;
  let inFooter = false;

  for (const rawLine of rawLines) {
    const line = rawLine.trim();
    if (!line) continue;

    if (FOOTER_STOP_RE.test(line)) {
      inFooter = true;
      continue;
    }

    // Yeni sayfa üst bilgisi gelirse footer bayrağını sıfırla
    if (/^T\.C\.$/i.test(line) || /^Hacettepe Üniversitesi$/i.test(line)) {
      inFooter = false;
      continue;
    }

    if (inFooter) continue;

    // Bölüm başlığı
    const termMatch = line.match(TERM_HEADER_RE);
    if (termMatch) {
      const academicYear = termMatch[1];
      const season = termMatch[2] || null;
      const isExemption = Boolean(termMatch[3] || termMatch[4]);
      const title = line.replace(/\s+/g, ' ');
      currentTerm = createEmptyTerm(
        `term-${terms.length}`,
        title,
        academicYear,
        season,
        isExemption
      );
      terms.push(currentTerm);
      continue;
    }

    if (!currentTerm) continue;

    // ANO özet satırı
    const anoMatch = line.match(ANO_LINE_RE);
    if (anoMatch) {
      currentTerm.pdfAno = parseDecimal(anoMatch[1]);
      if (anoMatch[2] !== undefined) {
        currentTerm.pdfTermAkts = parseDecimal(anoMatch[2]);
      }
      if (anoMatch[3] !== undefined) {
        currentTerm.pdfTermPoints = parseDecimal(anoMatch[3]);
      }
      continue;
    }

    // AGNO özet satırı
    const agnoMatch = line.match(AGNO_LINE_RE);
    if (agnoMatch) {
      currentTerm.pdfAgno = parseDecimal(agnoMatch[1]);
      if (agnoMatch[2] !== undefined) {
        currentTerm.pdfTotalAkts = parseDecimal(agnoMatch[2]);
      }
      if (agnoMatch[3] !== undefined) {
        currentTerm.pdfTotalPoints = parseDecimal(agnoMatch[3]);
      }
      continue;
    }

    // Ders satırı
    const courseMatch = line.match(COURSE_LINE_RE);
    if (courseMatch) {
      const code = courseMatch[1].trim();
      const { name, equivalent, status } = parseCourseMiddle(courseMatch[2]);
      const credit = parseDecimal(courseMatch[3]) ?? 0;
      const akts = parseDecimal(courseMatch[4]) ?? 0;
      const pdfPoints = parseDecimal(courseMatch[5]);
      const letterGrade = courseMatch[6].trim();
      const isOngoing = letterGrade === '--';
      const isRemoved = status !== null && status.toLowerCase() === 'kld';

      currentTerm.courses.push({
        id: `${currentTerm.id}-${code}-${currentTerm.courses.length}`,
        termId: currentTerm.id,
        termTitle: currentTerm.title,
        code,
        name,
        equivalent,
        status,
        credit,
        akts,
        pdfPoints,
        letterGrade,
        gradePoint: null,
        calcPoints: null,
        isOngoing,
        isRemoved,
        includedInGpa: false,
      });
    }
  }

  return terms;
}

/**
 * e-Devlet Not Döküm Belgesi satırlarını dönemlere ve derslere ayırır.
 * İngilizce ad ve "(BASIC ENGLISH I)" gibi parantezli devam satırlarını ders saymaz.
 * @param {string[]} rawLines
 */
function parseEdevletTerms(rawLines) {
  const terms = [];
  let currentTerm = null;
  let lastCourse = null;
  let lastCourseCanContinue = false;
  let inFooter = false;

  for (const rawLine of rawLines) {
    const line = rawLine.trim();
    if (!line) continue;

    if (EDEVLET_FOOTER_STOP_RE.test(line)) {
      inFooter = true;
      lastCourse = null;
      lastCourseCanContinue = false;
      continue;
    }

    // Yeni sayfa başlığı gelirse footer bayrağını sıfırla
    if (EDEVLET_PAGE_HEADER_RE.test(line)) {
      inFooter = false;
      lastCourse = null;
      lastCourseCanContinue = false;
      continue;
    }

    if (inFooter) continue;

    // Parantezli İngilizce satırları (ders adı çevirisi, dönem çevirisi, (GPA) vb.) yok say
    if (line.startsWith('(')) {
      lastCourseCanContinue = false;
      continue;
    }

    // Bölüm başlığı
    const termMatch = line.match(EDEVLET_TERM_HEADER_RE);
    if (termMatch) {
      const academicYear = termMatch[1];
      const season = termMatch[2] || null;
      const kind = termMatch[3] || termMatch[4] || null;
      const isExemption = Boolean(kind && /^(?:diğer|muafiyet)$/i.test(kind));
      const title = [academicYear, season, kind].filter(Boolean).join(' ');
      currentTerm = createEmptyTerm(
        `term-${terms.length}`,
        title,
        academicYear,
        season,
        isExemption
      );
      terms.push(currentTerm);
      lastCourse = null;
      lastCourseCanContinue = false;
      continue;
    }

    if (!currentTerm) continue;

    // Tablo alt başlıkları (T U UK vb.)
    if (EDEVLET_SUBHEADER_RE.test(line)) {
      lastCourseCanContinue = false;
      continue;
    }

    // Bölüm özeti: DNO:x  GNO:y  TUK:z  TAKTS:w  (veya devam eden dönemde yalnızca GNO:y)
    if (EDEVLET_SUMMARY_LINE_RE.test(line)) {
      lastCourse = null;
      lastCourseCanContinue = false;

      const dnoMatch = line.match(/\bDNO\s*:\s*(\d+(?:[.,]\d+)?)/i);
      const gnoMatch = line.match(/\bGNO\s*:\s*(\d+(?:[.,]\d+)?)/i);
      const tukMatch = line.match(/\bTUK\s*:\s*(\d+(?:[.,]\d+)?)/i);
      const taktsMatch = line.match(/\bTAKTS\s*:\s*(\d+(?:[.,]\d+)?)/i);

      if (dnoMatch) currentTerm.pdfAno = parseDecimal(dnoMatch[1]);
      if (gnoMatch) currentTerm.pdfAgno = parseDecimal(gnoMatch[1]);
      if (tukMatch) currentTerm.pdfTermCredit = parseDecimal(tukMatch[1]);
      if (taktsMatch) currentTerm.pdfTermAkts = parseDecimal(taktsMatch[1]);
      continue;
    }

    // Ders satırı (notlu veya devam eden)
    const gradedMatch = line.match(EDEVLET_GRADED_COURSE_RE);
    const ongoingMatch = gradedMatch ? null : line.match(EDEVLET_ONGOING_COURSE_RE);
    const courseMatch = gradedMatch || ongoingMatch;

    if (courseMatch) {
      const code = courseMatch[1].trim();
      const isStarred = code.startsWith('*');
      const name = courseMatch[2].trim().replace(/\s+/g, ' ');
      const courseStatus = courseMatch[3].trim();
      const language = courseMatch[4].trim();
      const theoryHours = parseDecimal(courseMatch[5]);
      const practiceHours = parseDecimal(courseMatch[6]);
      const credit = parseDecimal(courseMatch[7]) ?? 0; // UK = ulusal kredi
      const akts = parseDecimal(courseMatch[8]) ?? 0;

      const letterGrade = gradedMatch ? courseMatch[9].trim() : '--';
      const isOngoing = letterGrade === '--';
      const pdfPoints = gradedMatch && !isOngoing ? parseDecimal(courseMatch[10]) : null;
      const comment = gradedMatch
        ? courseMatch[11]
          ? courseMatch[11].trim()
          : null
        : courseMatch[10]
          ? courseMatch[10].trim()
          : '--';

      const isRemoved = isStarred;

      const course = {
        id: `${currentTerm.id}-${code}-${currentTerm.courses.length}`,
        termId: currentTerm.id,
        termTitle: currentTerm.title,
        code,
        name,
        equivalent: null,
        status: isStarred ? '*' : null,
        courseStatus,
        language,
        theoryHours,
        practiceHours,
        comment,
        credit,
        akts,
        pdfPoints,
        letterGrade,
        gradePoint: null,
        calcPoints: null,
        isOngoing,
        isRemoved,
        includedInGpa: false,
      };

      currentTerm.courses.push(course);
      lastCourse = course;
      lastCourseCanContinue = true;
      continue;
    }

    // İki satıra taşan Türkçe ders adının devam satırı (parantezli İngilizce satırdan önce)
    if (
      lastCourse &&
      lastCourseCanContinue &&
      !line.includes(':') &&
      !/^\d+\s*\/\s*\d+$/.test(line) &&
      !/^[A-Z0-9]{12,}$/.test(line)
    ) {
      lastCourse.name = `${lastCourse.name} ${line.replace(/\s+/g, ' ')}`;
    }
  }

  return terms;
}

/**
 * Transkript düz metnini (BİLSİS veya e-Devlet) ve not sistemini otomatik tanıyıp
 * ayrıştırır, dönem/genel ortalamaları AKTS ağırlıklı hesaplar.
 * @param {string} text
 * @param {{ gradeSystem?: 'hacettepe' | 'harf' | 'plusminus' }} [options]
 */
export function parseTranscriptText(text, options = {}) {
  const normalizedText = String(text || '')
    .replace(/\r\n/g, '\n')
    .replace(/\f/g, '\n');
  const rawLines = normalizedText.split('\n');

  const format = detectTranscriptFormat(normalizedText);
  const formatLabel = FORMAT_LABELS[format] || 'BİLSİS';

  const student =
    format === 'edevlet'
      ? parseStudentInfoEdevlet(rawLines)
      : parseStudentInfoBilsis(rawLines);

  const terms =
    format === 'edevlet'
      ? parseEdevletTerms(rawLines)
      : parseBilsisTerms(rawLines);

  const detectedGradeSystem = detectGradeSystem(
    terms.flatMap((t) => t.courses.map((c) => c.letterGrade))
  );
  const gradeSystemConfig = getGradeSystem(options.gradeSystem || detectedGradeSystem);
  const gradeSystem = gradeSystemConfig.id;
  const gradeSystemLabel = gradeSystemConfig.label;

  // Tüm dönemler için dönem ve kümülatif ortalamaları hesapla (AKTS ağırlıklı)
  const latestGradedByCode = new Map();
  const latestCompletedByCode = new Map();
  let allCoursesCount = 0;
  let gradedCoursesCount = 0;
  const ongoingCourses = [];

  for (const term of terms) {
    let termCredit = 0;
    let termAkts = 0;
    let termPoints = 0;

    for (const course of term.courses) {
      allCoursesCount += 1;
      const gradePoint = getGradePoint(course.letterGrade, gradeSystem);
      const includedInGpa =
        !course.isOngoing && !course.isRemoved && gradePoint !== null && course.akts > 0;
      course.gradePoint = gradePoint;
      course.includedInGpa = includedInGpa;
      course.calcPoints = includedInGpa ? round2(gradePoint * course.akts) : null;

      if (course.isOngoing) {
        ongoingCourses.push(course);
      } else {
        if (course.includedInGpa) {
          gradedCoursesCount += 1;
          termCredit += course.credit;
          termAkts += course.akts;
          termPoints += course.gradePoint * course.akts;
          latestGradedByCode.set(course.code, course);
        }

        if (!course.isRemoved) {
          const isPassed =
            course.letterGrade === 'G' ||
            course.letterGrade === 'M' ||
            (course.gradePoint !== null &&
              course.gradePoint >= gradeSystemConfig.minPassingPoint);
          if (isPassed) {
            latestCompletedByCode.set(course.code, course);
          } else {
            latestCompletedByCode.delete(course.code);
          }
        }
      }
    }

    term.calcTermCredit = round2(termCredit);
    term.calcTermAkts = round2(termAkts);
    term.calcTermPoints = round2(termPoints);
    term.calcAno = termAkts > 0 ? termPoints / termAkts : 0;
    term.calcAnoRounded = round2(term.calcAno);

    let cumAkts = 0;
    let cumPoints = 0;
    for (const c of latestGradedByCode.values()) {
      cumAkts += c.akts;
      cumPoints += c.gradePoint * c.akts;
    }

    term.calcTotalAkts = round2(cumAkts);
    term.calcTotalPoints = round2(cumPoints);
    term.calcAgno = cumAkts > 0 ? cumPoints / cumAkts : 0;
    term.calcAgnoRounded = round2(term.calcAgno);

    term.diffAno =
      term.pdfAno !== null ? round2(term.calcAnoRounded - term.pdfAno) : null;
    term.diffAgno =
      term.pdfAgno !== null ? round2(term.calcAgnoRounded - term.pdfAgno) : null;
  }

  let completedAkts = 0;
  for (const c of latestCompletedByCode.values()) {
    completedAkts += c.akts;
  }
  completedAkts = round2(completedAkts);

  const lastTerm = terms.length > 0 ? terms[terms.length - 1] : null;
  const currentAgno = lastTerm ? lastTerm.calcAgno : 0;
  const currentAgnoRounded = lastTerm ? lastTerm.calcAgnoRounded : 0;
  const pdfFinalAgno = lastTerm?.pdfAgno ?? student.pdfHeaderAgno ?? null;
  const totalGradedAkts = lastTerm ? lastTerm.calcTotalAkts : 0;
  const totalGradedPoints = lastTerm ? lastTerm.calcTotalPoints : 0;

  const pdfHeaderAgno = student.pdfHeaderAgno ?? null;
  const headerAgnoDiff =
    pdfHeaderAgno !== null ? round2(currentAgnoRounded - pdfHeaderAgno) : null;
  const pdfCompletedCredits = student.pdfCompletedCredits ?? null;
  const completedCreditsDiff =
    pdfCompletedCredits !== null ? round2(completedAkts - pdfCompletedCredits) : null;

  const allTermsVerified =
    terms.length > 0 &&
    terms.every(
      (t) =>
        (t.diffAno === null || Math.abs(t.diffAno) < 0.005) &&
        (t.diffAgno === null || Math.abs(t.diffAgno) < 0.005)
    );
  const headerAgnoOk = headerAgnoDiff === null || Math.abs(headerAgnoDiff) < 0.005;
  const completedCreditsOk =
    completedCreditsDiff === null || Math.abs(completedCreditsDiff) < 0.005;

  const allVerified = allTermsVerified && headerAgnoOk && completedCreditsOk;

  return {
    format,
    formatLabel,
    gradeSystem,
    gradeSystemLabel,
    detectedGradeSystem,
    student,
    terms,
    ongoingCourses,
    latestGradedByCode,
    summary: {
      termCount: terms.length,
      totalCourses: allCoursesCount,
      gradedCourses: gradedCoursesCount,
      ongoingCount: ongoingCourses.length,
      totalGradedAkts,
      totalGradedPoints,
      completedAkts,
      currentAgno,
      currentAgnoRounded,
      pdfFinalAgno,
      finalAgnoDiff:
        pdfFinalAgno !== null ? round2(currentAgnoRounded - pdfFinalAgno) : null,
      pdfHeaderAgno,
      headerAgnoDiff,
      pdfCompletedCredits,
      completedCreditsDiff,
      allVerified,
    },
  };
}

/**
 * Devam eden ve senaryo dersleri için tahmini dönem ANO ve yeni AGNO hesaplar.
 *
 * @param {ReturnType<typeof parseTranscriptText>|null} parsed
 * @param {Array<{id: string, code?: string, name: string, akts: number, expectedGrade: string, excluded?: boolean, isCustom?: boolean}>} scenarioCourses
 */
export function calculateEstimation(
  parsed,
  scenarioCourses,
  systemId = parsed?.gradeSystem || DEFAULT_GRADE_SYSTEM
) {
  const baseMap = new Map();
  if (parsed?.latestGradedByCode) {
    for (const [code, course] of parsed.latestGradedByCode.entries()) {
      baseMap.set(code, { akts: course.akts, gradePoint: course.gradePoint });
    }
  }

  let baseAkts = 0;
  let basePoints = 0;
  for (const item of baseMap.values()) {
    baseAkts += item.akts;
    basePoints += item.gradePoint * item.akts;
  }
  const baseAgno = baseAkts > 0 ? basePoints / baseAkts : 0;

  // Senaryo derslerini uygula
  const combinedMap = new Map(baseMap);
  let termAkts = 0;
  let termPoints = 0;
  let activeCount = 0;
  let nonGpaCount = 0;

  for (const sc of scenarioCourses || []) {
    if (sc.excluded) continue;
    const akts = Number(sc.akts);
    if (!Number.isFinite(akts) || akts <= 0) continue;
    const gp = getGradePoint(sc.expectedGrade, systemId);
    if (gp === null) {
      nonGpaCount += 1;
      continue;
    }
    activeCount += 1;
    termAkts += akts;
    termPoints += gp * akts;

    const key = sc.code && !sc.isCustom ? sc.code : `__custom_${sc.id}`;
    combinedMap.set(key, { akts, gradePoint: gp });
  }

  let newTotalAkts = 0;
  let newTotalPoints = 0;
  for (const item of combinedMap.values()) {
    newTotalAkts += item.akts;
    newTotalPoints += item.gradePoint * item.akts;
  }

  const estimatedTermAno = termAkts > 0 ? termPoints / termAkts : 0;
  const estimatedNewAgno = newTotalAkts > 0 ? newTotalPoints / newTotalAkts : 0;
  const deltaAgno =
    baseAkts > 0 ? round2(estimatedNewAgno) - round2(baseAgno) : 0;
  const deltaAgnoRaw = baseAkts > 0 ? estimatedNewAgno - baseAgno : 0;

  return {
    baseAkts: round2(baseAkts),
    basePoints: round2(basePoints),
    baseAgno,
    baseAgnoRounded: round2(baseAgno),
    activeCount,
    nonGpaCount,
    termAkts: round2(termAkts),
    termPoints: round2(termPoints),
    estimatedTermAno,
    estimatedTermAnoRounded: round2(estimatedTermAno),
    newTotalAkts: round2(newTotalAkts),
    newTotalPoints: round2(newTotalPoints),
    estimatedNewAgno,
    estimatedNewAgnoRounded: round2(estimatedNewAgno),
    deltaAgno: round2(deltaAgno),
    deltaAgnoRaw,
  };
}

/**
 * İstenen hedef AGNO'ya ulaşmak için kalan derslerde gereken ortalama katsayıyı
 * ve hangi harf notunun tek başına yeteceğini hesaplar.
 *
 * @param {ReturnType<typeof parseTranscriptText>|null} parsed
 * @param {Array<{id: string, code?: string, name: string, akts: number, expectedGrade: string, excluded?: boolean, isCustom?: boolean}>} scenarioCourses
 * @param {number} targetAgno
 */
export function calculateTargetAgno(
  parsed,
  scenarioCourses,
  targetAgno,
  systemId = parsed?.gradeSystem || DEFAULT_GRADE_SYSTEM
) {
  const sys = getGradeSystem(systemId);
  const gradesAsc = sys.passingGradesAsc;
  const target = Number(targetAgno);
  if (!Number.isFinite(target) || target < 0 || target > 4) {
    return { status: 'invalid', message: 'Hedef CGPA 0,00 ile 4,00 arasında olmalıdır.' };
  }

  // Aktif (dışlanmamış ve G/M olmayan veya not alabilecek) kalan dersler
  const activeRemaining = (scenarioCourses || []).filter((sc) => {
    if (sc.excluded) return false;
    const akts = Number(sc.akts);
    if (!Number.isFinite(akts) || akts <= 0) return false;
    // Ortalamaya girmeyen not (G, M veya hacettepe dışı K) seçildiyse hariç tut
    const gp = getGradePoint(sc.expectedGrade, sys.id);
    return gp !== null;
  });

  if (activeRemaining.length === 0) {
    return {
      status: 'no_courses',
      remainingAkts: 0,
      message: 'Hesaplama için en az bir aktif (AKTS’li) kalan veya senaryo dersi gerekir.',
    };
  }

  // Tekrar dersleri varsa önceki kaydı tabandan düş
  const remainingCodes = new Set(
    activeRemaining.filter((c) => c.code && !c.isCustom).map((c) => c.code)
  );

  let fixedAkts = 0;
  let fixedPoints = 0;
  if (parsed?.latestGradedByCode) {
    for (const [code, course] of parsed.latestGradedByCode.entries()) {
      if (remainingCodes.has(code)) continue;
      fixedAkts += course.akts;
      fixedPoints += course.gradePoint * course.akts;
    }
  }

  const remainingAkts = activeRemaining.reduce((sum, c) => sum + Number(c.akts), 0);
  const totalAkts = fixedAkts + remainingAkts;
  const requiredRemainingPoints = target * totalAkts - fixedPoints;
  const requiredAverage = requiredRemainingPoints / remainingAkts;

  const maxPossibleAgno = (fixedPoints + 4.0 * remainingAkts) / totalAkts;
  const minPossibleAgno = fixedPoints / totalAkts;

  if (requiredAverage > 4.00001) {
    return {
      status: 'unreachable',
      targetAgno: target,
      remainingAkts: round2(remainingAkts),
      totalAkts: round2(totalAkts),
      requiredAverage,
      requiredAverageRounded: round2(requiredAverage),
      maxPossibleAgno,
      maxPossibleAgnoRounded: round2(maxPossibleAgno),
      sufficientGrade: null,
      message: `Bu hedef (${formatTrNumber(target)}) mevcut kalan derslerle (4,00 ortalamayla bile) ulaşılamıyor. Tüm dersler ${sys.topGrade} olursa ulaşılabilecek en yüksek CGPA: ${formatTrNumber(round2(maxPossibleAgno))}.`,
    };
  }

  if (requiredAverage <= 0) {
    return {
      status: 'already_reached',
      targetAgno: target,
      remainingAkts: round2(remainingAkts),
      totalAkts: round2(totalAkts),
      requiredAverage: Math.max(0, requiredAverage),
      requiredAverageRounded: 0,
      minPossibleAgno,
      minPossibleAgnoRounded: round2(minPossibleAgno),
      sufficientGrade: sys.lowestGrade,
      message: `Hedef CGPA’ya (${formatTrNumber(target)}) kalan derslerden 0,00 bile alsanız ulaşılıyor.`,
    };
  }

  const sufficientGrade =
    gradesAsc.find((g) => g.points + 1e-9 >= requiredAverage) ||
    gradesAsc[gradesAsc.length - 1];

  // Alt sınır harfi (karışım önerisi için)
  const lowerIdx = gradesAsc.indexOf(sufficientGrade) - 1;
  const lowerGrade = lowerIdx >= 0 ? gradesAsc[lowerIdx] : null;
  const isExactGrade = Math.abs(sufficientGrade.points - requiredAverage) < 0.005;

  return {
    status: 'reachable',
    targetAgno: target,
    remainingAkts: round2(remainingAkts),
    totalAkts: round2(totalAkts),
    requiredAverage,
    requiredAverageRounded: round2(requiredAverage),
    maxPossibleAgno,
    maxPossibleAgnoRounded: round2(maxPossibleAgno),
    sufficientGrade,
    lowerGrade,
    isExactGrade,
    message: isExactGrade
      ? `Kalan ${round2(remainingAkts)} AKTS’de ortalama ${formatTrNumber(requiredAverage)} gerekir — tüm derslerden ${sufficientGrade.grade} (${formatTrNumber(sufficientGrade.points)}) almak tam yeterlidir.`
      : `Kalan ${round2(remainingAkts)} AKTS’de ortalama ${formatTrNumber(requiredAverage)} gerekir — tek harf olarak ${sufficientGrade.grade} (${formatTrNumber(sufficientGrade.points)}) yeterlidir${lowerGrade ? ` (veya ${lowerGrade.grade}–${sufficientGrade.grade} karışımı)` : ''}.`,
  };
}
