import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DEFAULT_EXPECTED_GRADE,
  calculateEstimation,
  calculateTargetAgno,
  detectGradeSystem,
  detectTranscriptFormat,
  formatTrNumber,
  parseTranscriptText,
  round2,
} from '../parser.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const bilsisFixturePath = path.resolve(__dirname, '../fixtures/transcript.txt');
const edevletFixturePath = path.resolve(__dirname, '../fixtures/edevlet.txt');
const edevletHarfFixturePath = path.resolve(__dirname, '../fixtures/edevlet-harf.txt');
const edevletPlusMinusFixturePath = path.resolve(__dirname, '../fixtures/edevlet-plusminus.txt');

let passed = 0;
function test(name, fn) {
  try {
    fn();
    passed += 1;
    console.log(`✓ ${name}`);
  } catch (err) {
    console.error(`✗ ${name}`);
    console.error(err);
    process.exitCode = 1;
  }
}

function printVerificationTable(label, parsed) {
  console.log(`\n--- ${label} (${parsed.formatLabel}) — ${parsed.terms.length} Dönem ANO/AGNO Doğrulama Tablosu ---`);
  const anoHdr = parsed.format === 'edevlet' ? 'PDF DNO' : 'PDF ANO';
  const agnoHdr = parsed.format === 'edevlet' ? 'PDF GNO' : 'PDF AGNO';
  console.log(
    'Dönem'.padEnd(28) +
      'Ders'.padStart(5) +
      'UK'.padStart(5) +
      'AKTS'.padStart(6) +
      anoHdr.padStart(9) +
      'Hes ANO'.padStart(9) +
      'Δ ANO'.padStart(8) +
      agnoHdr.padStart(10) +
      'Hes AGNO'.padStart(10) +
      'Δ AGNO'.padStart(8)
  );
  for (const t of parsed.terms) {
    console.log(
      t.title.padEnd(28) +
        String(t.courses.length).padStart(5) +
        String(t.calcTermCredit).padStart(5) +
        String(t.calcTermAkts).padStart(6) +
        formatTrNumber(t.pdfAno).padStart(9) +
        formatTrNumber(t.calcAnoRounded).padStart(9) +
        formatTrNumber(t.diffAno).padStart(8) +
        formatTrNumber(t.pdfAgno).padStart(10) +
        formatTrNumber(t.calcAgnoRounded).padStart(10) +
        formatTrNumber(t.diffAgno).padStart(8)
    );
  }
  const s = parsed.summary;
  const headerInfo =
    s.pdfHeaderAgno !== null || s.pdfCompletedCredits !== null
      ? ` | Künye GNO: ${formatTrNumber(s.pdfHeaderAgno)} (Δ ${formatTrNumber(s.headerAgnoDiff)}), Başarılan: ${s.pdfCompletedCredits} (Δ ${formatTrNumber(s.completedCreditsDiff)})`
      : '';
  console.log(
    `Özet: ${s.termCount} dönem, ${s.totalCourses} ders (${s.gradedCourses} notlu + ${s.ongoingCount} devam eden), ${s.totalGradedAkts} AKTS, AGNO ${formatTrNumber(s.currentAgnoRounded)} (PDF: ${formatTrNumber(s.pdfFinalAgno)}, Δ ${formatTrNumber(s.finalAgnoDiff)})${headerInfo}`
  );
}

// =============================================================================
// 1. BİLSİS (fixtures/transcript.txt)
// =============================================================================
const bilsisText = fs.readFileSync(bilsisFixturePath, 'utf8');
const parsedBilsis = parseTranscriptText(bilsisText);

test('[BİLSİS] Format otomatik olarak BİLSİS olarak tanınır', () => {
  assert.equal(detectTranscriptFormat(bilsisText), 'bilsis');
  assert.equal(parsedBilsis.format, 'bilsis');
  assert.equal(parsedBilsis.formatLabel, 'BİLSİS (Hacettepe)');
});

test('[BİLSİS] fixtures/transcript.txt 9 dönem ve 35 ders (30 notlu + 5 devam eden) olarak ayrıştırılır', () => {
  assert.equal(parsedBilsis.summary.termCount, 9, 'Dönem sayısı 9 olmalı');
  assert.equal(parsedBilsis.summary.totalCourses, 35, 'Toplam ders sayısı 35 olmalı');
  assert.equal(parsedBilsis.summary.gradedCourses, 30, 'Notlu ders sayısı 30 olmalı');
  assert.equal(parsedBilsis.summary.ongoingCount, 5, 'Devam eden ders sayısı 5 olmalı');
  assert.equal(parsedBilsis.summary.totalGradedAkts, 121, 'Toplam notlu AKTS 121 olmalı');
  assert.equal(parsedBilsis.summary.totalGradedPoints, 420.5, 'Toplam puan 420,50 olmalı');
  assert.equal(parsedBilsis.summary.currentAgnoRounded, 3.48, 'Mevcut AGNO 3,48 olmalı');
  assert.equal(parsedBilsis.summary.finalAgnoDiff, 0, 'Final AGNO farkı 0 olmalı');
  assert.equal(parsedBilsis.summary.allVerified, true, 'Tüm dönemler PDF ile doğrulanmalı');
});

test('[BİLSİS] Her 9 dönemin ders sayısı, AKTS, ANO ve AGNO değerleri PDF ile birebir (Δ 0,00) eşleşir', () => {
  const expectedTerms = [
    { title: '2024-2025 Güz Muafiyet', courses: 1, akts: 3, ano: 3.75, totalAkts: 3, agno: 3.75 },
    { title: '2024-2025 Güz', courses: 7, akts: 27, ano: 3.51, totalAkts: 30, agno: 3.53 },
    { title: '2024-2025 Bahar Muafiyet', courses: 2, akts: 4, ano: 3.88, totalAkts: 34, agno: 3.57 },
    { title: '2024-2025 Bahar', courses: 6, akts: 27, ano: 3.09, totalAkts: 61, agno: 3.36 },
    { title: '2025-2026 Güz Muafiyet', courses: 1, akts: 3, ano: 3.0, totalAkts: 64, agno: 3.34 },
    { title: '2025-2026 Güz', courses: 6, akts: 27, ano: 3.56, totalAkts: 91, agno: 3.41 },
    { title: '2025-2026 Bahar Muafiyet', courses: 1, akts: 3, ano: 3.75, totalAkts: 94, agno: 3.42 },
    { title: '2025-2026 Bahar', courses: 6, akts: 27, ano: 3.67, totalAkts: 121, agno: 3.48 },
    { title: '2026-2027 Güz', courses: 5, akts: 0, ano: 0.0, totalAkts: 121, agno: 3.48 },
  ];

  assert.equal(parsedBilsis.terms.length, expectedTerms.length);

  for (let i = 0; i < expectedTerms.length; i += 1) {
    const exp = expectedTerms[i];
    const term = parsedBilsis.terms[i];

    assert.equal(term.title, exp.title, `Dönem #${i + 1} başlığı`);
    assert.equal(term.courses.length, exp.courses, `${exp.title} ders sayısı`);
    assert.equal(term.calcTermAkts, exp.akts, `${exp.title} dönem AKTS`);
    assert.equal(term.pdfTermAkts, exp.akts, `${exp.title} PDF dönem AKTS`);
    assert.equal(term.pdfAno, exp.ano, `${exp.title} PDF ANO`);
    assert.equal(term.calcAnoRounded, exp.ano, `${exp.title} hesaplanan ANO`);
    assert.equal(term.diffAno, 0, `${exp.title} ANO farkı 0 olmalı`);
    assert.equal(term.calcTotalAkts, exp.totalAkts, `${exp.title} toplam AKTS`);
    assert.equal(term.pdfTotalAkts, exp.totalAkts, `${exp.title} PDF toplam AKTS`);
    assert.equal(term.pdfAgno, exp.agno, `${exp.title} PDF AGNO`);
    assert.equal(term.calcAgnoRounded, exp.agno, `${exp.title} hesaplanan AGNO`);
    assert.equal(term.diffAgno, 0, `${exp.title} AGNO farkı 0 olmalı`);
  }
});

test('[BİLSİS] Devam eden 5 ders (--) doğru tespit edilir', () => {
  const codes = parsedBilsis.ongoingCourses.map((c) => c.code);
  assert.deepEqual(codes, ['ECO335', 'EKO329', 'EKO355', 'EKO427', 'EKO447']);
  const totalOngoingAkts = parsedBilsis.ongoingCourses.reduce((s, c) => s + c.akts, 0);
  assert.equal(totalOngoingAkts, 30);
});

test('[BİLSİS] Varsayılan B2 (3,00) ile dönem sonu tahmini doğru hesaplanır', () => {
  const scenario = parsedBilsis.ongoingCourses.map((c) => ({
    id: c.id,
    code: c.code,
    name: c.name,
    akts: c.akts,
    expectedGrade: DEFAULT_EXPECTED_GRADE,
    excluded: false,
    isCustom: false,
  }));

  const est = calculateEstimation(parsedBilsis, scenario);
  assert.equal(est.termAkts, 30);
  assert.equal(est.estimatedTermAnoRounded, 3.0);
  // (420.5 + 30 * 3.0) / (121 + 30) = 510.5 / 151 = 3.38079... -> 3.38
  assert.equal(est.newTotalAkts, 151);
  assert.equal(est.estimatedNewAgnoRounded, 3.38);
  assert.equal(est.deltaAgno, -0.1);
});

test('[BİLSİS] Hedef AGNO hesaplayıcı (3,50 ve ulaşılamaz 3,90) doğru sonuç üretir', () => {
  const scenario = parsedBilsis.ongoingCourses.map((c) => ({
    id: c.id,
    code: c.code,
    name: c.name,
    akts: c.akts,
    expectedGrade: DEFAULT_EXPECTED_GRADE,
    excluded: false,
    isCustom: false,
  }));

  // 3.50 * 151 = 528.5 -> (528.5 - 420.5) / 30 = 108 / 30 = 3.60 -> yeterli harf A2 (3.75)
  const target350 = calculateTargetAgno(parsedBilsis, scenario, 3.5);
  assert.equal(target350.status, 'reachable');
  assert.equal(target350.requiredAverageRounded, 3.6);
  assert.equal(target350.sufficientGrade.grade, 'A2');

  // En yüksek olası AGNO (tüm 30 AKTS A1 = 4.00): (420.5 + 120) / 151 = 540.5 / 151 = 3.5794 -> 3.58
  const target390 = calculateTargetAgno(parsedBilsis, scenario, 3.9);
  assert.equal(target390.status, 'unreachable');
  assert.equal(target390.maxPossibleAgnoRounded, 3.58);
});

// =============================================================================
// 2. e-Devlet (fixtures/edevlet.txt)
// =============================================================================
const edevletText = fs.readFileSync(edevletFixturePath, 'utf8');
const parsedEdevlet = parseTranscriptText(edevletText);

test('[e-Devlet] Format otomatik olarak e-Devlet olarak tanınır ve künye doğrulama değerleri okunur', () => {
  assert.equal(detectTranscriptFormat(edevletText), 'edevlet');
  assert.equal(parsedEdevlet.format, 'edevlet');
  assert.equal(parsedEdevlet.formatLabel, 'e-Devlet');
  assert.match(parsedEdevlet.student.studentNo, /^\d{6,12}$/);
  assert.ok(parsedEdevlet.student.firstName.length >= 2);
  assert.ok(parsedEdevlet.student.lastName.length >= 2);
  assert.equal(parsedEdevlet.student.faculty, 'İktisadi Ve İdari Bilimler Fakültesi');
  assert.equal(parsedEdevlet.student.department, 'İktisat Pr.');
  assert.equal(parsedEdevlet.student.pdfHeaderAgno, 3.48);
  assert.equal(parsedEdevlet.student.pdfCompletedCredits, 121);
  assert.equal(parsedEdevlet.summary.headerAgnoDiff, 0);
  assert.equal(parsedEdevlet.summary.completedCreditsDiff, 0);
});

test('[e-Devlet] fixtures/edevlet.txt 9 dönem ve 35 ders (30 notlu + 5 devam eden) olarak ayrıştırılır', () => {
  assert.equal(parsedEdevlet.summary.termCount, 9, 'Dönem sayısı 9 olmalı');
  assert.equal(parsedEdevlet.summary.totalCourses, 35, 'Toplam ders sayısı 35 olmalı');
  assert.equal(parsedEdevlet.summary.gradedCourses, 30, 'Notlu ders sayısı 30 olmalı');
  assert.equal(parsedEdevlet.summary.ongoingCount, 5, 'Devam eden ders sayısı 5 olmalı');
  assert.equal(parsedEdevlet.summary.totalGradedAkts, 121, 'Toplam notlu AKTS 121 olmalı');
  assert.equal(parsedEdevlet.summary.totalGradedPoints, 420.5, 'Toplam puan 420,50 olmalı');
  assert.equal(parsedEdevlet.summary.currentAgnoRounded, 3.48, 'Mevcut AGNO 3,48 olmalı');
  assert.equal(parsedEdevlet.summary.finalAgnoDiff, 0, 'Final AGNO farkı 0 olmalı');
  assert.equal(parsedEdevlet.summary.allVerified, true, 'Tüm dönemler ve künye PDF ile doğrulanmalı');
});

test('[e-Devlet] Her 9 dönemin ders sayısı, UK/TUK, AKTS/TAKTS ve DNO/GNO değerleri birebir (Δ 0,00) eşleşir', () => {
  const expectedTerms = [
    { title: '2024-2025 Güz Diğer', courses: 1, uk: 3, akts: 3, dno: 3.75, totalAkts: 3, gno: 3.75 },
    { title: '2024-2025 Güz Dönemi', courses: 7, uk: 20, akts: 27, dno: 3.51, totalAkts: 30, gno: 3.53 },
    { title: '2024-2025 Bahar Diğer', courses: 2, uk: 4, akts: 4, dno: 3.88, totalAkts: 34, gno: 3.57 },
    { title: '2024-2025 Bahar Dönemi', courses: 6, uk: 19, akts: 27, dno: 3.09, totalAkts: 61, gno: 3.36 },
    { title: '2025-2026 Güz Diğer', courses: 1, uk: 3, akts: 3, dno: 3.0, totalAkts: 64, gno: 3.34 },
    { title: '2025-2026 Güz Dönemi', courses: 6, uk: 17, akts: 27, dno: 3.56, totalAkts: 91, gno: 3.41 },
    { title: '2025-2026 Bahar Diğer', courses: 1, uk: 3, akts: 3, dno: 3.75, totalAkts: 94, gno: 3.42 },
    { title: '2025-2026 Bahar Dönemi', courses: 6, uk: 17, akts: 27, dno: 3.67, totalAkts: 121, gno: 3.48 },
    { title: '2026-2027 Güz Dönemi', courses: 5, uk: 0, akts: 0, dno: null, totalAkts: 121, gno: 3.48 },
  ];

  assert.equal(parsedEdevlet.terms.length, expectedTerms.length);

  for (let i = 0; i < expectedTerms.length; i += 1) {
    const exp = expectedTerms[i];
    const term = parsedEdevlet.terms[i];

    assert.equal(term.title, exp.title, `Dönem #${i + 1} başlığı`);
    assert.equal(term.courses.length, exp.courses, `${exp.title} ders sayısı`);
    assert.equal(term.calcTermCredit, exp.uk, `${exp.title} dönem UK (kredi)`);
    assert.equal(term.calcTermAkts, exp.akts, `${exp.title} dönem AKTS`);
    if (exp.dno !== null) {
      assert.equal(term.pdfTermCredit, exp.uk, `${exp.title} PDF TUK`);
      assert.equal(term.pdfTermAkts, exp.akts, `${exp.title} PDF TAKTS`);
      assert.equal(term.pdfAno, exp.dno, `${exp.title} PDF DNO`);
      assert.equal(term.calcAnoRounded, exp.dno, `${exp.title} hesaplanan ANO`);
      assert.equal(term.diffAno, 0, `${exp.title} ANO farkı 0 olmalı`);
    } else {
      assert.equal(term.pdfAno, null, `${exp.title} devam eden dönemde DNO null olmalı`);
      assert.equal(term.diffAno, null, `${exp.title} devam eden dönemde diffAno null olmalı`);
    }
    assert.equal(term.calcTotalAkts, exp.totalAkts, `${exp.title} toplam AKTS`);
    assert.equal(term.pdfAgno, exp.gno, `${exp.title} PDF GNO`);
    assert.equal(term.calcAgnoRounded, exp.gno, `${exp.title} hesaplanan AGNO`);
    assert.equal(term.diffAgno, 0, `${exp.title} AGNO farkı 0 olmalı`);
  }
});

test('[e-Devlet] Çok satırlı Türkçe ders adları birleştirilir, İngilizce parantezli satırlar ders sayılmaz', () => {
  const allCourses = parsedEdevlet.terms.flatMap((t) => t.courses);
  assert.equal(allCourses.length, 35);
  assert.equal(
    allCourses.some((c) => c.name.includes('BASIC ENGLISH') || c.name.startsWith('(')),
    false,
    'İngilizce parantezli satırlar ders adına veya listeye girmemeli'
  );

  const beb650 = allCourses.find((c) => c.code === 'BEB650');
  assert.ok(beb650);
  assert.equal(beb650.name, 'TEMEL BİLGİ VE İLETİŞİM TEKNOLOJİLERİ KULLANIMI');
  assert.equal(beb650.credit, 1);
  assert.equal(beb650.akts, 2);

  const eko363 = allCourses.find((c) => c.code === 'EKO363');
  assert.ok(eko363);
  assert.equal(eko363.name, 'BİLGİSAYAR UYGULAMALARI VE VERİ ANALİZİ I');
});

test('[e-Devlet] Devam eden 5 ders ve B2 tahmini / Hedef AGNO BİLSİS ile birebir aynı sonucu verir', () => {
  const codes = parsedEdevlet.ongoingCourses.map((c) => c.code);
  assert.deepEqual(codes, ['ECO335', 'EKO329', 'EKO355', 'EKO427', 'EKO447']);

  const scenario = parsedEdevlet.ongoingCourses.map((c) => ({
    id: c.id,
    code: c.code,
    name: c.name,
    akts: c.akts,
    expectedGrade: DEFAULT_EXPECTED_GRADE,
    excluded: false,
    isCustom: false,
  }));

  const est = calculateEstimation(parsedEdevlet, scenario);
  assert.equal(est.termAkts, 30);
  assert.equal(est.estimatedTermAnoRounded, 3.0);
  assert.equal(est.newTotalAkts, 151);
  assert.equal(est.estimatedNewAgnoRounded, 3.38);
  assert.equal(est.deltaAgno, -0.1);

  const target350 = calculateTargetAgno(parsedEdevlet, scenario, 3.5);
  assert.equal(target350.status, 'reachable');
  assert.equal(target350.requiredAverageRounded, 3.6);
  assert.equal(target350.sufficientGrade.grade, 'A2');
});

// =============================================================================
// 3. Sentetik ve kenar durum testleri
// =============================================================================
test('[BİLSİS] Özel harf notları (G, M, K, F1, F4) ve senaryo ders ekle/çıkar kuralları çalışır', () => {
  const synthetic = `
    2025-2026 Güz
    Ders Kodu  Ders Adı  Kredi  AKTS  Puan  Harf Notu
    EKO101  DERS BIR  3  4  16  A1
    SEC101  SECMELI GECTI  2  3  0  G
    MUA101  MUAF DERS  2  3  0  M
    KAL101  KALDI DERS  2  2  0  K
    DEV101  DEVAMSIZ DERS  2  2  0  F1
    ANO  2,00  Dönem AKTS'si  8,00  16,00
    AGNO  2,00  Toplam Dönem AKTS'si  8  16,00
  `;
  const p = parseTranscriptText(synthetic);
  assert.equal(p.format, 'bilsis');
  assert.equal(p.summary.totalCourses, 5);
  // G ve M AKTS'ye girmez: yalnızca EKO101 (4 AKTS, 16 puan) + KAL101 (2 AKTS, 0) + DEV101 (2 AKTS, 0) = 8 AKTS, 16 puan -> 2.00
  assert.equal(p.terms[0].calcTermAkts, 8);
  assert.equal(p.terms[0].calcAnoRounded, 2.0);
  assert.equal(p.terms[0].diffAno, 0);
  assert.equal(p.terms[0].diffAgno, 0);

  // Senaryo: 4 AKTS A1 ekle -> (16 + 16) / (8 + 4) = 32 / 12 = 2.67
  const est = calculateEstimation(p, [
    { id: 'c1', name: 'Ek Ders', akts: 4, expectedGrade: 'A1', excluded: false, isCustom: true },
    { id: 'c2', name: 'Çıkarılan Ders', akts: 6, expectedGrade: 'F3', excluded: true, isCustom: true },
  ]);
  assert.equal(est.termAkts, 4);
  assert.equal(est.estimatedNewAgnoRounded, round2(32 / 12));
});

test('[e-Devlet] pdf.js boşluklu kolon/özet formatı, * ortalamaya katılmayan ders ve G/F3 notları çalışır', () => {
  const syntheticEdevlet = `
    HACETTEPE ÜNİVERSİTESİ
    (HACETTEPE UNIVERSITY)
    NOT DÖKÜM BELGESİ  (TRANSCRIPT)
    Öğrenci No  (Student ID)  :  2240000001
    Adı  (Given Name)  :  TEST
    Soyadı  (Surname)  :  ÖĞRENCİ
    Eğitim ve Öğretim Türü  Örgün Öğretim  Genel Not Ortalaması
    :  :  2.50
    (Type of Education)  (Formal Education)  (Cumulative GPA)
    Öğrenim Durumu  Aktif Öğrenci  Başarılan Kredi
    :  :  7
    (Education Status)  (Active Student)  (Credits Completed)
    2025-2026 Güz Dönemi  Dersin Statüsü  Öğretim Dili  AKTS  Not  Puan  Açıklama
    T  U  UK
    (2025-2026 Fall Term)  (Course Status)  (Language)  (ECTS)  (Grade)  (Points)  (Comment)
    EKO101  İKTİSADA GİRİŞ  Z  Tr  3  0  3  5  A1  20  G
    (INTRO TO ECON)
    EKO102  MATEMATİK  Z  Tr  3  0  3  3  F3  0  K
    (MATHEMATICS)
    SEC101  SEÇMELİ GEÇTİ  S  Tr  2  0  2  2  G  -  G
    (ELECTIVE PASS)
    *DIS101  ORTALAMA DIŞI DERS  S  Tr  2  0  2  4  A1  16  G
    (EXCLUDED COURSE)
    DNO:  2.50  GNO:  2.50  TUK:  6  TAKTS:  8
    (GPA)  (CGPA)  (TNK)  (TECTS)
  `;
  const p = parseTranscriptText(syntheticEdevlet);
  assert.equal(p.format, 'edevlet');
  assert.equal(p.summary.totalCourses, 4);
  assert.equal(p.student.pdfHeaderAgno, 2.5);
  assert.equal(p.student.pdfCompletedCredits, 7); // EKO101 (5) + SEC101 (2) = 7
  assert.equal(p.terms[0].calcTermCredit, 6);
  assert.equal(p.terms[0].calcTermAkts, 8);
  assert.equal(p.terms[0].calcAnoRounded, 2.5); // (4*5 + 0*3) / 8 = 2.50
  assert.equal(p.terms[0].diffAno, 0);
  assert.equal(p.terms[0].diffAgno, 0);
  assert.equal(p.summary.headerAgnoDiff, 0);
  assert.equal(p.summary.completedCreditsDiff, 0);
  assert.equal(p.summary.allVerified, true);
});

// =============================================================================
// 4. Sentetik e-Devlet AA–FF (fixtures/edevlet-harf.txt) ve A+–F (fixtures/edevlet-plusminus.txt)
// =============================================================================
const edevletHarfText = fs.readFileSync(edevletHarfFixturePath, 'utf8');
const parsedHarf = parseTranscriptText(edevletHarfText);

test('[e-Devlet / harf] Format, not sistemi, ders sayısı, dönem GPA/CGPA ve künye (Δ 0,00) doğrulanır', () => {
  assert.equal(detectTranscriptFormat(edevletHarfText), 'edevlet');
  assert.equal(parsedHarf.format, 'edevlet');
  assert.equal(parsedHarf.gradeSystem, 'harf');
  assert.equal(parsedHarf.summary.termCount, 2);
  assert.equal(parsedHarf.summary.totalCourses, 6);
  assert.equal(parsedHarf.summary.gradedCourses, 5); // SEC102 (G) ortalama dışı
  assert.equal(parsedHarf.summary.totalGradedAkts, 25);
  assert.equal(parsedHarf.summary.currentAgnoRounded, 2.62);
  assert.equal(parsedHarf.summary.completedAkts, 23); // FD (4 AKTS) kalır, DD (4) ve G (2) geçer
  assert.equal(parsedHarf.summary.headerAgnoDiff, 0);
  assert.equal(parsedHarf.summary.completedCreditsDiff, 0);
  assert.equal(parsedHarf.summary.allVerified, true);

  const [t1, t2] = parsedHarf.terms;
  assert.equal(t1.courses.length, 3);
  assert.equal(t1.calcTermCredit, 11);
  assert.equal(t1.pdfTermCredit, 11);
  assert.equal(t1.calcTermAkts, 15);
  assert.equal(t1.pdfTermAkts, 15);
  assert.equal(t1.calcAnoRounded, 3.03);
  assert.equal(t1.calcAgnoRounded, 3.03);
  assert.equal(t1.diffAno, 0);
  assert.equal(t1.diffAgno, 0);

  assert.equal(t2.courses.length, 3);
  assert.equal(t2.calcTermCredit, 8);
  assert.equal(t2.pdfTermCredit, 8);
  assert.equal(t2.calcTermAkts, 10);
  assert.equal(t2.pdfTermAkts, 10);
  assert.equal(t2.calcAnoRounded, 2.0);
  assert.equal(t2.calcAgnoRounded, 2.62);
  assert.equal(t2.diffAno, 0);
  assert.equal(t2.diffAgno, 0);
});

const edevletPlusMinusText = fs.readFileSync(edevletPlusMinusFixturePath, 'utf8');
const parsedPlusMinus = parseTranscriptText(edevletPlusMinusText);

test('[e-Devlet / plusminus] Format, not sistemi, ders sayısı, dönem GPA/CGPA ve künye (Δ 0,00) doğrulanır', () => {
  assert.equal(detectTranscriptFormat(edevletPlusMinusText), 'edevlet');
  assert.equal(parsedPlusMinus.format, 'edevlet');
  assert.equal(parsedPlusMinus.gradeSystem, 'plusminus');
  assert.equal(parsedPlusMinus.summary.termCount, 2);
  assert.equal(parsedPlusMinus.summary.totalCourses, 6);
  assert.equal(parsedPlusMinus.summary.gradedCourses, 6);
  assert.equal(parsedPlusMinus.summary.totalGradedAkts, 27);
  assert.equal(parsedPlusMinus.summary.currentAgnoRounded, 2.83);
  assert.equal(parsedPlusMinus.summary.completedAkts, 25); // D- (4 AKTS) geçer, F (2 AKTS) kalır
  assert.equal(parsedPlusMinus.summary.headerAgnoDiff, 0);
  assert.equal(parsedPlusMinus.summary.completedCreditsDiff, 0);
  assert.equal(parsedPlusMinus.summary.allVerified, true);

  const [t1, t2] = parsedPlusMinus.terms;
  assert.equal(t1.courses.length, 3);
  assert.equal(t1.calcTermCredit, 11);
  assert.equal(t1.pdfTermCredit, 11);
  assert.equal(t1.calcTermAkts, 15);
  assert.equal(t1.pdfTermAkts, 15);
  assert.equal(t1.calcAnoRounded, 2.77);
  assert.equal(t1.calcAgnoRounded, 2.77);
  assert.equal(t1.diffAno, 0);
  assert.equal(t1.diffAgno, 0);

  assert.equal(t2.courses.length, 3);
  assert.equal(t2.calcTermCredit, 9);
  assert.equal(t2.pdfTermCredit, 9);
  assert.equal(t2.calcTermAkts, 12);
  assert.equal(t2.pdfTermAkts, 12);
  assert.equal(t2.calcAnoRounded, 2.9);
  assert.equal(t2.calcAgnoRounded, 2.83);
  assert.equal(t2.diffAno, 0);
  assert.equal(t2.diffAgno, 0);
});

test('[Not sistemleri] Algılama varsayılanı, G/K/M dışlama, -- devam satırı ve hedef CGPA doğru çalışır', () => {
  assert.equal(parsedBilsis.gradeSystem, 'hacettepe');
  assert.equal(parsedEdevlet.gradeSystem, 'hacettepe');
  assert.equal(detectGradeSystem([]), 'hacettepe');
  assert.equal(detectGradeSystem(['D', 'G', 'K', 'M', '--']), 'hacettepe');
  assert.equal(detectGradeSystem(['A', 'B', 'C']), 'plusminus');

  const mixedNonGpa = `
    NOT DÖKÜM BELGESİ (TRANSCRIPT)
    2025-2026 Güz Dönemi
    BLM201  TEST DERSİ      Z  Tr  3  0  3  5  CB  72  G
    SEC201  GEÇTİ DERS      S  Tr  2  0  2  3  G   -   G
    SEC202  KALDI DERS      S  Tr  2  0  2  3  K   -   K
    MUA201  MUAF DERS       Z  Tr  2  0  2  3  M   -   M
    DEV201  DEVAM DERSİ     Z  Tr  3  0  3  5  --  -   --
    DNO:2.50  GNO:2.50  TUK:3  TAKTS:5
  `;
  const p = parseTranscriptText(mixedNonGpa);
  assert.equal(p.gradeSystem, 'harf');
  assert.equal(p.summary.totalCourses, 5);
  assert.equal(p.summary.gradedCourses, 1);
  assert.equal(p.summary.ongoingCount, 1);
  assert.equal(p.summary.completedAkts, 11); // BLM201 (5) + SEC201 (3) + MUA201 (3); K hariç
  assert.equal(p.summary.allVerified, true);

  // harf hedef CGPA: (12.5 + 5*x) / 10 = 3.0 -> x = 3.5 -> BA
  const scenario = [{ id: 's1', name: 'DEV201', akts: 5, expectedGrade: 'BB', excluded: false }];
  const targetHarf = calculateTargetAgno(p, scenario, 3.0);
  assert.equal(targetHarf.status, 'reachable');
  assert.equal(targetHarf.sufficientGrade.grade, 'BA');

  // plusminus tahmin ve hedef CGPA
  const pmScenario = [{ id: 's2', name: 'CS201', akts: 3, expectedGrade: 'A-', excluded: false }];
  const estPm = calculateEstimation(parsedPlusMinus, pmScenario);
  assert.equal(estPm.termAkts, 3);
  assert.equal(estPm.estimatedTermAnoRounded, 3.7);
  // (76.3 + 11.1) / 30 = 87.4 / 30 = 2.9133 -> 2.91
  assert.equal(estPm.estimatedNewAgnoRounded, 2.91);
  const targetPm = calculateTargetAgno(parsedPlusMinus, pmScenario, 2.9);
  assert.equal(targetPm.status, 'reachable');
  // (2.9 * 30 - 76.3) / 3 = 10.7 / 3 = 3.5666 -> A- (3.70)
  assert.equal(targetPm.sufficientGrade.grade, 'A-');
});

// Tüm fixture'lar için dönem doğrulama tablolarını yazdır
printVerificationTable('BİLSİS (fixtures/transcript.txt)', parsedBilsis);
printVerificationTable('e-Devlet (fixtures/edevlet.txt)', parsedEdevlet);
printVerificationTable('e-Devlet AA–FF (fixtures/edevlet-harf.txt)', parsedHarf);
printVerificationTable('e-Devlet A+–F (fixtures/edevlet-plusminus.txt)', parsedPlusMinus);
console.log(`\nToplam: ${passed} test geçti.`);
