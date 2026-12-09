import {
  DEFAULT_GRADE_SYSTEM,
  GRADE_SYSTEMS,
  calculateEstimation,
  calculateTargetAgno,
  extractLinesFromPdfItems,
  formatTrNumber,
  getGradePoint,
  getGradeSystem,
  parseTranscriptText,
  round2,
} from './parser.js';

let pdfjsPromise = null;

async function getPdfJs() {
  if (!pdfjsPromise) {
    pdfjsPromise = Promise.resolve().then(() => {
      const lib = window.pdfjsLib;
      if (!lib) throw new Error('PDF motoru yüklenemedi (vendor/pdf.min.js)');
      lib.GlobalWorkerOptions.workerSrc = new URL(
        './vendor/pdf.worker.min.js',
        import.meta.url
      ).href;
      return lib;
    });
  }
  return pdfjsPromise;
}

const state = {
  rawText: null,
  gradeSystem: DEFAULT_GRADE_SYSTEM,
  parsed: null,
  scenarioCourses: [],
  targetAgno: 3.5,
  customCounter: 1,
  allTermsExpanded: true,
};

// DOM references
const els = {
  globalDropOverlay: document.getElementById('global-drop-overlay'),
  gradeSystemSelect: document.getElementById('grade-system-select'),
  headerUploadBtn: document.getElementById('header-upload-btn'),
  errorBanner: document.getElementById('error-banner'),
  errorTitle: document.getElementById('error-title'),
  errorMessage: document.getElementById('error-message'),
  errorDetail: document.getElementById('error-detail'),
  errorCloseBtn: document.getElementById('error-close-btn'),
  uploadSection: document.getElementById('upload-section'),
  dropzone: document.getElementById('dropzone'),
  fileInput: document.getElementById('file-input'),
  selectFileBtn: document.getElementById('select-file-btn'),
  manualModeBtn: document.getElementById('manual-mode-btn'),
  loadingIndicator: document.getElementById('loading-indicator'),
  loadingText: document.getElementById('loading-text'),
  workspace: document.getElementById('workspace'),

  studentBar: document.getElementById('student-bar'),
  studentName: document.getElementById('student-name'),
  studentNo: document.getElementById('student-no'),
  formatBadge: document.getElementById('format-badge'),
  studentDept: document.getElementById('student-dept'),
  verificationBadge: document.getElementById('verification-badge'),

  kpiCurrentAgno: document.getElementById('kpi-current-agno'),
  kpiCurrentDiff: document.getElementById('kpi-current-diff'),
  kpiCurrentMeta: document.getElementById('kpi-current-meta'),
  kpiEstAno: document.getElementById('kpi-est-ano'),
  kpiTermAktsBadge: document.getElementById('kpi-term-akts-badge'),
  kpiEstAnoMeta: document.getElementById('kpi-est-ano-meta'),
  kpiEstAgno: document.getElementById('kpi-est-agno'),
  kpiDeltaBadge: document.getElementById('kpi-delta-badge'),
  kpiEstAgnoMeta: document.getElementById('kpi-est-agno-meta'),

  scenarioSubtitle: document.getElementById('scenario-subtitle'),
  resetScenarioBtn: document.getElementById('reset-scenario-btn'),
  bulkGradeButtons: document.getElementById('bulk-grade-buttons'),
  scenarioList: document.getElementById('scenario-list'),
  addCourseForm: document.getElementById('add-course-form'),
  customCourseName: document.getElementById('custom-course-name'),
  customCourseAkts: document.getElementById('custom-course-akts'),
  customCourseGrade: document.getElementById('custom-course-grade'),

  targetAgnoInput: document.getElementById('target-agno-input'),
  targetAgnoRange: document.getElementById('target-agno-range'),
  targetPresets: document.getElementById('target-presets'),
  targetResult: document.getElementById('target-result'),

  transcriptSection: document.getElementById('transcript-section'),
  toggleAllTermsBtn: document.getElementById('toggle-all-terms-btn'),
  verificationSummaryText: document.getElementById('verification-summary-text'),
  verificationTableWrap: document.getElementById('verification-table-wrap'),
  termsContainer: document.getElementById('terms-container'),
  gradeScaleGrid: document.getElementById('grade-scale-grid'),
};

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getGradeBadgeClass(letter) {
  if (!letter || letter === '--') return 'grade-badge--ongoing';
  const g = letter.toUpperCase();
  if (g.startsWith('A')) return 'grade-badge--a';
  if (g.startsWith('B')) return 'grade-badge--b';
  if (g.startsWith('C')) return 'grade-badge--c';
  if (g.startsWith('D')) return 'grade-badge--d';
  if (g.startsWith('F') || g === 'K') return 'grade-badge--f';
  return 'grade-badge--neutral';
}

function buildGradeOptionsHtml(selectedGrade, systemId = state.gradeSystem) {
  return getGradeSystem(systemId).selectableGrades.map((g) => {
    const selected = g.grade === selectedGrade ? 'selected' : '';
    return `<option value="${escapeHtml(g.grade)}" ${selected}>${escapeHtml(g.label)}</option>`;
  }).join('');
}

function mapGradeToSystem(grade, fromSystemId, toSystemId) {
  const fromSys = getGradeSystem(fromSystemId);
  const toSys = getGradeSystem(toSystemId);
  const key = String(grade || '').trim().toUpperCase();
  const prevPoint = getGradePoint(key, fromSys.id);
  if (prevPoint === null) {
    return Object.prototype.hasOwnProperty.call(toSys.scale, key) ? key : toSys.defaultGrade;
  }
  let best = toSys.defaultGrade;
  let bestDiff = Infinity;
  for (const item of toSys.passingGradesAsc) {
    const diff = Math.abs(item.points - prevPoint);
    if (diff < bestDiff) {
      bestDiff = diff;
      best = item.grade;
    }
  }
  return best;
}

function showError(title, message, detail = '') {
  els.errorTitle.textContent = title;
  els.errorMessage.textContent = message;
  if (els.errorDetail) {
    els.errorDetail.textContent = detail;
    els.errorDetail.hidden = !detail;
  }
  els.errorBanner.hidden = false;
}

function hideError() {
  els.errorBanner.hidden = true;
}

function setLoading(isLoading, text = 'PDF okunuyor ve dönem ortalamaları doğrulanıyor…') {
  els.loadingText.textContent = text;
  els.loadingIndicator.hidden = !isLoading;
}

function formatDelta(val) {
  const rounded = round2(val);
  if (Math.abs(rounded) < 0.005) return 'Δ 0,00';
  const sign = rounded > 0 ? '+' : '-';
  return `Δ ${sign}${formatTrNumber(Math.abs(rounded))}`;
}

function formatAkts(val) {
  if (val === null || val === undefined || !Number.isFinite(val)) return '0';
  return Number.isInteger(val) ? String(val) : formatTrNumber(val, 1);
}

/**
 * PDF dosyasından satır bazlı düz metin çıkarır (tamamen tarayıcıda).
 * @param {File} file
 */
async function extractTextFromPdfFile(file) {
  const pdfjsLib = await getPdfJs();
  const buffer = await file.arrayBuffer();
  const data = new Uint8Array(buffer);
  const doc = await pdfjsLib.getDocument({ data, verbosity: 0 }).promise;
  const allLines = [];

  for (let p = 1; p <= doc.numPages; p += 1) {
    const page = await doc.getPage(p);
    const tc = await page.getTextContent();
    const lines = extractLinesFromPdfItems(tc.items);
    allLines.push(...lines);
  }

  return allLines.join('\n');
}

async function handleFile(file) {
  if (!file) return;
  hideError();

  const nameLower = (file.name || '').toLowerCase();
  const isPdf = file.type === 'application/pdf' || nameLower.endsWith('.pdf');
  const isTxt = file.type === 'text/plain' || nameLower.endsWith('.txt');

  if (!isPdf && !isTxt) {
    showError(
      'Desteklenmeyen dosya türü',
      'Lütfen e-Devlet (Not Döküm Belgesi — tüm üniversiteler) veya BİLSİS (Hacettepe Not Durum Belgesi) PDF’i, ya da düz metin (.txt) dosyası seçin.'
    );
    return;
  }

  setLoading(true, isPdf ? 'PDF okunuyor ve dersler ayrıştırılıyor…' : 'Metin dosyası ayrıştırılıyor…');

  try {
    const rawText = isPdf ? await extractTextFromPdfFile(file) : await file.text();
    const parsed = parseTranscriptText(rawText);

    if (parsed.summary.termCount === 0 || parsed.summary.totalCourses === 0) {
      showError(
        'Transkript dersleri bulunamadı',
        'Dosyada e-Devlet (Not Döküm Belgesi) veya BİLSİS (Hacettepe) formatına uygun dönem ve ders satırı algılanamadı. Resmi transkript PDF’ini (metin katmanı olan) kullandığınızdan emin olun.'
      );
      setLoading(false);
      return;
    }

    state.rawText = rawText;
    loadParsedTranscript(parsed);
  } catch (err) {
    console.error('Dosya okuma hatası:', err);
    const stackLine = (err?.stack || '').split('\n').slice(0, 3).join(' | ').slice(0, 240);
    showError(
      'PDF okunurken hata oluştu',
      err?.message || 'Dosya bozuk, şifreli veya tarayıcıda okunamıyor olabilir.',
      [err?.name, stackLine].filter(Boolean).join(' · ')
    );
  } finally {
    setLoading(false);
  }
}

function buildInitialScenario(parsed, systemId = state.gradeSystem) {
  if (!parsed) return [];
  const defaultGrade = getGradeSystem(systemId).defaultGrade;
  return parsed.ongoingCourses.map((c) => ({
    id: c.id,
    code: c.code,
    name: c.name,
    credit: c.credit,
    akts: c.akts,
    expectedGrade: defaultGrade,
    excluded: false,
    isCustom: false,
  }));
}

function suggestInitialTarget(currentAgno) {
  if (!currentAgno || currentAgno <= 0) return 3.0;
  // Mevcut AGNO'nun hemen üstündeki 0,05 katı hedef olarak öner (en fazla 4,00)
  const nextStep = Math.ceil((currentAgno + 0.01) * 20) / 20;
  return Math.min(4.0, Math.max(2.0, round2(nextStep)));
}

function loadParsedTranscript(parsed) {
  const prevSystemId = state.gradeSystem;
  state.gradeSystem = parsed.gradeSystem || DEFAULT_GRADE_SYSTEM;
  state.parsed = parsed;
  state.scenarioCourses = buildInitialScenario(parsed, state.gradeSystem);
  state.targetAgno = suggestInitialTarget(parsed.summary.currentAgnoRounded);
  state.allTermsExpanded = true;

  els.targetAgnoInput.value = state.targetAgno.toFixed(2);
  els.targetAgnoRange.value = String(Math.max(1.5, state.targetAgno));

  els.uploadSection.hidden = true;
  els.headerUploadBtn.hidden = false;
  els.workspace.hidden = false;

  renderGradeSystemControls(prevSystemId, true);
  renderStudentBar();
  renderScenarioList();
  renderLiveSummary();
  renderTranscriptSection();
}

function startManualMode() {
  hideError();
  const sys = getGradeSystem(state.gradeSystem);
  state.rawText = null;
  state.parsed = null;
  state.scenarioCourses = [
    {
      id: `custom-${state.customCounter++}`,
      code: '',
      name: 'Örnek Ders 1',
      akts: 5,
      expectedGrade: sys.defaultGrade,
      excluded: false,
      isCustom: true,
    },
    {
      id: `custom-${state.customCounter++}`,
      code: '',
      name: 'Örnek Ders 2',
      akts: 5,
      expectedGrade: sys.altDefaultGrade,
      excluded: false,
      isCustom: true,
    },
  ];
  state.targetAgno = 3.5;

  els.targetAgnoInput.value = '3.50';
  els.targetAgnoRange.value = '3.50';

  els.uploadSection.hidden = true;
  els.headerUploadBtn.hidden = false;
  els.workspace.hidden = false;
  els.studentBar.hidden = true;
  els.transcriptSection.hidden = true;

  renderScenarioList();
  renderLiveSummary();
}

function renderStudentBar() {
  const parsed = state.parsed;
  if (!parsed) {
    els.studentBar.hidden = true;
    return;
  }

  const { student, summary } = parsed;
  const fullName = [student.firstName, student.lastName].filter(Boolean).join(' ');
  const deptLine = [student.department, student.faculty].filter(Boolean).join(' · ');

  els.studentName.textContent = fullName || 'Transkript Yüklendi';
  els.studentNo.textContent = student.studentNo ? `No: ${student.studentNo}` : `${summary.termCount} Dönem`;
  els.studentDept.textContent =
    deptLine || `${summary.termCount} dönem · ${summary.totalCourses} ders ayrıştırıldı`;

  if (parsed.formatLabel) {
    els.formatBadge.hidden = false;
    els.formatBadge.textContent = parsed.formatLabel;
    els.formatBadge.className =
      parsed.format === 'edevlet'
        ? 'chip chip--format chip--format-edevlet'
        : 'chip chip--format chip--format-bilsis';
    els.formatBadge.title =
      parsed.format === 'edevlet'
        ? 'e-Devlet Not Döküm Belgesi formatı algılandı'
        : 'BİLSİS (Hacettepe) Not Durum Belgesi algılandı';
  } else {
    els.formatBadge.hidden = true;
  }

  if (summary.allVerified) {
    els.verificationBadge.className = 'verification-pill verification-pill--ok';
    els.verificationBadge.textContent = `✓ ${summary.termCount}/${summary.termCount} dönem PDF ile doğrulandı · Δ 0,00`;
  } else {
    const mismatchCount = parsed.terms.filter(
      (t) =>
        (t.diffAno !== null && Math.abs(t.diffAno) >= 0.005) ||
        (t.diffAgno !== null && Math.abs(t.diffAgno) >= 0.005)
    ).length;
    els.verificationBadge.className = 'verification-pill verification-pill--warn';
    els.verificationBadge.textContent =
      mismatchCount > 0
        ? `⚠ ${mismatchCount} dönemde PDF farkı var`
        : '⚠ Künye doğrulamasında fark var';
  }

  els.studentBar.hidden = false;
}

function renderScenarioList() {
  const courses = state.scenarioCourses;
  const sys = getGradeSystem(state.gradeSystem);

  if (state.parsed) {
    const ongoingCount = state.parsed.summary.ongoingCount;
    els.scenarioSubtitle.textContent =
      ongoingCount > 0
        ? `Notu "--" olan ${ongoingCount} devam eden ders otomatik eklendi (varsayılan ${sys.defaultGrade}). Senaryo için ders ekleyip çıkarabilirsiniz.`
        : 'Transkriptte notu açıklanmamış (--) ders bulunmuyor. Gelecek dönem için aşağıdan senaryo dersi ekleyebilirsiniz.';
  } else {
    els.scenarioSubtitle.textContent =
      'Manuel senaryo modu: ders ekleyerek dönem ortalaması ve hedef not denemeleri yapabilirsiniz.';
  }

  if (courses.length === 0) {
    els.scenarioList.innerHTML =
      '<div class="scenario-empty">Listede henüz senaryo dersi yok. Aşağıdaki formdan yeni bir ders ekleyebilirsiniz.</div>';
    return;
  }

  els.scenarioList.innerHTML = courses
    .map((course) => {
      const gp = getGradePoint(course.expectedGrade, sys.id);
      const ptsText =
        course.excluded || gp === null
          ? 'Hariç'
          : `${formatTrNumber(round2(gp * course.akts))} p`;
      const codeHtml = course.code
        ? `<span class="course-code">${escapeHtml(course.code)}</span>`
        : `<span class="course-code course-code--custom">SENARYO</span>`;

      const actionLabel = course.isCustom
        ? 'Sil'
        : course.excluded
          ? 'Dahil et'
          : 'Çıkar';

      return `
        <div class="scenario-item ${course.excluded ? 'is-excluded' : ''}" data-course-id="${escapeHtml(course.id)}">
          <div class="scenario-item__info">
            <div class="scenario-item__top">
              ${codeHtml}
              <span class="akts-tag">${formatAkts(course.akts)} AKTS</span>
            </div>
            <div class="scenario-item__name">${escapeHtml(course.name)}</div>
          </div>
          <div class="scenario-item__controls">
            <select
              class="select scenario-item__select"
              data-role="grade-select"
              data-course-id="${escapeHtml(course.id)}"
              aria-label="${escapeHtml(course.name)} beklenen harf notu"
              ${course.excluded ? 'disabled' : ''}
            >
              ${buildGradeOptionsHtml(course.expectedGrade)}
            </select>
            <span class="scenario-item__pts">${ptsText}</span>
            <button
              type="button"
              class="btn btn--secondary scenario-item__action"
              data-role="${course.isCustom ? 'delete-course' : 'toggle-course'}"
              data-course-id="${escapeHtml(course.id)}"
            >
              ${actionLabel}
            </button>
          </div>
        </div>
      `;
    })
    .join('');
}

function renderLiveSummary() {
  const est = calculateEstimation(state.parsed, state.scenarioCourses, state.gradeSystem);
  const summary = state.parsed?.summary;

  // Mevcut AGNO kartı
  els.kpiCurrentAgno.textContent = formatTrNumber(est.baseAgnoRounded);
  if (summary) {
    els.kpiCurrentMeta.textContent = `${formatAkts(summary.totalGradedAkts)} AKTS · ${summary.gradedCourses} notlu ders`;
    if (summary.finalAgnoDiff !== null) {
      els.kpiCurrentDiff.hidden = false;
      const isExact = Math.abs(summary.finalAgnoDiff) < 0.005;
      els.kpiCurrentDiff.className = `chip ${isExact ? 'chip--ok' : 'chip--warn'}`;
      els.kpiCurrentDiff.textContent = isExact
        ? `PDF: ${formatTrNumber(summary.pdfFinalAgno)} (Δ 0,00)`
        : `PDF: ${formatTrNumber(summary.pdfFinalAgno)} (${formatDelta(summary.finalAgnoDiff)})`;
    } else {
      els.kpiCurrentDiff.hidden = true;
    }
  } else {
    els.kpiCurrentMeta.textContent = 'Transkript yüklenmedi (manuel senaryo)';
    els.kpiCurrentDiff.hidden = true;
  }

  // Tahmini Dönem ANO kartı
  els.kpiTermAktsBadge.textContent = `${formatAkts(est.termAkts)} AKTS`;
  if (est.activeCount > 0) {
    els.kpiEstAno.textContent = formatTrNumber(est.estimatedTermAnoRounded);
    els.kpiEstAnoMeta.textContent = `${est.activeCount} aktif ders · ${formatTrNumber(est.termPoints)} puan`;
  } else {
    els.kpiEstAno.textContent = '--';
    els.kpiEstAnoMeta.textContent = 'Aktif notlu senaryo dersi yok';
  }

  // Tahmini Yeni AGNO kartı
  els.kpiEstAgno.textContent = formatTrNumber(est.estimatedNewAgnoRounded);
  els.kpiEstAgnoMeta.textContent = `Toplam ${formatAkts(est.newTotalAkts)} AKTS · ${formatTrNumber(est.newTotalPoints)} puan`;

  els.kpiDeltaBadge.textContent = formatDelta(est.deltaAgno);
  if (est.deltaAgno > 0.004) {
    els.kpiDeltaBadge.className = 'delta-badge delta-badge--up';
  } else if (est.deltaAgno < -0.004) {
    els.kpiDeltaBadge.className = 'delta-badge delta-badge--down';
  } else {
    els.kpiDeltaBadge.className = 'delta-badge delta-badge--neutral';
  }

  renderTargetResult();
}

function renderTargetResult() {
  const sys = getGradeSystem(state.gradeSystem);
  const res = calculateTargetAgno(state.parsed, state.scenarioCourses, state.targetAgno, sys.id);

  if (res.status === 'invalid' || res.status === 'no_courses') {
    els.targetResult.className = 'target-result';
    els.targetResult.innerHTML = `<p class="target-result__msg">${escapeHtml(res.message)}</p>`;
    return;
  }

  if (res.status === 'unreachable') {
    els.targetResult.className = 'target-result target-result--unreachable';
    els.targetResult.innerHTML = `
      <div class="target-stat-row">
        <div>
          <span class="target-stat__label">Gereken dönem ortalaması</span>
          <span class="target-stat__value">${formatTrNumber(res.requiredAverageRounded)}</span>
        </div>
        <div class="target-grade-pill" style="border-color: var(--warn-border);">
          <span class="target-grade-pill__code" style="color: var(--warn);">En fazla</span>
          <span class="target-grade-pill__pts">CGPA ${formatTrNumber(res.maxPossibleAgnoRounded)}</span>
        </div>
      </div>
      <p class="target-result__msg">${escapeHtml(res.message)}</p>
      <button type="button" class="btn btn--secondary btn--sm btn--full" data-apply-grade="${escapeHtml(sys.topGrade)}">
        Tüm kalan derslere ${escapeHtml(sys.topGrade)} (4,00) uygula
      </button>
    `;
    return;
  }

  if (res.status === 'already_reached') {
    els.targetResult.className = 'target-result target-result--already';
    els.targetResult.innerHTML = `
      <div class="target-stat-row">
        <div>
          <span class="target-stat__label">Gereken dönem ortalaması</span>
          <span class="target-stat__value">0,00</span>
        </div>
        <div class="target-grade-pill" style="border-color: var(--info-border);">
          <span class="target-grade-pill__code" style="color: var(--info);">Ulaşıldı</span>
          <span class="target-grade-pill__pts">Min. CGPA ${formatTrNumber(res.minPossibleAgnoRounded)}</span>
        </div>
      </div>
      <p class="target-result__msg">${escapeHtml(res.message)}</p>
    `;
    return;
  }

  // Reachable
  els.targetResult.className = 'target-result target-result--reachable';
  els.targetResult.innerHTML = `
    <div class="target-stat-row">
      <div>
        <span class="target-stat__label">Kalan ${formatAkts(res.remainingAkts)} AKTS gereken ort.</span>
        <span class="target-stat__value">${formatTrNumber(res.requiredAverageRounded)}</span>
      </div>
      <div class="target-grade-pill">
        <span class="target-grade-pill__code">${escapeHtml(res.sufficientGrade.grade)}</span>
        <span class="target-grade-pill__pts">${formatTrNumber(res.sufficientGrade.points)} yeterli</span>
      </div>
    </div>
    <p class="target-result__msg">${escapeHtml(res.message)}</p>
    <button
      type="button"
      class="btn btn--primary btn--sm btn--full"
      data-apply-grade="${escapeHtml(res.sufficientGrade.grade)}"
    >
      Tüm aktif derslere ${escapeHtml(res.sufficientGrade.grade)} uygula
    </button>
  `;
}

function renderTranscriptSection() {
  const parsed = state.parsed;
  if (!parsed || parsed.terms.length === 0) {
    els.transcriptSection.hidden = true;
    return;
  }

  els.transcriptSection.hidden = false;
  els.toggleAllTermsBtn.textContent = state.allTermsExpanded ? 'Tümünü Daralt' : 'Tümünü Aç';

  const verifiedCount = parsed.terms.filter(
    (t) =>
      (t.diffAno === null || Math.abs(t.diffAno) < 0.005) &&
      (t.diffAgno === null || Math.abs(t.diffAgno) < 0.005)
  ).length;
  const headerChecks = [];
  if (parsed.summary.pdfHeaderAgno !== null) {
    headerChecks.push(
      `Künye GNO: ${formatTrNumber(parsed.summary.pdfHeaderAgno)} (${formatDelta(parsed.summary.headerAgnoDiff)})`
    );
  }
  if (parsed.summary.pdfCompletedCredits !== null) {
    const crDiff = parsed.summary.completedCreditsDiff;
    headerChecks.push(
      `Başarılan: ${formatAkts(parsed.summary.pdfCompletedCredits)} AKTS${
        crDiff !== null && Math.abs(crDiff) >= 0.005 ? ` (${formatDelta(crDiff)})` : ' ✓'
      }`
    );
  }
  els.verificationSummaryText.textContent =
    headerChecks.length > 0
      ? `${verifiedCount}/${parsed.terms.length} dönem eşleşti · ${headerChecks.join(' · ')}`
      : `${verifiedCount}/${parsed.terms.length} dönem tam eşleşti`;

  const isEdevlet = parsed.format === 'edevlet';
  const pdfAnoLabel = 'PDF GPA';
  const pdfAgnoLabel = 'PDF CGPA';

  // Dönem bazlı doğrulama tablosu
  const headHtml = `
    <div class="ver-row ver-row--head">
      <span>Dönem</span>
      <span class="ver-desktop-cell--num">Ders</span>
      <span class="ver-desktop-cell--num">AKTS</span>
      <span class="ver-desktop-cell--num">${pdfAnoLabel}</span>
      <span class="ver-desktop-cell--num">Hes. GPA</span>
      <span class="ver-desktop-cell--num">${pdfAgnoLabel}</span>
      <span class="ver-desktop-cell--num">Hes. CGPA</span>
      <span class="ver-desktop-cell--num">Fark</span>
    </div>
  `;

  const rowsHtml = parsed.terms
    .map((t) => {
      const anoOk = t.diffAno === null || Math.abs(t.diffAno) < 0.005;
      const agnoOk = t.diffAgno === null || Math.abs(t.diffAgno) < 0.005;
      const ok = anoOk && agnoOk;
      const badge = ok
        ? `<span class="chip chip--ok">✓ 0,00</span>`
        : `<span class="chip chip--warn">Δ ${formatTrNumber(t.diffAgno ?? t.diffAno)}</span>`;

      return `
        <div class="ver-row ver-row--data">
          <div class="ver-mobile-only">
            <div class="ver-row__title-line">
              <span class="ver-row__title">${escapeHtml(t.title)}</span>
              ${badge}
            </div>
            <div class="ver-row__metrics">
              <div class="ver-metric">
                <span class="ver-metric__lbl">Ders / AKTS</span>
                <span class="ver-metric__val">${t.courses.length} / ${formatAkts(t.calcTermAkts)}</span>
              </div>
              <div class="ver-metric">
                <span class="ver-metric__lbl">GPA (PDF / Hes)</span>
                <span class="ver-metric__val">${formatTrNumber(t.pdfAno)} / ${formatTrNumber(t.calcAnoRounded)}</span>
              </div>
              <div class="ver-metric">
                <span class="ver-metric__lbl">CGPA (PDF / Hes)</span>
                <span class="ver-metric__val">${formatTrNumber(t.pdfAgno)} / ${formatTrNumber(t.calcAgnoRounded)}</span>
              </div>
            </div>
          </div>

          <span class="ver-desktop-cell ver-row__title">${escapeHtml(t.title)}</span>
          <span class="ver-desktop-cell ver-desktop-cell--num">${t.courses.length}</span>
          <span class="ver-desktop-cell ver-desktop-cell--num">${formatAkts(t.calcTermAkts)}</span>
          <span class="ver-desktop-cell ver-desktop-cell--num">${formatTrNumber(t.pdfAno)}</span>
          <span class="ver-desktop-cell ver-desktop-cell--num"><strong>${formatTrNumber(t.calcAnoRounded)}</strong></span>
          <span class="ver-desktop-cell ver-desktop-cell--num">${formatTrNumber(t.pdfAgno)}</span>
          <span class="ver-desktop-cell ver-desktop-cell--num"><strong>${formatTrNumber(t.calcAgnoRounded)}</strong></span>
          <span class="ver-desktop-cell ver-desktop-cell--num">${badge}</span>
        </div>
      `;
    })
    .join('');

  els.verificationTableWrap.innerHTML = headHtml + rowsHtml;

  // Dönem kartları ve ders tabloları
  els.termsContainer.innerHTML = parsed.terms
    .map((term) => {
      const hasOngoing = term.courses.some((c) => c.isOngoing);
      const anoOk = term.diffAno === null || Math.abs(term.diffAno) < 0.005;
      const agnoOk = term.diffAgno === null || Math.abs(term.diffAgno) < 0.005;
      const ok = anoOk && agnoOk;

      const courseRows = term.courses
        .map((c) => {
          const badgeCls = getGradeBadgeClass(c.letterGrade);
          const gradeLabel = c.isOngoing ? 'Devam (--)' : c.letterGrade;
          const ptsDisplay = c.isOngoing
            ? '--'
            : c.calcPoints !== null
              ? formatTrNumber(c.calcPoints)
              : '--';
          const statusChip = c.status
            ? `<span class="chip chip--muted">${escapeHtml(c.status)}</span>`
            : '';

          return `
            <div class="course-row">
              <div class="course-mobile-only course-row__main">
                <div class="course-row__code-line">
                  <span class="course-code">${escapeHtml(c.code)}</span>
                  ${statusChip}
                </div>
                <div class="course-row__name">${escapeHtml(c.name)}</div>
                <div class="course-row__nums">
                  <span>Kredi: ${formatAkts(c.credit)}</span>
                  <span>AKTS: ${formatAkts(c.akts)}</span>
                  <span>Puan: ${ptsDisplay}</span>
                </div>
              </div>

              <span class="course-desktop-cell"><span class="course-code">${escapeHtml(c.code)}</span></span>
              <span class="course-desktop-cell course-row__name">${escapeHtml(c.name)} ${statusChip}</span>
              <span class="course-desktop-cell course-desktop-cell--num">${formatAkts(c.credit)}</span>
              <span class="course-desktop-cell course-desktop-cell--num">${formatAkts(c.akts)}</span>
              <span class="course-desktop-cell course-desktop-cell--num">${ptsDisplay}</span>

              <div class="course-row__grade">
                <span class="grade-badge ${badgeCls}">${escapeHtml(gradeLabel)}</span>
              </div>
            </div>
          `;
        })
        .join('');

      return `
        <details class="term-card" ${state.allTermsExpanded ? 'open' : ''}>
          <summary class="term-card__summary">
            <div class="term-card__left">
              <span class="term-card__chevron" aria-hidden="true">▶</span>
              <span class="term-card__title">${escapeHtml(term.title)}</span>
              <span class="chip chip--muted">${term.courses.length} ders</span>
              ${hasOngoing ? '<span class="chip chip--warn">Devam ediyor</span>' : ''}
            </div>
            <div class="term-card__stats">
              <span>GPA: <strong>${formatTrNumber(term.calcAnoRounded)}</strong></span>
              <span>CGPA: <strong>${formatTrNumber(term.calcAgnoRounded)}</strong></span>
              <span class="chip ${ok ? 'chip--ok' : 'chip--warn'}">
                ${ok ? '✓ PDF eşleşti' : `⚠ Fark`}
              </span>
            </div>
          </summary>
          <div class="term-card__body">
            <div class="course-table__head">
              <span>Ders Kodu</span>
              <span>Ders Adı</span>
              <span class="col-num">Kredi</span>
              <span class="col-num">AKTS</span>
              <span class="col-num">Puan</span>
              <span class="col-grade">Harf</span>
            </div>
            ${courseRows}
            <div class="term-card__footer">
              <span>
                Dönem GPA: <strong>${formatTrNumber(term.calcAnoRounded)}</strong>
                ${term.pdfAno !== null ? ` (PDF: ${formatTrNumber(term.pdfAno)}, ${formatDelta(term.diffAno)})` : ''}
                · Dönem AKTS: <strong>${formatAkts(term.calcTermAkts)}</strong>
              </span>
              <span>
                Genel CGPA: <strong>${formatTrNumber(term.calcAgnoRounded)}</strong>
                ${term.pdfAgno !== null ? ` (PDF: ${formatTrNumber(term.pdfAgno)}, ${formatDelta(term.diffAgno)})` : ''}
                · Toplam AKTS: <strong>${formatAkts(term.calcTotalAkts)}</strong>
              </span>
            </div>
          </div>
        </details>
      `;
    })
    .join('');
}

function renderGradeScaleReference() {
  const activeId = state.gradeSystem;
  els.gradeScaleGrid.innerHTML = Object.values(GRADE_SYSTEMS)
    .map((sys) => {
      const isActive = sys.id === activeId;
      const items = sys.referenceItems.filter(([, pts]) => pts !== 'Hariç');
      return `
      <details class="scale-section${isActive ? ' is-active' : ''}" data-scale-id="${escapeHtml(sys.id)}" name="grade-scales"${isActive ? ' open' : ''}>
        <summary class="scale-section__summary" title="${escapeHtml(sys.title)}">
          <span class="scale-section__chevron" aria-hidden="true">▶</span>
          <span class="scale-section__label">${escapeHtml(sys.label)}</span>
          <span class="scale-section__meta">· ${items.length} not</span>
          ${isActive ? '<span class="scale-section__tag">seçili</span>' : ''}
        </summary>
        <div class="scale-grid">
          ${items
            .map(
              ([letter, pts]) => `
            <div class="scale-item">
              <span class="scale-item__letter">${escapeHtml(letter)}</span>
              <span class="scale-item__pts">${escapeHtml(pts)}</span>
            </div>
          `
            )
            .join('')}
        </div>
      </details>
    `;
    })
    .join('');
}

function renderGradeSystemControls(prevSystemId = state.gradeSystem, resetCustom = false) {
  const sys = getGradeSystem(state.gradeSystem);
  els.gradeSystemSelect.value = sys.id;
  els.resetScenarioBtn.textContent = `Sıfırla (${sys.defaultGrade})`;
  els.bulkGradeButtons.innerHTML = sys.bulkGrades
    .map(
      (g) =>
        `<button type="button" class="grade-chip" data-bulk-grade="${escapeHtml(g)}">${escapeHtml(g)}</button>`
    )
    .join('');
  const currentCustom = els.customCourseGrade.value;
  const nextCustom =
    resetCustom || !currentCustom
      ? sys.defaultGrade
      : mapGradeToSystem(currentCustom, prevSystemId, sys.id);
  els.customCourseGrade.innerHTML = buildGradeOptionsHtml(nextCustom, sys.id);
  renderGradeScaleReference();
}

function setGradeSystem(nextSystemId) {
  const prevSystemId = state.gradeSystem;
  const sys = getGradeSystem(nextSystemId);
  if (sys.id === prevSystemId) return;
  state.gradeSystem = sys.id;
  if (state.rawText !== null) {
    state.parsed = parseTranscriptText(state.rawText, { gradeSystem: sys.id });
  }
  for (const c of state.scenarioCourses) {
    c.expectedGrade = mapGradeToSystem(c.expectedGrade, prevSystemId, sys.id);
  }
  renderGradeSystemControls(prevSystemId);
  if (!els.workspace.hidden) {
    renderStudentBar();
    renderScenarioList();
    renderLiveSummary();
    renderTranscriptSection();
  }
}

function applyGradeToAllActive(grade) {
  for (const c of state.scenarioCourses) {
    if (!c.excluded) {
      c.expectedGrade = grade;
    }
  }
  renderScenarioList();
  renderLiveSummary();
}

function initEvents() {
  els.gradeSystemSelect.addEventListener('change', (e) => {
    setGradeSystem(e.target.value);
  });

  // Error close
  els.errorCloseBtn.addEventListener('click', hideError);

  // File pickers
  els.selectFileBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    els.fileInput.click();
  });

  els.headerUploadBtn.addEventListener('click', () => {
    els.fileInput.click();
  });

  els.dropzone.addEventListener('click', (e) => {
    if (e.target.closest('button')) return;
    els.fileInput.click();
  });

  els.dropzone.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      els.fileInput.click();
    }
  });

  els.fileInput.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
    e.target.value = '';
  });

  els.manualModeBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    startManualMode();
  });

  // Dropzone local drag styling
  ['dragenter', 'dragover'].forEach((evt) => {
    els.dropzone.addEventListener(evt, (e) => {
      e.preventDefault();
      els.dropzone.classList.add('is-dragover');
    });
  });

  ['dragleave', 'drop'].forEach((evt) => {
    els.dropzone.addEventListener(evt, (e) => {
      e.preventDefault();
      els.dropzone.classList.remove('is-dragover');
    });
  });

  // Global drag-and-drop anywhere on the page
  let dragDepth = 0;
  window.addEventListener('dragenter', (e) => {
    if (!e.dataTransfer?.types?.includes('Files')) return;
    e.preventDefault();
    dragDepth += 1;
    els.globalDropOverlay.hidden = false;
  });

  window.addEventListener('dragover', (e) => {
    if (!e.dataTransfer?.types?.includes('Files')) return;
    e.preventDefault();
  });

  window.addEventListener('dragleave', (e) => {
    if (!e.dataTransfer?.types?.includes('Files')) return;
    dragDepth = Math.max(0, dragDepth - 1);
    if (dragDepth === 0) {
      els.globalDropOverlay.hidden = true;
    }
  });

  window.addEventListener('drop', (e) => {
    if (!e.dataTransfer?.types?.includes('Files')) return;
    e.preventDefault();
    dragDepth = 0;
    els.globalDropOverlay.hidden = true;
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  });

  // Bulk grade buttons
  els.bulkGradeButtons.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-bulk-grade]');
    if (!btn) return;
    applyGradeToAllActive(btn.dataset.bulkGrade);
  });

  // Reset scenario
  els.resetScenarioBtn.addEventListener('click', () => {
    const defaultGrade = getGradeSystem(state.gradeSystem).defaultGrade;
    if (state.parsed) {
      state.scenarioCourses = buildInitialScenario(state.parsed, state.gradeSystem);
    } else {
      for (const c of state.scenarioCourses) {
        c.expectedGrade = defaultGrade;
        c.excluded = false;
      }
    }
    renderScenarioList();
    renderLiveSummary();
  });

  // Scenario list delegation (grade change, exclude/include, delete)
  els.scenarioList.addEventListener('change', (e) => {
    const select = e.target.closest('[data-role="grade-select"]');
    if (!select) return;
    const course = state.scenarioCourses.find((c) => c.id === select.dataset.courseId);
    if (!course) return;
    course.expectedGrade = select.value;
    renderScenarioList();
    renderLiveSummary();
  });

  els.scenarioList.addEventListener('click', (e) => {
    const toggleBtn = e.target.closest('[data-role="toggle-course"]');
    if (toggleBtn) {
      const course = state.scenarioCourses.find((c) => c.id === toggleBtn.dataset.courseId);
      if (course) {
        course.excluded = !course.excluded;
        renderScenarioList();
        renderLiveSummary();
      }
      return;
    }

    const deleteBtn = e.target.closest('[data-role="delete-course"]');
    if (deleteBtn) {
      state.scenarioCourses = state.scenarioCourses.filter(
        (c) => c.id !== deleteBtn.dataset.courseId
      );
      renderScenarioList();
      renderLiveSummary();
    }
  });

  // Add custom scenario course
  els.addCourseForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = els.customCourseName.value.trim();
    const akts = Number(els.customCourseAkts.value.replace(',', '.'));
    const defaultGrade = getGradeSystem(state.gradeSystem).defaultGrade;
    const expectedGrade = els.customCourseGrade.value || defaultGrade;

    if (!name) {
      els.customCourseName.focus();
      return;
    }
    if (!Number.isFinite(akts) || akts <= 0 || akts > 30) {
      els.customCourseAkts.focus();
      return;
    }

    state.scenarioCourses.push({
      id: `custom-${state.customCounter++}`,
      code: '',
      name,
      akts,
      expectedGrade,
      excluded: false,
      isCustom: true,
    });

    els.customCourseName.value = '';
    els.customCourseAkts.value = '5';
    els.customCourseGrade.value = defaultGrade;

    renderScenarioList();
    renderLiveSummary();
  });

  // Target AGNO controls
  els.targetAgnoInput.addEventListener('input', () => {
    const raw = els.targetAgnoInput.value.replace(',', '.');
    const val = Number(raw);
    if (Number.isFinite(val)) {
      const clamped = Math.min(4, Math.max(0, val));
      state.targetAgno = clamped;
      els.targetAgnoRange.value = String(Math.max(1.5, clamped));
      renderTargetResult();
    }
  });

  els.targetAgnoRange.addEventListener('input', () => {
    const val = Number(els.targetAgnoRange.value);
    if (Number.isFinite(val)) {
      state.targetAgno = val;
      els.targetAgnoInput.value = val.toFixed(2);
      renderTargetResult();
    }
  });

  els.targetPresets.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-target]');
    if (!btn) return;
    const val = Number(btn.dataset.target);
    if (Number.isFinite(val)) {
      state.targetAgno = val;
      els.targetAgnoInput.value = val.toFixed(2);
      els.targetAgnoRange.value = String(val);
      renderTargetResult();
    }
  });

  els.targetResult.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-apply-grade]');
    if (!btn) return;
    applyGradeToAllActive(btn.dataset.applyGrade);
  });

  // Expand / Collapse all terms
  els.toggleAllTermsBtn.addEventListener('click', () => {
    state.allTermsExpanded = !state.allTermsExpanded;
    const detailsList = els.termsContainer.querySelectorAll('details.term-card');
    detailsList.forEach((d) => {
      d.open = state.allTermsExpanded;
    });
    els.toggleAllTermsBtn.textContent = state.allTermsExpanded
      ? 'Tümünü Daralt'
      : 'Tümünü Aç';
  });
}

renderGradeSystemControls(state.gradeSystem, true);
initEvents();
