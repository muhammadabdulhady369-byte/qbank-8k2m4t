'use strict';
/* ============================================================
   بنك الأسئلة · The Infinity Series — v1
   كل البيانات على الجهاز (localStorage). مفيش سيرفر.
   ============================================================ */

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const todayISO = () => new Date().toISOString().slice(0, 10);
const fmtDate = d => { try { return new Date(d).toLocaleDateString('ar-EG', { day: '2-digit', month: '2-digit', year: 'numeric' }); } catch (e) { return d; } };
const clone = o => JSON.parse(JSON.stringify(o));
const clampInt = (v, a, b) => { v = parseInt(v, 10); if (isNaN(v)) v = a; return Math.max(a, Math.min(b, v)); };
const isArabic = s => /[\u0600-\u06FF]/.test(s || '');

/* ---------- constants ---------- */
const LS = 'qbank.v1';

const GRADES = [
  { id: 'p1', ar: 'أولى ابتدائي' }, { id: 'p2', ar: 'تانية ابتدائي' }, { id: 'p3', ar: 'تالتة ابتدائي' },
  { id: 'p4', ar: 'رابعة ابتدائي' }, { id: 'p5', ar: 'خامسة ابتدائي' }, { id: 'p6', ar: 'ستة ابتدائي' },
  { id: 'm1', ar: 'أولى إعدادي' }, { id: 'm2', ar: 'تانية إعدادي' }, { id: 'm3', ar: 'تالتة إعدادي' },
  { id: 's1', ar: 'أولى ثانوي' }, { id: 's2', ar: 'تانية ثانوي' }, { id: 's3', ar: 'تالتة ثانوي' }
];
const GAR = id => (GRADES.find(g => g.id === id) || { ar: id }).ar;

/* نوع المدرسة: تصنيف كامل — لكل نوع مناهجه ومواصفاته لوحده */
const SCHOOLS = [
  { id: 'gov', ar: 'حكومي' }, { id: 'exp', ar: 'تجريبي' }, { id: 'lang', ar: 'لغات' }
];
const SAR = id => (SCHOOLS.find(s => s.id === id) || SCHOOLS[0]).ar;
const specKey = (school, grade) => (school || 'gov') + '|' + grade;

const TYPES = [
  { id: 'mcq_vocab', ar: 'اختيار مفردات', en: 'Choose the correct answer', kind: 'mcq' },
  { id: 'mcq_grammar', ar: 'اختيار قواعد', en: 'Choose the correct answer', kind: 'mcq' },
  { id: 'complete', ar: 'إكمال نص / صيغة الكلمة', en: 'Complete the text', kind: 'written' },
  { id: 'reorder', ar: 'إعادة ترتيب', en: 'Re-order the words', kind: 'written' },
  { id: 'punct', ar: 'ترقيم', en: 'Punctuate', kind: 'written' },
  { id: 'passage', ar: 'قطعة فهم', en: 'Read and answer', kind: 'written' },
  { id: 'story', ar: 'أسئلة قصة', en: 'Answer the questions', kind: 'written' },
  { id: 'rewrite', ar: 'إعادة صياغة', en: 'Rewrite as required', kind: 'written' },
  { id: 'translate', ar: 'ترجمة', en: 'Translate', kind: 'written' },
  { id: 'dialogue', ar: 'محادثة', en: 'Complete the dialogue', kind: 'written' },
  { id: 'essay', ar: 'موضوع تعبير', en: 'Write a paragraph about', kind: 'written' }
];
const T = id => TYPES.find(t => t.id === id) || (id === 'mcq' ? TYPES[0] : { id: id, ar: id, en: '', kind: 'written' });

/* افتراضي لكل صف — المستر بيعدّله من شاشة المولّد.
   أولى إعدادي مبني على تقسيم أوراقه: اختياري 5 + مكتوب 18 = 23. */
const DEFAULT_SPECS = {
  p1: [['mcq_vocab', 4, 1], ['mcq_grammar', 3, 1], ['complete', 1, 4], ['punct', 1, 4], ['reorder', 1, 4], ['passage', 1, 4], ['essay', 1, 4]],
  p2: [['mcq_vocab', 4, 1], ['mcq_grammar', 3, 1], ['complete', 1, 4], ['punct', 1, 4], ['reorder', 1, 4], ['passage', 1, 4], ['essay', 1, 4]],
  p3: [['mcq_vocab', 4, 1], ['mcq_grammar', 4, 1], ['complete', 1, 4], ['punct', 1, 4], ['reorder', 1, 4], ['passage', 1, 4], ['essay', 1, 4]],
  p4: [['mcq_vocab', 4, 1], ['mcq_grammar', 4, 1], ['complete', 1, 4], ['reorder', 1, 4], ['passage', 1, 4], ['story', 2, 1], ['essay', 1, 4]],
  p5: [['mcq_vocab', 4, 1], ['mcq_grammar', 4, 1], ['complete', 1, 4], ['reorder', 1, 4], ['passage', 1, 4], ['story', 2, 1], ['essay', 1, 4]],
  p6: [['mcq_vocab', 3, 1], ['mcq_grammar', 3, 1], ['complete', 1, 4], ['punct', 1, 4], ['reorder', 1, 4], ['passage', 1, 4], ['story', 2, 1], ['essay', 1, 4]],
  m1: [['mcq_vocab', 3, 1], ['mcq_grammar', 2, 1], ['complete', 1, 4], ['passage', 1, 4], ['story', 3, 1], ['rewrite', 4, 1], ['dialogue', 1, 3]],
  m2: [['mcq_vocab', 3, 1], ['mcq_grammar', 2, 1], ['complete', 1, 4], ['passage', 1, 4], ['story', 3, 1], ['rewrite', 4, 1], ['dialogue', 1, 3]],
  m3: [['mcq_vocab', 4, 1], ['mcq_grammar', 3, 1], ['complete', 1, 4], ['passage', 1, 4], ['story', 3, 1], ['rewrite', 4, 1], ['dialogue', 1, 3]],
  s1: [['mcq_vocab', 5, 1], ['mcq_grammar', 5, 1], ['rewrite', 4, 1], ['translate', 4, 1], ['passage', 1, 4], ['story', 2, 1], ['essay', 1, 6]],
  s2: [['mcq_vocab', 5, 1], ['mcq_grammar', 5, 1], ['rewrite', 4, 1], ['translate', 4, 1], ['passage', 1, 4], ['essay', 1, 6]],
  s3: [['mcq_vocab', 5, 1], ['mcq_grammar', 5, 1], ['rewrite', 4, 1], ['translate', 4, 1], ['passage', 1, 4], ['essay', 1, 6]]
};
const specOf = (grade, school) => {
  const k = specKey(school || (typeof UI !== 'undefined' && UI.school) || 'gov', grade);
  if (!DB.specs[k]) {
    const legacy = DB.specs[grade];              // مواصفات قديمة كانت بالصف بس
    const d = DEFAULT_SPECS[grade] || [];
    DB.specs[k] = legacy
      ? legacy.map(r => ({ t: r.t, n: r.n, m: r.m }))
      : d.map(r => ({ t: r[0], n: r[1], m: r[2] }));
  }
  return DB.specs[k];
};

/* ---------- storage ---------- */
let DB = loadDB();
function loadDB() {
  try {
    const raw = localStorage.getItem(LS);
    if (raw) {
      const d = JSON.parse(raw);
      if (d && d.v === 1) {
        d.questions = d.questions || []; d.exams = d.exams || []; d.specs = d.specs || {}; d.words = d.words || [];
        // ترحيل: كل البيانات القديمة بقت «حكومي»
        d.questions.forEach(q => { if (!q.school) q.school = 'gov'; });
        d.words.forEach(w => { if (!w.school) w.school = 'gov'; });
        Object.keys(d.specs).forEach(k => {
          if (k.indexOf('|') < 0) { const nk = 'gov|' + k; if (!d.specs[nk]) d.specs[nk] = d.specs[k]; }
        });
        return d;
      }
    }
  } catch (e) { console.warn('load failed', e); }
  return { v: 1, questions: [], exams: [], specs: {}, created: new Date().toISOString() };
}
let saveTimer = null;
function saveDB(now) {
  const write = () => {
    try { localStorage.setItem(LS, JSON.stringify(DB)); }
    catch (e) { toast('مساحة التخزين اتملّت — اعمل نسخة احتياطية'); }
    try { if (typeof queueSync === 'function') queueSync(); } catch (e) {}
  };
  if (now) { clearTimeout(saveTimer); write(); return; }
  clearTimeout(saveTimer);
  saveTimer = setTimeout(write, 250);
}

/* ---------- UI state ---------- */
const UI = {
  q: '', grade: '', type: '', unit: '', school: 'gov',
  limit: 40,
  parsed: [],            // نتيجة تحليل اللصق
  pasteMeta: { grade: '', unit: '', lesson: '', type: '' },
  specGrade: 'm1',
  selUnits: new Set(), selLessons: new Set(),
  paperOpts: { orientation: 'landscape', content: 'both', dictN: 20, dictDir: 'ar2en', layout: 'sample', written: 0 },
  bk: { grade: 'm1', units: new Set(), lessons: new Set(), types: new Set(), withKey: true, title: '' },
  booklet: null,
  paper: null,           // الورقة المولّدة
  keyOnly: false,
  editId: null
};

/* ---------- toast / sheet ---------- */
let toastTimer = null;
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2400);
}
function openSheet(html) { $('#sheet-body').innerHTML = html; $('#sheet').hidden = false; }
function closeSheet() { $('#sheet').hidden = true; $('#sheet-body').innerHTML = ''; }
document.addEventListener('click', e => {
  const bd = e.target.closest('[data-close]');
  if (bd) closeSheet();
  const act = e.target.closest('[data-act]');
  if (act) { e.preventDefault(); ACT(act.dataset.act, act.dataset, act); }
});

/* ---------- نوع المدرسة: شريط اختيار ---------- */
function schoolChips() {
  return `<div class="filters" style="margin-bottom:9px">
    ${SCHOOLS.map(sc => `<button class="chip" data-act="setschool" data-u="${sc.id}" aria-pressed="${UI.school === sc.id}">${sc.ar}</button>`).join('')}
  </div>`;
}

/* ---------- router ---------- */
const routes = {};
function go(hash) { location.hash = hash; }
function route() {
  const raw = (location.hash || '#bank').slice(1);
  const [name, qs] = raw.split('?');
  const params = new URLSearchParams(qs || '');
  const fn = routes[name] || routes.bank;
  $('#view').innerHTML = fn(params) || '';
  $$('#tabbar a').forEach(a => a.classList.toggle('on', a.dataset.tab === (name === 'paper' || name === 'key' ? 'gen' : name)));
  window.scrollTo(0, 0);
  if (routes['after_' + name]) routes['after_' + name](params);
}
window.addEventListener('hashchange', route);

/* ============================================================
   1) بنك الأسئلة
   ============================================================ */
routes.bank = () => {
  const total = DB.questions.length;
  const used = DB.questions.filter(q => q.uses && q.uses.length).length;
  const units = [...new Set(DB.questions.filter(q => (!UI.grade || q.grade === UI.grade) && (!q.school || q.school === UI.school)).map(q => q.unit).filter(Boolean))].sort();
  let list = DB.questions.slice().reverse().filter(q => {
    if (q.school && q.school !== UI.school) return false;
    if (UI.grade && q.grade !== UI.grade) return false;
    if (UI.type && q.type !== UI.type) return false;
    if (UI.unit && q.unit !== UI.unit) return false;
    if (UI.q) {
      const s = (q.text + ' ' + (q.choices || []).join(' ') + ' ' + (q.answer || '') + ' ' + (q.unit || '') + ' ' + (q.lesson || '')).toLowerCase();
      if (!s.includes(UI.q.toLowerCase())) return false;
    }
    return true;
  });
  const shown = list.slice(0, UI.limit);

  return `
  <div class="page-head">
    <div class="page-title">بنك الأسئلة</div>
    <div class="page-sub">${total} سؤال${total ? ' · ' + used + ' استُخدم في امتحان' : ''}${list.length !== total ? ' · ظاهر ' + list.length : ''}</div>
  </div>
  ${total === 0 ? emptyBank() : `
  ${schoolChips()}
  <div class="searchbar">
    <input id="f-q" value="${esc(UI.q)}" placeholder="دوّر بكلمة في السؤال…" autocomplete="off">
    <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>
  </div>
  <div class="frow" style="margin-bottom:9px">
    <div class="fld"><select id="f-grade">
      <option value="">كل الصفوف</option>
      ${GRADES.map(g => `<option value="${g.id}" ${UI.grade === g.id ? 'selected' : ''}>${g.ar}</option>`).join('')}
    </select></div>
    <div class="fld"><select id="f-type">
      <option value="">كل الأنواع</option>
      ${TYPES.map(t => `<option value="${t.id}" ${UI.type === t.id ? 'selected' : ''}>${t.ar}</option>`).join('')}
    </select></div>
  </div>
  ${units.length > 1 ? `<div class="filters">
    <button class="chip" data-act="unit" data-unit="" aria-pressed="${!UI.unit}">كل الوحدات</button>
    ${units.map(u => `<button class="chip" data-act="unit" data-unit="${esc(u)}" aria-pressed="${UI.unit === u}">${esc(u)}</button>`).join('')}
  </div>` : ''}
  <div id="qlist">${shown.map(qCard).join('') || '<div class="empty">مفيش أسئلة بالفلتر ده</div>'}</div>
  ${list.length > shown.length ? `<button class="btn btn-ghost btn-block" data-act="moreq">عرض المزيد (${list.length - shown.length} كمان)</button>` : ''}
  <div class="savenote">كل حاجة محفوظة على الجهاز ده بس</div>
  `}`;
};

function emptyBank() {
  return `
  <div class="hero" style="margin-top:6px">
    <h1>ابدأ ببنك الأسئلة</h1>
    <div class="sub">حطّ أسئلتك مرة واحدة، واطلب امتحان يطلعلك في دقيقة.</div>
    <div class="herobtns">
      <button class="herobtn" data-act="goto" data-to="#paste">لصق دفعة أسئلة</button>
      <button class="herobtn" data-act="goto" data-to="#add">سؤال واحد</button>
      <button class="herobtn" data-act="loaddemo">تحميل 12 سؤال تجربة</button>
    </div>
  </div>
  <div class="section"><span class="dot"></span><h2>إزاي بيشتغل</h2></div>
  <div class="card tight">
    <div class="kv"><span class="lbl">1</span><b>الصق قسم كامل من ملفك</b></div>
    <div class="kv"><span class="lbl">2</span><b>راجع الأسئلة اللي اتفصلت واحفظهم</b></div>
    <div class="kv"><span class="lbl">3</span><b>من المولّد اختار الصف وولّد الورقة</b></div>
    <div class="kv"><span class="lbl">4</span><b>صدّر PDF أو Word + مفتاح الإجابة</b></div>
  </div>`;
}

function qCard(q) {
  const t = T(q.type);
  const uses = (q.uses || []).length;
  return `
  <div class="qcard">
    <div class="qtop">
      <span class="qtype ${t.kind === 'written' ? 'wr' : ''}">${t.ar}</span>
      <span class="qunit">${esc(GAR(q.grade))}${q.unit ? ' · ' + esc(q.unit) : ''}${q.lesson ? ' · ' + esc(q.lesson) : ''}</span>
      <span class="quse">${uses ? 'استُخدم ' + uses + ' مرة' : 'جديد'}${q.marks ? ' · ' + q.marks + ' درجة' : ''}</span>
    </div>
    <div class="qtext ${isArabic(q.text) ? 'ar' : ''}">${esc(q.text)}</div>
    ${(q.choices && q.choices.length) ? `<div class="qopts">${q.choices.map((c, i) => `<span class="${q.answer && c.trim() === String(q.answer).trim() ? 'ok' : ''}">${'abcd'[i] || i + 1}) ${esc(c)}</span>`).join('')}</div>` : ''}
    <div class="qfoot">
      <button class="btn btn-ghost sm" data-act="edit" data-id="${q.id}">تعديل</button>
      <button class="btn btn-ghost sm" data-act="delq" data-id="${q.id}">حذف</button>
    </div>
  </div>`;
}

routes.after_bank = () => {
  const fq = $('#f-q');
  if (fq) {
    fq.addEventListener('input', () => {
      UI.q = fq.value; UI.limit = 40;
      route();
      const n = $('#f-q');
      if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); }
    });
  }
  const fg = $('#f-grade'); if (fg) fg.addEventListener('change', () => { UI.grade = fg.value; UI.unit = ''; UI.limit = 40; route(); });
  const ft = $('#f-type'); if (ft) ft.addEventListener('change', () => { UI.type = ft.value; UI.limit = 40; route(); });
};

/* ============================================================
   2) إضافة / تعديل سؤال
   ============================================================ */
const unitList = grade => [...new Set(DB.questions.filter(q => !grade || q.grade === grade).map(q => q.unit).filter(Boolean))].sort();
const lessonList = grade => [...new Set(DB.questions.filter(q => !grade || q.grade === grade).map(q => q.lesson).filter(Boolean))].sort();

routes.add = params => {
  const id = params.get('id');
  const q = id ? DB.questions.find(x => x.id === id) : null;
  const grade = q ? q.grade : (UI.grade || 'm1');
  const type = q ? q.type : 'mcq_vocab';
  const t = T(type);
  const choices = (q && q.choices && q.choices.length) ? q.choices : ['', '', '', ''];
  return `
  <div class="page-head">
    <div class="page-title">${q ? 'تعديل سؤال' : 'سؤال جديد'}</div>
    <div class="page-sub">${q ? 'التعديل بيحفظ مكانه في البنك' : 'سؤال واحد بالإيد'}</div>
  </div>
  <div class="fgrid">
    <div class="frow">
      <div class="fld"><label>الصف</label>
        <select id="a-grade">${GRADES.map(g => `<option value="${g.id}" ${grade === g.id ? 'selected' : ''}>${g.ar}</option>`).join('')}</select>
      </div>
      <div class="fld"><label>الوحدة</label>
        <input id="a-unit" list="unitlist" value="${esc(q ? q.unit : '')}" placeholder="Unit 3">
        <datalist id="unitlist">${unitList(grade).map(u => `<option value="${esc(u)}">`).join('')}</datalist>
      </div>
    </div>
    <div class="fld"><label>الدرس / Lesson</label>
      <input id="a-lesson" list="lessonlist" value="${esc(q ? (q.lesson || '') : '')}" placeholder="Lesson 2 — Water">
      <datalist id="lessonlist">${lessonList(grade).map(u => `<option value="${esc(u)}">`).join('')}</datalist>
    </div>
    <div class="fld"><label>نوع السؤال</label>
      <select id="a-type">${TYPES.map(x => `<option value="${x.id}" ${type === x.id ? 'selected' : ''}>${x.ar}</option>`).join('')}</select>
    </div>
    <div class="fld ltr"><label>نص السؤال</label>
      <textarea id="a-text" placeholder="Choose the correct answer: …">${esc(q ? q.text : '')}</textarea>
      <div class="hint">اكتب الاختيارات في الخانات تحت لو السؤال اختياري</div>
    </div>
    <div class="fld" id="choices-wrap" ${t.kind === 'mcq' ? '' : 'hidden'}>
      <label>الاختيارات — علّم على الصح</label>
      <div class="choices">
        ${choices.map((c, i) => `<div class="choice">
          <input type="radio" name="ans" value="${i}" ${q && q.answer && String(q.answer).trim() === String(c).trim() && c ? 'checked' : ''} title="الإجابة الصح">
          <span class="lt">${'abcd'[i]}</span>
          <input class="ch-in" data-i="${i}" value="${esc(c)}" placeholder="الاختيار ${'abcd'[i]}">
        </div>`).join('')}
      </div>
    </div>
    <div class="fld ltr"><label>الإجابة الصح / مفتاح التصحيح</label>
      <input id="a-answer" value="${esc(q ? q.answer : '')}" placeholder="الإجابة الصح">
    </div>
    <div class="frow">
      <div class="fld"><label>الدرجة</label><input id="a-marks" type="number" min="0.5" step="0.5" value="${q ? q.marks : 1}"></div>
      <div class="fld"><label>النوع</label>
        <label class="switch"><input type="checkbox" id="a-open" ${q && q.open ? 'checked' : ''}> إجابة مفتوحة</label>
      </div>
    </div>
    <div class="rowbtns">
      <button class="btn bigbtn" data-act="saveq" data-id="${q ? q.id : ''}">${q ? 'حفظ التعديل' : 'حفظ السؤال'}</button>
      ${q ? '' : '<button class="btn btn-ghost" data-act="saveq" data-again="1" style="flex:0 0 auto">حفظ وواحد جديد</button>'}
    </div>
  </div>`;
};

routes.after_add = () => {
  const ts = $('#a-type');
  const sync = () => {
    const mcq = T(ts.value).kind === 'mcq';
    $('#choices-wrap').hidden = !mcq;
  };
  ts.addEventListener('change', sync);
  // اختيار الصح يملا خانة الإجابة
  $$('input[name=ans]').forEach(r => r.addEventListener('change', () => {
    const i = +r.value; const v = $(`.ch-in[data-i="${i}"]`).value.trim();
    if (v) $('#a-answer').value = v;
  }));
};

function readQForm() {
  const grade = $('#a-grade').value;
  const type = $('#a-type').value;
  const t = T(type);
  const text = $('#a-text').value.trim();
  let choices = [];
  if (t.kind === 'mcq') choices = $$('.ch-in').map(i => i.value.trim()).filter(Boolean);
  const open = $('#a-open').checked;
  let answer = $('#a-answer').value.trim();
  if (t.kind === 'mcq') {
    const r = $('input[name=ans]:checked');
    if (r) answer = $$('.ch-in')[+r.value].value.trim() || answer;
  }
  return { grade, type, text, choices, answer, open, marks: parseFloat($('#a-marks').value) || 1, unit: $('#a-unit').value.trim(), lesson: $('#a-lesson').value.trim() };
}

/* ============================================================
   ACT — كل الأفعال من ضغطة واحدة
   ============================================================ */
function ACT(act, d, el) {
  switch (act) {
    case 'goto': go(d.to); break;

    case 'unit': UI.unit = d.unit || ''; UI.limit = 40; route(); break;
    case 'moreq': UI.limit += 40; route(); break;

    case 'edit': go('#add?id=' + d.id); break;

    case 'delq': {
      const q = DB.questions.find(x => x.id === d.id); if (!q) break;
      openSheet(`<div class="sheet-grab"></div><h3>حذف السؤال؟</h3>
        <div class="sheet-hint">هيتشال من البنك خالص. الأسئلة اللي استُخدمت في امتحانات قبل كده مش هتتأثر.</div>
        <div class="msgbox" style="max-height:22vh">${esc(q.text.slice(0, 300))}</div>
        <div class="sheet-actions">
          <button class="btn btn-ghost" data-close="1">إلغاء</button>
          <button class="btn" style="background:#8a3a32;border-color:#8a3a32" data-act="delq2" data-id="${q.id}">احذف</button>
        </div>`);
      break;
    }
    case 'delq2': {
      DB.questions = DB.questions.filter(x => x.id !== d.id);
      saveDB(true); closeSheet(); toast('اتحذف'); route(); break;
    }

    case 'saveq': {
      const v = readQForm();
      if (!v.text) { toast('اكتب نص السؤال'); break; }
      if (d.id) {
        const q = DB.questions.find(x => x.id === d.id);
        Object.assign(q, v);
        toast('اتحفظ التعديل');
      } else {
        DB.questions.push(Object.assign({ id: uid('q_'), created: new Date().toISOString(), uses: [], school: UI.school || 'gov' }, v));
        toast('اتحفظ السؤال');
        UI.grade = v.grade;
      }
      saveDB(true);
      if (d.again) {
        $('#a-text').value = ''; $('#a-answer').value = '';
        $$('.ch-in').forEach(i => i.value = '');
        $$('input[name=ans]').forEach(r => r.checked = false);
        $('#a-text').focus();
      } else { go('#bank'); }
      break;
    }

    case 'loaddemo': {
      const demo = demoQuestions();
      DB.questions.push(...demo);
      saveDB(true); UI.grade = 'm1'; toast('اتحمّلوا ' + demo.length + ' سؤال تجربة'); go('#bank'); break;
    }

    case 'clearall': {
      openSheet(`<div class="sheet-grab"></div><h3>مسح كل البيانات؟</h3>
        <div class="sheet-hint">ده بيمسح ${DB.questions.length} سؤال و${DB.exams.length} امتحان من الجهاز. لو محتاج تحتفظ بيهم، اعمل نسخة احتياطية الأول من «المزيد».</div>
        <div class="sheet-actions"><button class="btn btn-ghost" data-close="1">إلغاء</button>
        <button class="btn" style="background:#8a3a32;border-color:#8a3a32" data-act="clearall2">امسح</button></div>`);
      break;
    }
    case 'clearall2': { DB = { v: 1, questions: [], exams: [], specs: {}, words: [] }; saveDB(true); closeSheet(); route(); toast('اتمسح كله'); break; }
  }
}

/* أسئلة تجربة (مش من ملفات المستر — للعرض بس) */
function demoQuestions() {
  const mk = (type, unit, lesson, text, choices, answer, marks, open) => ({ id: uid('q_'), grade: 'm1', school: 'gov', unit, lesson, type, text, choices: choices || [], answer, marks: marks || 1, open: !!open, created: new Date().toISOString(), uses: [] });
  return [
    mk('mcq_vocab', 'Unit 1', 'Lesson 1', 'Choose the correct answer: My brother is very ……… ; he always helps people.', ['generous', 'mean', 'lazy', 'silent'], 'generous', 1),
    mk('mcq_vocab', 'Unit 1', 'Lesson 2', 'Choose the correct answer: We should ……… water instead of wasting it.', ['save', 'spend', 'throw', 'waste'], 'save', 1),
    mk('mcq_vocab', 'Unit 2', 'Lesson 1', 'Choose the correct answer: The film was so ……… that I fell asleep.', ['boring', 'exciting', 'funny', 'short'], 'boring', 1),
    mk('mcq_grammar', 'Unit 1', 'Lesson 1', 'Choose the correct answer: She ……… to school every day.', ['goes', 'go', 'going', 'gone'], 'goes', 1),
    mk('mcq_grammar', 'Unit 2', 'Lesson 2', 'Choose the correct answer: I have lived here ……… 2019.', ['since', 'for', 'from', 'ago'], 'since', 1),
    mk('complete', 'Unit 1', 'Lesson 2', 'Complete the text with the correct form of the words in brackets:\n\nMy name is Ali. I (1) ……… (be) a student at a preparatory school. Last year I (2) ……… (join) the school football team. Now I (3) ……… (practise) every day after school. I hope I (4) ……… (become) a famous player one day.', [], '1) am  2) joined  3) practise  4) will become', 4),
    mk('passage', 'Unit 2', 'Lesson 1', 'Read the passage and answer the questions:\n\nWater is the most important thing on Earth. We use it for drinking, cooking and washing. But clean water is not available everywhere. Many people walk for hours to find it. We can help by turning off the tap while brushing our teeth and by fixing broken pipes.\n\n1. Why is water important?\n2. How can we save water at home?', [], '1) We use it for drinking, cooking and washing.  2) By turning off the tap and fixing broken pipes.', 4, true),
    mk('story', 'Unit 3', 'Lesson 1', 'Answer the following questions:\n\n1. Why did the narrator feel worried at the beginning of the story?', [], 'Because he had lost his notebook.', 1, true),
    mk('story', 'Unit 3', 'Lesson 1', 'Answer the following questions:\n\n2. What did Sara decide to do at the end?', [], 'She decided to tell the truth.', 1, true),
    mk('rewrite', 'Unit 1', 'Lesson 1', 'Rewrite using the word in brackets: He started playing tennis three years ago. (for)', [], 'He has played tennis for three years.', 1, true),
    mk('rewrite', 'Unit 2', 'Lesson 2', 'Rewrite using the word in brackets: "I will visit my uncle tomorrow," said Ali. (that)', [], 'Ali said that he would visit his uncle the next day.', 1, true),
    mk('dialogue', 'Unit 2', 'Lesson 2', 'Complete the dialogue:\n\nSara: What are you going to do at the weekend?\nOmar: (1) ………………………………\nSara: (2) ………………………………\nOmar: I usually play football with my friends.\nSara: (3) ………………………………', [], '1) I am going to visit my grandmother.  2) What do you usually do?  3) That sounds great.', 3)
  ];
}

/* ============================================================
   3) لصق دفعة أسئلة + التحليل
   ============================================================ */
routes.paste = () => {
  const n = UI.parsed.length;
  return `
  <div class="page-head">
    <div class="page-title">لصق دفعة أسئلة</div>
    <div class="page-sub">الصق قسم كامل من ملفك، والتطبيق يفصله لأسئلة</div>
  </div>
  ${n ? '' : `
  <div class="card tight" style="margin-bottom:11px">
    <div class="rowbtns">
      <button class="btn sm" id="p-file-btn">ارفع ملف Word أو PDF</button>
      <span class="tiny" id="p-file-status" style="color:#71766b;align-self:center">.docx · .pdf · .txt</span>
    </div>
    <input type="file" id="p-file" accept=".docx,.pdf,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain" hidden>
    <div class="hint" style="margin-top:7px">الملف بيتقرأ على الجهاز — مفيش حاجة بتترفع لأي سيرفر. بعد القراءة تقدر تعدّل النص قبل الفصل.</div>
  </div>
  <div class="frow" style="margin-bottom:9px">
    <div class="fld"><label>الصف</label>
      <select id="p-grade">${GRADES.map(g => `<option value="${g.id}" ${UI.pasteMeta.grade === g.id ? 'selected' : ''}>${g.ar}</option>`).join('')}</select>
    </div>
    <div class="fld"><label>الوحدة</label><input id="p-unit" value="${esc(UI.pasteMeta.unit || '')}" placeholder="Unit 2"></div>
  </div>
  <div class="fld" style="margin-bottom:9px"><label>الدرس / Lesson</label><input id="p-lesson" value="${esc(UI.pasteMeta.lesson || '')}" placeholder="Lesson 3 — Healthy Food"></div>
  <div class="fld"><label>النوع الافتراضي (لو مفيش عنوان قسم في النص)</label>
    <select id="p-type">${TYPES.map(t => `<option value="${t.id}" ${UI.pasteMeta.type === t.id ? 'selected' : ''}>${t.ar}</option>`).join('')}</select>
  </div>
  <div class="fld ltr"><label>النص الملصوق</label>
    <textarea id="p-text" class="pastebox" placeholder="Choose the correct answer:
1. My brother is very ……… ; he always helps people.
a) generous   b) mean   c) lazy   d) silent
2. …"></textarea>
    <div class="hint">بيفهم: أرقام الأسئلة (1. / 1))، الاختيارات (a) b) c) d))، وعناوين الأقسام زي Choose the correct answer / Rewrite / Read and answer.</div>
  </div>
  <button class="btn btn-block bigbtn" data-act="parse">فصل الأسئلة</button>
  `}
  ${n ? reviewHTML() : ''}
  `;
};

function reviewHTML() {
  const mcq = UI.parsed.filter(p => T(p.type).kind === 'mcq').length;
  const noAns = UI.parsed.filter(p => !p.answer).length;
  return `
  <div class="pstat">
    <div class="p"><b>${UI.parsed.length}</b><small>سؤال اتفصل</small></div>
    <div class="p"><b>${mcq}</b><small>اختياري</small></div>
    <div class="p"><b>${UI.parsed.length - mcq}</b><small>مكتوب</small></div>
    <div class="p"><b style="color:${noAns ? '#8a3a32' : '#1e4d42'}">${noAns}</b><small>من غير إجابة</small></div>
  </div>
  <div class="frow" style="margin-bottom:9px">
    <div class="fld"><label>الصف لكل الأسئلة</label>
      <select id="p-grade-all">${GRADES.map(g => `<option value="${g.id}" ${UI.pasteMeta.grade === g.id ? 'selected' : ''}>${g.ar}</option>`).join('')}</select>
    </div>
    <div class="fld"><label>الوحدة لكل الأسئلة</label><input id="p-unit-all" value="${esc(UI.pasteMeta.unit || '')}"></div>
  </div>
  <div class="fld" style="margin-bottom:9px"><label>الدرس لكل الأسئلة</label><input id="p-lesson-all" value="${esc(UI.pasteMeta.lesson || '')}"></div>
  <div class="sechead"><h2>راجع قبل الحفظ</h2>
    <button class="mini-btn" data-act="resetparsed" style="margin-inline-start:auto">لصق/ملف جديد</button>
  </div>
  <div id="rlist">
    ${UI.parsed.map((p, i) => rvCard(p, i)).join('')}
  </div>
  <button class="btn btn-block bigbtn" data-act="saveparsed" style="margin-top:6px">احفظ ${UI.parsed.length} سؤال في البنك</button>
  <div class="savenote">الحفظ بيضيفهم للبنك مرة واحدة</div>`;
}

function rvCard(p, i) {
  const t = T(p.type);
  const rows = Math.min(12, Math.max(3, Math.ceil((p.text || '').length / 60) + (p.text || '').split('\n').length));
  return `
  <div class="rv ${!p.text ? 'bad' : ''}" data-i="${i}">
    <div class="rvtop">
      <span class="rvnum">${i + 1}</span>
      <select class="rv-type" data-i="${i}">
        ${TYPES.map(x => `<option value="${x.id}" ${p.type === x.id ? 'selected' : ''}>${x.ar}</option>`).join('')}
      </select>
      <span class="rvacts">
        <button class="mini-btn" data-act="mergenext" data-i="${i}" title="دمج مع اللي بعده">دمج ↓</button>
        <button class="mini-btn" data-act="splitq" data-i="${i}" title="قسّم عند الأسطر الفاضية">قسّم</button>
        <button class="mini-btn del" data-act="delparsed" data-i="${i}">حذف</button>
      </span>
    </div>
    <textarea class="rv-text" data-i="${i}" rows="${rows}">${esc(p.text)}</textarea>
    ${t.kind === 'mcq' ? `<div class="choices" style="margin-top:6px">
      ${[0, 1, 2, 3].map(k => `<div class="choice">
        <span class="lt">${'abcd'[k]}</span>
        <input class="rv-ch" data-i="${i}" data-k="${k}" value="${esc((p.choices || [])[k] || '')}" placeholder="اختيار ${'abcd'[k]}">
      </div>`).join('')}
    </div>` : ''}
    <div class="rowline">
      <input class="rv-unit" data-i="${i}" value="${esc(p.unit || '')}" placeholder="الوحدة" style="max-width:110px">
      <input class="rv-lesson" data-i="${i}" value="${esc(p.lesson || '')}" placeholder="الدرس">
    </div>
    <div class="rowline">
      <input class="rv-ans" data-i="${i}" value="${esc(p.answer || '')}" placeholder="الإجابة الصح / مفتاح التصحيح" style="direction:ltr;text-align:left">
      <input class="rv-marks" data-i="${i}" type="number" min="0.5" step="0.5" value="${p.marks || 1}" style="width:64px;flex:0 0 auto;text-align:center" title="الدرجة">
    </div>
  </div>`;
}

routes.after_paste = () => {
  wireImport();
  const save = $('#p-grade'); if (save) save.addEventListener('change', () => { UI.pasteMeta.grade = save.value; });
  const un = $('#p-unit'); if (un) un.addEventListener('input', () => { UI.pasteMeta.unit = un.value; });
  const ls = $('#p-lesson'); if (ls) ls.addEventListener('input', () => { UI.pasteMeta.lesson = ls.value; });
  const ty = $('#p-type'); if (ty) ty.addEventListener('change', () => { UI.pasteMeta.type = ty.value; });

  const ga = $('#p-grade-all');
  if (ga) ga.addEventListener('change', () => {
    UI.pasteMeta.grade = ga.value; UI.parsed.forEach(p => p.grade = ga.value); toast('الصف اتغيّر لكل الأسئلة');
  });
  const ua = $('#p-unit-all');
  if (ua) ua.addEventListener('input', () => { UI.pasteMeta.unit = ua.value; UI.parsed.forEach(p => p.unit = ua.value); });
  const la = $('#p-lesson-all');
  if (la) la.addEventListener('input', () => { UI.pasteMeta.lesson = la.value; UI.parsed.forEach(p => p.lesson = la.value); });

  // edits write straight back into UI.parsed
  $$('.rv-text').forEach(el => el.addEventListener('input', () => { UI.parsed[+el.dataset.i].text = el.value; }));
  $$('.rv-ch').forEach(el => el.addEventListener('input', () => {
    const p = UI.parsed[+el.dataset.i]; p.choices = p.choices || ['', '', '', '']; p.choices[+el.dataset.k] = el.value;
  }));
  $$('.rv-ans').forEach(el => el.addEventListener('input', () => { UI.parsed[+el.dataset.i].answer = el.value; }));
  $$('.rv-unit').forEach(el => el.addEventListener('input', () => { UI.parsed[+el.dataset.i].unit = el.value; }));
  $$('.rv-lesson').forEach(el => el.addEventListener('input', () => { UI.parsed[+el.dataset.i].lesson = el.value; }));
  $$('.rv-marks').forEach(el => el.addEventListener('input', () => { UI.parsed[+el.dataset.i].marks = parseFloat(el.value) || 1; }));
  $$('.rv-type').forEach(el => el.addEventListener('change', () => {
    const p = UI.parsed[+el.dataset.i];
    p.type = el.value;
    if (T(p.type).kind === 'mcq' && (!p.choices || !p.choices.length)) p.choices = ['', '', '', ''];
    if (T(p.type).kind === 'written') p.choices = [];
    p.marks = autoMarks(p);
    route();
  }));
};

/* ---------- التحليل ---------- */
const ARD = { '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4', '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9', '۰': '0', '۱': '1', '۲': '2', '۳': '3', '۴': '4', '۵': '5', '۶': '6', '۷': '7', '۸': '8', '۹': '9' };
function normPaste(s) {
  return String(s || '')
    .replace(/[\u0660-\u0669\u06F0-\u06F9]/g, c => ARD[c] || c)
    .replace(/\u00A0/g, ' ')
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]+$/gm, '')
    .replace(/\n{3,}/g, '\n\n');
}

const HEAD_RULES = [
  [/\b(re-?order|rearrange|put the words in order|unscramble)\b|إعادة\s*الترتيب|رتب/i, 'reorder'],
  [/\bpunctuat/i, 'punct'],
  [/\b(rewrite|re-?write|rephrase)\b|أعد\s*الصياغة|اعد\s*الصياغة|إعادة\s*الصياغة/i, 'rewrite'],
  [/\btranslat|ترجم|الترجمة/i, 'translate'],
  [/\bdialogue\b|\bconversation\b|الحوار|المحادثة/i, 'dialogue'],
  [/\b(read (the|and)|comprehension|passage)\b|القطعة|اقرأ|الفهم/i, 'passage'],
  [/\b(complete the text|correct form|word form|brackets|complete the sentences)\b|أكمل\s*النص|اكمل\s*النص|صيغة\s*الكلمة/i, 'complete'],
  [/\b(write a? ?(paragraph|composition|essay)|paragraph about|writing)\b|البراجراف|التعبير|موضوع\s*تعبير|اكتب\s*موضوع/i, 'essay'],
  [/\b(answer the|answer these|story|questions about the story)\b|القصة|أجب|اجب/i, 'story'],
  [/\bchoose\b|\bmultiple choice\b|اختر|اختار/i, 'mcq']
];
function headerType(line) {
  const s = line.trim();
  if (!s || s.length > 160) return null;
  if (/^\s*\d{1,3}\s*[\.\)]/.test(s)) return null;   // ده سؤال مش عنوان
  for (const [re, t] of HEAD_RULES) {
    if (re.test(s)) {
      if (t === 'mcq') return /grammar|قواعد/i.test(s) ? 'mcq_grammar' : 'mcq_vocab';
      return t;
    }
  }
  return null;
}

const NUM_RE = /^\s*(\d{1,3})\s*[\.\)\-–—]\s+/;
const CH_RE = /(?:^|[\s\t])\(?([a-dA-D])[\.\)]\s+/g;

function splitChoices(block) {
  // markers a) b) c) d) — سواء في سطر واحد أو كل واحد في سطر
  const marks = [];
  let m; CH_RE.lastIndex = 0;
  const flat = block.replace(/\n/g, ' ');
  while ((m = CH_RE.exec(flat)) !== null) {
    marks.push({ letter: m[1].toLowerCase(), start: m.index, end: m.index + m[0].length });
  }
  if (marks.length < 2) return null;
  // لازم يبدأ من a وبعدين b
  const first = marks[0];
  if (first.letter !== 'a') return null;
  const ordered = [first];
  for (let i = 1; i < marks.length; i++) {
    if (marks[i].letter === 'abcd'[ordered.length]) ordered.push(marks[i]);
    if (ordered.length === 4) break;
  }
  if (ordered.length < 2) return null;
  const stem = flat.slice(0, ordered[0].start).trim();
  const choices = ordered.map((mk, i) => {
    const end = i + 1 < ordered.length ? ordered[i + 1].start : flat.length;
    return flat.slice(mk.end, end).trim().replace(/\s+/g, ' ');
  });
  return { stem, choices };
}

function autoMarks(p) {
  const t = T(p.type);
  if (t.kind === 'mcq') return 1;
  if (p.type === 'passage') return 4;
  if (p.type === 'essay') return 4;
  const blanks = (p.text.match(/\(\s*\d{1,2}\s*\)/g) || []).length;
  if (p.type === 'complete' || p.type === 'dialogue') return Math.max(1, blanks || 3);
  return 1;
}

function parseBulk(raw, def) {
  const text = normPaste(raw);
  const lines = text.split('\n');
  const out = [];
  let curType = def.type || 'mcq_vocab';
  let sectionLines = [];       // محتوى القسم الحالي (للأنواع غير المقسمة)
  let blocks = [];             // بلوكات الأسئلة (للأنواع المقسمة)
  let cur = null;
  let sectionInstruction = '';

  const flushCur = () => { if (cur) { blocks.push(cur); cur = null; } };
  const flushSection = () => {
    flushCur();
    const t = T(curType);
    const body = sectionLines.join('\n').trim();
    if (body) {
      if (t.kind === 'written' && ['complete', 'passage', 'dialogue', 'essay'].includes(curType)) {
        // القسم كله سؤال واحد
        out.push(makeParsed({ type: curType, text: body }));
      } else if (blocks.length) {
        blocks.forEach(b => out.push(makeParsed({ type: curType, text: (sectionInstruction ? '' : '') + b.text })));
      } else {
        out.push(makeParsed({ type: curType, text: body }));
      }
    } else if (blocks.length) {
      blocks.forEach(b => out.push(makeParsed({ type: curType, text: b.text })));
    }
    blocks = []; sectionLines = []; sectionInstruction = '';
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const ht = headerType(line);
    if (ht) {
      flushSection();
      curType = ht;
      sectionInstruction = line.trim();
      continue;
    }
    const nm = line.match(NUM_RE);
    if (nm) {
      const t = T(curType);
      const nosplit = ['complete', 'passage', 'dialogue', 'essay'].includes(curType);
      if (nosplit) {
        sectionLines.push(line);
        continue;
      }
      flushCur();
      cur = { text: line.replace(NUM_RE, '').trim() };
      continue;
    }
    if (cur) cur.text += '\n' + line;
    else sectionLines.push(line);
  }
  flushSection();

  // فصل الاختيارات + الإجابة
  return out.map(p => {
    if (T(p.type).kind === 'mcq') {
      const sp = splitChoices(p.text);
      if (sp) { p.text = sp.stem; p.choices = sp.choices; }
      else p.choices = [];
    }
    // إجابة مكتوبة في النص
    const am = p.text.match(/(?:^|\n)\s*(?:answer|ans|key|الإجابة|الاجابة|مفتاح)\s*[:\-]\s*([^\n]+)/i);
    if (am) { p.answer = am[1].trim(); p.text = p.text.replace(am[0], '').trim(); }
    p.marks = autoMarks(p);
    p.open = T(p.type).kind === 'written';
    return p;
  }).filter(p => p.text && p.text.trim().length > 1);
}

function makeParsed(o) {
  return {
    id: uid('p_'),
    grade: UI.pasteMeta.grade || 'm1',
    unit: UI.pasteMeta.unit || '',
    lesson: UI.pasteMeta.lesson || '',
    type: o.type,
    text: (o.text || '').trim(),
    choices: o.choices || [],
    answer: o.answer || '',
    marks: o.marks || 1,
    open: T(o.type).kind === 'written'
  };
}

/* أفعال شاشة اللصق */
const ACT2 = {
  parse() {
    const raw = $('#p-text').value;
    if (!raw.trim()) { toast('الصق النص الأول'); return; }
    UI.pasteMeta.grade = $('#p-grade').value;
    UI.pasteMeta.unit = $('#p-unit').value.trim();
    UI.pasteMeta.type = $('#p-type').value;
    const res = parseBulk(raw, UI.pasteMeta);
    if (!res.length) { toast('مش لاقي أسئلة — شوف النوع الافتراضي'); return; }
    UI.parsed = res;
    toast('اتفصلوا ' + res.length + ' سؤال');
    route();
  },
  delparsed(d) { UI.parsed.splice(+d.i, 1); route(); },
  resetparsed() { UI.parsed = []; route(); },
  mergenext(d) {
    const i = +d.i; if (i >= UI.parsed.length - 1) return;
    const a = UI.parsed[i], b = UI.parsed[i + 1];
    a.text = (a.text + '\n' + b.text).trim();
    a.choices = (a.choices || []).concat(b.choices || []);
    if (!a.answer && b.answer) a.answer = b.answer;
    UI.parsed.splice(i + 1, 1); route();
  },
  splitq(d) {
    const i = +d.i, p = UI.parsed[i];
    const parts = p.text.split(/\n\s*\n/).map(s => s.trim()).filter(Boolean);
    if (parts.length < 2) { toast('مفيش أسطر فاضية تقسّمها'); return; }
    const newOnes = parts.map(t => Object.assign(clone(p), { id: uid('p_'), text: t, choices: [], answer: '' }));
    UI.parsed.splice(i, 1, ...newOnes); route();
  },
  saveparsed() {
    if (!UI.parsed.length) return;
    const g = $('#p-grade-all').value;
    const u = $('#p-unit-all').value.trim();
    UI.parsed.forEach(p => {
      DB.questions.push({
        id: uid('q_'), grade: g, school: UI.school || 'gov', unit: u || p.unit || '', lesson: p.lesson || '', type: p.type, text: p.text,
        choices: p.choices || [], answer: p.answer || '', open: !!p.open, marks: p.marks || 1,
        created: new Date().toISOString(), uses: []
      });
    });
    saveDB(true);
    const n = UI.parsed.length;
    UI.parsed = []; UI.grade = g;
    toast('اتحفظوا ' + n + ' سؤال');
    go('#bank');
  }
};
const _ACT_old = ACT;
ACT = function (act, d, el) {   // eslint-disable-line
  if (ACT2[act]) return ACT2[act](d, el);
  return _ACT_old(act, d, el);
};

/* ============================================================
   4) مولّد الامتحان
   ============================================================ */
routes.gen = () => {
  const g = UI.specGrade;
  const spec = specOf(g);
  const sc = UI.school || 'gov';
  const inG = x => x.grade === g && (!x.school || x.school === sc);
  const pool0 = DB.questions.filter(inG).concat((DB.words || []).filter(inG));
  const allUnits = [...new Set(pool0.map(q => q.unit).filter(Boolean))].sort();
  const allLessons = [...new Set(pool0.map(q => q.lesson).filter(Boolean))].sort();
  // لو الوحدة/الدرس اتشالوا من الصف، ننضّف الاختيار
  [...UI.selUnits].forEach(u => { if (!allUnits.includes(u)) UI.selUnits.delete(u); });
  [...UI.selLessons].forEach(l => { if (!allLessons.includes(l)) UI.selLessons.delete(l); });

  const inScope = q => q.grade === g
    && (!UI.selUnits.size || UI.selUnits.has(q.unit))
    && (!UI.selLessons.size || UI.selLessons.has(q.lesson));
  const pool = DB.questions.filter(inScope);
  const avail = id => pool.filter(q => q.type === id).length;
  const totalQ = spec.reduce((a, s) => a + (+s.n || 0), 0);
  const totalM = spec.reduce((a, s) => a + (+s.n || 0) * (+s.m || 0), 0);
  const missing = spec.filter(s => (+s.n || 0) > 0 && avail(s.t) < (+s.n || 0));
  const scopeTxt = (!UI.selUnits.size && !UI.selLessons.size) ? 'كل المنهج'
    : (UI.selUnits.size ? UI.selUnits.size + ' وحدة' : '') + (UI.selUnits.size && UI.selLessons.size ? ' · ' : '') + (UI.selLessons.size ? UI.selLessons.size + ' درس' : '');

  return `
  <div class="page-head">
    <div class="page-title">مولّد الامتحان</div>
    <div class="page-sub">اختار الصف والوحدات، ظبّط عدد الأسئلة، واطلع الورقة</div>
  </div>
  <div class="fld" style="margin-bottom:10px"><label>الصف</label>
    ${schoolChips()}
    <select id="g-grade">${GRADES.map(x => `<option value="${x.id}" ${g === x.id ? 'selected' : ''}>${x.ar}</option>`).join('')}</select>
  </div>

  ${allUnits.length ? `<div class="sechead"><h2>الوحدات</h2><span class="c">${pool.length} سؤال في النطاق</span></div>
  <div class="filters">
    <button class="chip" data-act="gunit" data-u="" aria-pressed="${!UI.selUnits.size}">كل المنهج</button>
    ${allUnits.map(u => `<button class="chip" data-act="gunit" data-u="${esc(u)}" aria-pressed="${UI.selUnits.has(u)}">${esc(u)}</button>`).join('')}
  </div>` : ''}

  ${allLessons.length ? `<div class="sechead"><h2>الدروس</h2><span class="c">${allLessons.length}</span></div>
  <div class="filters">
    <button class="chip" data-act="glesson" data-u="" aria-pressed="${!UI.selLessons.size}">كل الدروس</button>
    ${allLessons.map(u => `<button class="chip" data-act="glesson" data-u="${esc(u)}" aria-pressed="${UI.selLessons.has(u)}">${esc(u)}</button>`).join('')}
  </div>` : '<div class="noteline">ضيف «الدرس» للأسئلة عشان تقدر تسحب من درس معيّن.</div>'}

  <div class="sechead"><h2>مواصفات الورقة</h2><span class="c">${scopeTxt}</span></div>
  <div class="spec">
    <div class="sh"><div>القسم</div><div style="text-align:center">عدد</div><div style="text-align:center">درجة</div><div></div></div>
    ${spec.map((s, i) => {
      const t = T(s.t); const a = avail(s.t);
      return `<div class="sr" data-row="${i}">
        <div class="nm">${t.ar}<small>${t.en}</small></div>
        <input type="number" min="0" step="1" value="${s.n}" data-i="${i}" data-k="n">
        <input type="number" min="0.5" step="0.5" value="${s.m}" data-i="${i}" data-k="m">
        <div class="av ${a < (+s.n || 0) ? 'low' : ''}" data-av="${s.t}">${a}</div>
      </div>`;
    }).join('')}
  </div>
  <div class="frow" style="margin-bottom:12px">
    <div class="fld"><label>ضيف قسم للورقة</label>
      <select id="g-addtype">
        <option value="">— اختار نوع —</option>
        ${TYPES.filter(t => !spec.some(s => s.t === t.id)).map(t => `<option value="${t.id}">${t.ar}</option>`).join('')}
      </select>
    </div>
    <div class="fld"><label>عنوان الورقة (اختياري)</label>
      <input id="g-title" value="${esc(UI.paper && UI.paper.grade === g ? UI.paper.title : '')}" placeholder="English Exam — Term 1">
    </div>
  </div>
  <div class="frow" style="margin-bottom:12px">
    <div class="fld"><label>عدد الأسئلة المكتوبة (0 = حسب المواصفات)</label>
      <input id="g-written" type="number" min="0" max="40" value="${+UI.paperOpts.written || 0}">
    </div>
  </div>
  <div class="sechead"><h2>اتجاه الورقة</h2></div>
  <div class="filters">
    <button class="chip" data-act="porient" data-u="portrait" aria-pressed="${UI.paperOpts.orientation === 'portrait'}">طولي</button>
    <button class="chip" data-act="porient" data-u="landscape" aria-pressed="${UI.paperOpts.orientation === 'landscape'}">بالعرض</button>
  </div>
  <div class="sechead"><h2>محتوى الورقة</h2></div>
  <div class="filters">
    <button class="chip" data-act="pcontent" data-u="questions" aria-pressed="${UI.paperOpts.content === 'questions'}">أسئلة بس</button>
    <button class="chip" data-act="pcontent" data-u="dict" aria-pressed="${UI.paperOpts.content === 'dict'}">تسميع بس</button>
    <button class="chip" data-act="pcontent" data-u="both" aria-pressed="${UI.paperOpts.content === 'both'}">الاتنين مع بعض</button>
  </div>
  ${UI.paperOpts.content !== 'questions' ? `
  <div class="frow" style="margin-top:9px">
    <div class="fld"><label>عدد كلمات التسميع</label><input id="g-dictn" type="number" min="1" max="40" value="${UI.paperOpts.dictN}"></div>
    <div class="fld"><label>اتجاه التسميع</label>
      <select id="g-dictdir">
        <option value="ar2en" ${UI.paperOpts.dictDir === 'ar2en' ? 'selected' : ''}>عربي → إنجليزي</option>
        <option value="en2ar" ${UI.paperOpts.dictDir === 'en2ar' ? 'selected' : ''}>إنجليزي → عربي</option>
        <option value="mix" ${UI.paperOpts.dictDir === 'mix' ? 'selected' : ''}>مختلط</option>
      </select>
    </div>
  </div>
  ${UI.paperOpts.content === 'both' ? (UI.paperOpts.orientation === 'landscape'
      ? '<div class="warnline">بالعرض + الاتنين: عمود أسئلة وعمود تسميع جنب بعض.</div>'
      : '<div class="warnline">طولي + الاتنين: الأسئلة الأول، والتسميع في صفحة لوحده بعدها.</div>') : ''}
  ` : ''}
  <div class="spectotal"><span>الإجمالي</span><span id="gtot">${totalQ} سؤال · ${totalM} درجة</span></div>
  ${missing.length ? `<div class="warnline">ناقص أسئلة في: ${missing.map(s => T(s.t).ar + ' (' + avail(s.t) + '/' + s.n + ')').join(' · ')} — الورقة هتطلع بالمتاح.</div>` : ''}
  <button class="btn btn-block bigbtn" data-act="genpaper" style="margin-top:10px">ولّد الورقة</button>
  ${UI.paper ? '<button class="btn btn-ghost btn-block" data-act="goto" data-to="#paper" style="margin-top:8px">افتح آخر ورقة اتولّدت</button>' : ''}
  <div class="savenote">التوليد بيسحب أسئلة متوازنة على الوحدات، وبيفضّل اللي ماستُخدمش قبل كده</div>`;
};

routes.after_gen = () => {
  const gs = $('#g-grade');
  gs.addEventListener('change', () => {
    UI.specGrade = gs.value; UI.selUnits.clear(); UI.selLessons.clear(); route();
  });
  const upd = () => {
    const spec = specOf(UI.specGrade);
    const q = spec.reduce((a, s) => a + (+s.n || 0), 0);
    const m = spec.reduce((a, s) => a + (+s.n || 0) * (+s.m || 0), 0);
    $('#gtot').textContent = q + ' سؤال · ' + m + ' درجة';
  };
  $$('.spec input').forEach(inp => inp.addEventListener('input', () => {
    const spec = specOf(UI.specGrade);
    const row = spec[+inp.dataset.i];
    if (!row) return;
    row[inp.dataset.k] = inp.dataset.k === 'n' ? clampInt(inp.value, 0, 60) : Math.max(0.5, parseFloat(inp.value) || 1);
    saveDB(); upd();
  }));
  const at = $('#g-addtype');
  at.addEventListener('change', () => {
    if (!at.value) return;
    specOf(UI.specGrade).push({ t: at.value, n: 1, m: T(at.value).kind === 'mcq' ? 1 : 2 });
    saveDB(); route();
  });
  const dn = $('#g-dictn');
  if (dn) dn.addEventListener('input', () => { UI.paperOpts.dictN = clampInt(dn.value, 1, 40); });
  const dd = $('#g-dictdir');
  if (dd) dd.addEventListener('change', () => { UI.paperOpts.dictDir = dd.value; });
  const gw = $('#g-written');
  if (gw) gw.addEventListener('input', () => { UI.paperOpts.written = clampInt(gw.value, 0, 40); });
};

/* ---------- التوليد ---------- */
function lastUse(q) {
  const u = q.uses || [];
  if (!u.length) return 0;
  return new Date(u[u.length - 1].date || 0).getTime() || 0;
}
function pickBalanced(cands, n) {
  const byUnit = new Map();
  cands.forEach(q => { const k = q.unit || '—'; if (!byUnit.has(k)) byUnit.set(k, []); byUnit.get(k).push(q); });
  byUnit.forEach(arr => arr.sort((a, b) => lastUse(a) - lastUse(b) || Math.random() - 0.5));
  const units = [...byUnit.keys()];
  const picked = []; let round = 0;
  while (picked.length < n && round < 60) {
    let added = false;
    for (const u of units) {
      const arr = byUnit.get(u);
      if (arr.length > round) { picked.push(arr[round]); added = true; if (picked.length >= n) break; }
    }
    if (!added) break;
    round++;
  }
  return picked;
}

function unitLineOf() {
  const us = [...UI.selUnits], ls = [...UI.selLessons];
  if (!us.length) return '';
  const u = us.length === 1 ? us[0] : us.join(' · ');
  const l = ls.length ? (ls.length === 1 ? ls[0] : ls.join(',')) : '';
  return u + (l ? ' L (' + l + ')' : '');
}

function genPaper(grade, title) {
  const school0 = UI.school || 'gov';
  let spec = specOf(grade, school0).map(r => ({ t: r.t, n: +r.n || 0, m: +r.m || 1 }));
  // عدد الأسئلة المكتوبة اللي المستر بيحدده: بيوزّع على الأقسام المكتوبة بالنسبة
  const wantWritten = +(UI.paperOpts.written || 0);
  if (wantWritten > 0) {
    const written = spec.filter(r => T(r.t).kind !== 'mcq');
    const totalW = written.reduce((a, r) => a + r.n, 0);
    if (totalW > 0 && written.length) {
      const exact = written.map(r => r.n * wantWritten / totalW);
      const base = exact.map(v => Math.max(1, Math.floor(v)));
      let sum = base.reduce((a, b) => a + b, 0);
      const order = exact.map((v, i) => ({ i: i, frac: v - Math.floor(v) })).sort((x, y) => y.frac - x.frac);
      let k = 0;
      while (sum < wantWritten && k < order.length * 8) { base[order[k % order.length].i]++; sum++; k++; }
      while (sum > wantWritten) { const idx = base.indexOf(Math.max(...base)); if (base[idx] <= 1) break; base[idx]--; sum--; }
      written.forEach((r, i) => { r.n = base[i]; });
    }
  }
  const used = new Set();
  const sections = [];
  const warns = [];
  const school = UI.school || 'gov';
  const inScope = q => q.grade === grade && (!q.school || q.school === school)
    && (!UI.selUnits.size || UI.selUnits.has(q.unit))
    && (!UI.selLessons.size || UI.selLessons.has(q.lesson));
  spec.forEach(s => {
    const n = +s.n || 0; if (!n) return;
    const cands = DB.questions.filter(q => inScope(q) && q.type === s.t && !used.has(q.id));
    const picked = pickBalanced(cands, n);
    picked.forEach(q => used.add(q.id));
    if (picked.length < n) warns.push(T(s.t).ar + ': اتسحب ' + picked.length + ' من ' + n);
    if (picked.length) sections.push({ type: s.t, marks: +s.m || 1, items: picked });
  });
  const totalMarks = sections.reduce((a, s) => a + s.items.length * s.marks, 0);
  const id = uid('e_');
  const opts = UI.paperOpts;
  let dict = null;
  if (opts.content !== 'questions') {
    const wp = DB.words.filter(w => w.grade === grade && (!w.school || w.school === school)
      && (!UI.selUnits.size || UI.selUnits.has(w.unit))
      && (!UI.selLessons.size || UI.selLessons.has(w.lesson))).slice();
    shuffle(wp);
    const take = wp.slice(0, Math.min(opts.dictN || 10, wp.length));
    const dirMode = (opts.layout === 'sample') ? 'mix' : opts.dictDir;
    const parts = { en2ar: [], ar2en: [] };
    take.forEach((w, i) => {
      let dir = dirMode;
      if (dir === 'mix') dir = i % 2 ? 'en2ar' : 'ar2en';
      parts[dir].push(w);
    });
    if (take.length) dict = { parts: parts, total: take.length };
    else warns.push('مفيش كلمات تسميع في النطاق المختار');
  }
  const orientation = opts.orientation;
  return {
    id, grade, title: title || ('English Exam — ' + GAR(grade)),
    date: todayISO(), sections, totalMarks, warns, saved: false,
    content: opts.content, orientation: orientation, dict: dict, school: school0,
    layout: opts.layout || 'sample', unitLine: unitLineOf(),
    created: new Date().toISOString()
  };
}

/* ---------- عرض الورقة ---------- */
function wmTiles() {
  let s = '';
  for (let r = 0; r < 6; r++) for (let c = 0; c < 3; c++) {
    s += `<i style="top:${8 + r * 16}%;left:${-6 + c * 40}%">The Infinity Series</i>`;
  }
  return s;
}

const LINES_TYPES = ['story', 'rewrite', 'translate', 'essay', 'passage'];
function paperBlocks(paper) {
  const blocks = [];
  paper.sections.forEach(sec => {
    const t = T(sec.type);
    const en = t.en || t.ar;
    const last = blocks[blocks.length - 1];
    if (last && last.en === en && last.kind === t.kind) last.sections.push(sec);
    else blocks.push({ en: en, kind: t.kind, sections: [sec] });
  });
  blocks.forEach(b => {
    b.items = [];
    b.sections.forEach(s => s.items.forEach((q, i) => b.items.push({
      q: q, marks: s.qmarks ? (s.qmarks[i] || 1) : s.marks, type: s.type
    })));
    b.marks = b.items.reduce((a, it) => a + it.marks, 0);
  });
  return blocks;
}

function paperHTML(paper, mode) {
  if ((paper.layout || 'sample') === 'sample') return paperSampleHTML(paper, mode);
  const isKey = mode === 'key';
  let n = 0;
  const secs = paperBlocks(paper).map(b => {
    const qs = b.items.map((it, idx) => {
      n++;
      const q = it.q;
      if (isKey) {
        return `<div class="q"><span class="qn">${n}.</span><div class="qbody"><span class="qt ${isArabic(q.answer) ? 'ar' : ''}">${esc(q.answer || '—')}</span></div></div>`;
      }
      const choices = (q.choices && q.choices.length)
        ? `<div class="ch ${q.choices.length > 2 ? '' : 'one'}">${q.choices.map((c, i) => `<div><b>${'abcd'[i]})</b>${esc(c)}</div>`).join('')}</div>`
        : (LINES_TYPES.includes(it.type) ? Array.from({ length: Math.max(1, Math.min(4, Math.round(it.qmarks ? (it.qmarks[idx] || 1) : it.marks))) }).map(() => '<div class="lines"></div>').join('') : '');
      return `<div class="q"><span class="qn">${n}.</span><div class="qbody"><span class="qt ${isArabic(q.text) ? 'ar' : ''}">${esc(q.text)}</span>${choices}</div></div>`;
    }).join('');
    return `<div class="sec"><h3>${esc(b.en)}<span>${b.marks} marks</span></h3>${qs}</div>`;
  }).join('');

  const both = paper.content === 'both' && paper.dict;
  const dictOnly = paper.content === 'dict';
  const qBlock = secs;
  const dBlock = paper.dict ? dictBlockHTML(paper.dict, isKey) : '';
  const two = both && paper.orientation === 'landscape';
  const cls = 'paper' + (paper.orientation === 'landscape' ? ' landscape' : '') + (two ? ' two' : '');
  return `<div class="${cls}">
    <div class="wm">${wmTiles()}</div>
    <div class="ph">
      <div class="pl">The Infinity Series<br><span style="font-weight:600;color:#5c6157">English</span></div>
      <div class="pmark"><span class="inf">&#8734;</span><span class="ma">MA</span></div>
      <div class="pr">محمد عبد الهادي<br>${esc(GAR(paper.grade))}</div>
    </div>
    <h1 class="pt">${esc(paper.title || 'English Exam')}${isKey ? ' — Answer Key' : ''}</h1>
    <div class="psub">${esc(GAR(paper.grade))}${paper.school && paper.school !== 'gov' ? ' · ' + esc(SAR(paper.school)) : ''} · ${esc(fmtDate(paper.date))}</div>
    ${(isKey || paper.booklet) ? '' : `<div class="pmeta">
      <div><i>Name:</i> ………………………………………</div><div><i>Class:</i> ……………………</div>
      <div><i>Date:</i> ………………………………………</div><div><i>Total:</i> ${paper.totalMarks} marks</div>
    </div>`}
    ${two ? `<div class="cols"><div class="col">${dBlock}</div><div class="col">${qBlock}</div></div>`
      : (both ? (qBlock + '<div class="pagebreak"></div>' + dBlock) : (dictOnly ? dBlock : qBlock))}
    <div class="pfoot"><span>The Infinity Series · MA</span><span>${esc(GAR(paper.grade))}</span></div>
  </div>`;
}

/* ---------- ورقة بنموذج المستر: إطارين (تسميع شمال / أسئلة يمين) ---------- */
const GRADE_EN = { p1: 'Primary one', p2: 'Primary two', p3: 'Primary three', p4: 'Primary four', p5: 'Primary five', p6: 'Primary six',
  m1: 'Prep one', m2: 'Prep two', m3: 'Prep three', s1: 'Sec one', s2: 'Sec two', s3: 'Sec three' };
const GEN = id => GRADE_EN[id] || id;
function enDate(d) {
  const dt = d ? new Date(d) : new Date();
  if (isNaN(dt)) return '';
  const m = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  return dt.getDate() + ' ' + m[dt.getMonth()] + ' ' + dt.getFullYear();
}

function vocabPairs(dict) {
  const A = (dict && dict.parts && dict.parts.ar2en) || [];  // عربي معطى → الطالب يكتب الإنجليزي
  const B = (dict && dict.parts && dict.parts.en2ar) || [];  // إنجليزي معطى → الطالب يكتب العربي
  const n = Math.max(A.length, B.length);
  const rows = [];
  for (let i = 0; i < n; i++) rows.push({ en: B[i] || null, ar: A[i] || null });
  return rows;
}

function paperSampleHTML(paper, mode) {
  const isKey = mode === 'key';
  const rows = vocabPairs(paper.dict);
  const vocab = rows.map(r => `<tr>
      <td class="ve">${r.en ? esc(r.en.en) : ''}</td>
      <td class="vd">${isKey && r.en ? `<span class="ans">${esc(r.en.ar)}</span>` : '<span class="dots"></span>'}</td>
      <td class="vd">${isKey && r.ar ? `<span class="ans">${esc(r.ar.en)}</span>` : '<span class="dots"></span>'}</td>
      <td class="va">${r.ar ? esc(r.ar.ar) : ''}</td>
    </tr>`).join('');

  let bandNo = 2;
  const secs = paperBlocks(paper).map(b => {
    let n = 0;
    const maxCh = Math.max(0, ...b.items.map(it => (it.q.choices || []).length));
    let title = b.en;
    if (b.kind === 'mcq' && maxCh >= 5) title = 'Choose the TWO (2) correct answers from the FIVE (5) options:';
    else if (b.kind === 'mcq') title = 'Choose the correct answer from a, b, c or d:';
    const qs = b.items.map(it => {
      n++;
      const q = it.q;
      const choices = (q.choices && q.choices.length)
        ? `<div class="opts">${q.choices.map((c, i) => `<span><b>${'abcdef'[i]}.</b> ${esc(c)}</span>`).join('')}</div>`
        : (LINES_TYPES.includes(it.type)
          ? Array.from({ length: Math.max(1, Math.min(3, Math.round(it.marks))) }).map(() => '<div class="ln"></div>').join('')
          : '<div class="ln"></div>');
      let cleanQ = String(q.text || '').trim();
      const INSTR = [/^choose\s+the\s+correct\s+answer[^:]{0,40}:\s*/i, /^complete\s+the\s+text[^:]{0,80}:\s*/i,
        /^read\s+the\s+passage[^:]{0,40}:\s*/i, /^read\s+and\s+answer[^:]{0,40}:\s*/i,
        /^answer\s+the\s+following\s+questions[^:]{0,20}:\s*/i, /^rewrite[^:]{0,80}:\s*/i,
        /^complete\s+the\s+dialogue[^:]{0,40}:\s*/i, /^choose\s*:\s*/i];
      for (const re of INSTR) { const m = cleanQ.match(re); if (m) { cleanQ = cleanQ.slice(m[0].length).trim(); break; } }
      cleanQ = cleanQ.replace(/^\d{1,3}[.)]\s+/, '');
      if (!isKey) {
        const passM = cleanQ.match(/^([\s\S]*?)(?<![\w(])1[.)]\s+([\s\S]+)$/);
        if (passM && /(?<![\w(])2[.)]\s/.test(cleanQ) && (it.type === 'passage' || /passage|read and answer|read the following/i.test(cleanQ) || /(?<![\w(])3[.)]\s/.test(cleanQ))) {
          const passage = passM[1].trim();
          const rest = cleanQ.slice(passage.length);
          const parts = rest.split(/(?<![\w(])(?=\d{1,2}[.)]\s)/).filter(x => x.trim());
          const inner = `<div class="pbox">${esc(passage)}</div>` + parts.map((pt, i) =>
            `<div class="sub"><span class="n">${i + 1}-</span><div class="qb"><span class="t">${esc(pt.replace(/^\d{1,2}[.)]\s*/, ''))}</span><div class="ln"></div></div></div>`).join('');
          return `<div class="qq blk"><span class="n">${n}-</span><div class="qb">${inner}</div></div>`;
        }
        if (it.type === 'dialogue' || /^[A-Z][a-z]+:/.test(cleanQ)) {
          const dlines = cleanQ.split(/\s*(?=[A-Z][a-z]+:)/).filter(x => x.trim());
          if (dlines.length >= 3) {
            const inner = dlines.map(l => `<div class="dlg"><span class="t">${esc(l.trim())}</span><div class="ln"></div></div>`).join('');
            return `<div class="qq blk"><span class="n">${n}-</span><div class="qb">${inner}</div></div>`;
          }
        }
      }
      const body = isKey ? `<span class="t ans ${isArabic(q.answer) ? 'ar' : ''}">${esc(q.answer || '—')}</span>` : `<span class="t">${esc(cleanQ)}</span>${choices}`;
      return `<div class="qq"><span class="n">${n}-</span><div class="qb">${body}</div></div>`;
    }).join('');
    const ttl = `<div class="sband">${bandNo++}- ${esc(title)}</div>`;
    return ttl + qs;
  }).join('');

  const unitLine = paper.unitLine || '';
  return `<div class="paper sample landscape">
    <div class="mast">
      <div class="mast-l">
        <span class="mono">MA</span>
        <span class="mbrand"><b>The Infinity Series</b><i>Mr. Mohamed Abdulhady</i></span>
      </div>
      <div class="mast-c">
        <b>${esc(paper.title || 'English Exam')}</b>
        <i>${esc(GEN(paper.grade))}${paper.school && paper.school !== 'gov' ? ' · ' + esc(SAR(paper.school)) : ''} · ${esc(enDate(paper.date))}</i>
      </div>
      <div class="mast-r">
        <span class="chip">${esc(unitLine || 'First Term')}</span>
        <span class="chip">${paper.totalMarks} marks</span>
      </div>
    </div>
    <div class="frames">
      <div class="frame left">
        <div class="sband">1- Check your vocab</div>
        <table class="vtab"><tbody>${vocab || '<tr><td class="ve">—</td><td class="vd"></td><td class="vd"></td><td class="va">—</td></tr>'}</tbody></table>
        <div class="signbox">
          <div>اسم الطالب: ......................................................</div>
          <div>توقيع ولى الامر: ......................................................</div>
        </div>
        <div class="spill"></div>
      </div>
      <div class="frame right">
        <div class="qstream">${secs}</div>
      </div>
    </div>
    <div class="foot">
      <span class="fl">The Infinity Series · MA</span>
      <span class="fc">Mr. Muhammad Abdulhady · ${esc((DB.settings && DB.settings.phone) || '01275273058')}</span>
      <span class="fr">English · ${esc(GEN(paper.grade))}</span>
    </div>
  </div>`;
}

function setPageOrient(o) {
  let el = document.getElementById('pageorient');
  if (!el) { el = document.createElement('style'); el.id = 'pageorient'; document.head.appendChild(el); }
  el.textContent = '@page{size:A4 ' + (o === 'landscape' ? 'landscape' : 'portrait') + ';margin:8mm}';
}

routes.paper = () => {
  const p = UI.paper;
  if (!p) return `<div class="empty">مفيش ورقة — روح للمولّد</div>`;
  return `
  <div class="page-head noprint">
    <div class="page-title">الورقة</div>
    <div class="page-sub">${esc(p.title)} · ${esc(GAR(p.grade))} · ${p.totalMarks} درجة${p.saved ? ' · محفوظة في السجل' : ''}</div>
  </div>
  <div class="rowbtns noprint" style="margin-bottom:10px">
    <button class="btn sm" data-act="printpaper">طباعة / PDF</button>
    <button class="btn btn-ghost sm" data-act="wordpaper">تنزيل Word</button>
    <button class="btn btn-ghost sm" data-act="goto" data-to="#key">مفتاح الإجابة</button>
    <button class="btn btn-ghost sm" data-act="goto" data-to="#gen">المولّد</button>
    <button class="btn btn-ghost sm" data-act="goto" data-to="#student">نسخة للطلاب</button>
  </div>
  ${p.warns && p.warns.length ? `<div class="warnline noprint">${p.warns.join(' · ')}</div>` : ''}
  <div class="paperwrap">${paperHTML(p, 'paper')}</div>
  <div class="rowbtns noprint">
    <button class="btn btn-block" data-act="savepaper">${p.saved ? 'محفوظة ✓ — سجّل استخدام الأسئلة تاني' : 'احفظ في السجل وسجّل استخدام الأسئلة'}</button>
  </div>
  <div class="savenote noprint">لو مش عايز تسجل الاستخدام، اطبع أو نزّل Word على طول</div>`;
};

function flowSample() {
  const paper = document.querySelector('.paper.sample');
  if (!paper) return;
  const left = paper.querySelector('.frame.left');
  const spill = left && left.querySelector('.spill');
  const stream = paper.querySelector('.frame.right .qstream');
  const sign = left && left.querySelector('.signbox');
  if (!spill || !stream || !sign) return;
  if (spill.childElementCount) return;
  const band = stream.firstElementChild;
  if (!band || !band.classList.contains('sband')) return;
  const firstQ = band.nextElementSibling;
  if (!firstQ || !firstQ.classList.contains('qq')) return;
  const lb = left.getBoundingClientRect(), st = spill.getBoundingClientRect().top;
  const avail = lb.bottom - st - 22;
  const need = band.getBoundingClientRect().height + firstQ.getBoundingClientRect().height + 10;
  if (!(avail > 110 && need <= avail)) return;
  const limit = lb.bottom - 22;
  spill.appendChild(band); spill.appendChild(firstQ);
  for (let i = 0; i < 4; i++) {
    const next = stream.firstElementChild;
    if (!next || !next.classList.contains('qq')) break;
    const h = next.getBoundingClientRect().height + 4;
    const bottom = spill.getBoundingClientRect().bottom + h;
    if (bottom > limit) break;
    spill.appendChild(next);
  }
}
routes.after_paper = () => { if (UI.paper) { setPageOrient(UI.paper.orientation); requestAnimationFrame(flowSample); } };
routes.after_key = () => { if (UI.paper) setPageOrient(UI.paper.orientation); };

routes.key = () => {
  const p = UI.paper;
  if (!p) return `<div class="empty">مفيش ورقة</div>`;
  return `
  <div class="page-head noprint">
    <div class="page-title">مفتاح الإجابة</div>
    <div class="page-sub">${esc(p.title)} · ${esc(GAR(p.grade))}</div>
  </div>
  <div class="rowbtns noprint" style="margin-bottom:10px">
    <button class="btn sm" data-act="printkey">طباعة / PDF</button>
    <button class="btn btn-ghost sm" data-act="wordkey">تنزيل Word</button>
    <button class="btn btn-ghost sm" data-act="goto" data-to="#paper">الورقة</button>
  </div>
  <div class="paperwrap">${paperHTML(p, 'key')}</div>`;
};

/* ---------- تنزيل ---------- */
function download(blob, name) {
  const a = document.createElement('a');
  const url = URL.createObjectURL(blob);
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 1500);
}
const safeName = s => String(s || 'exam').replace(/[\\/:*?"<>|]+/g, '-').slice(0, 60);

/* ============================================================
   5) المزيد: نسخة احتياطية + سجل + إحصاءات
   ============================================================ */
routes.booklet = () => {
  const B = UI.bk;
  const pool = DB.questions.filter(q => q.grade === B.grade);
  const units = [...new Set(pool.map(q => q.unit).filter(Boolean))].sort();
  const lessons = [...new Set(pool.map(q => q.lesson).filter(Boolean))].sort();
  [...B.units].forEach(u => { if (!units.includes(u)) B.units.delete(u); });
  [...B.lessons].forEach(l => { if (!lessons.includes(l)) B.lessons.delete(l); });
  const inScope = q => q.grade === B.grade
    && (!B.units.size || B.units.has(q.unit))
    && (!B.lessons.size || B.lessons.has(q.lesson));
  const scope = DB.questions.filter(inScope);
  const present = TYPES.filter(t => scope.some(q => q.type === t.id));
  const chosen = B.types.size ? present.filter(t => B.types.has(t.id)) : present;
  const count = scope.filter(q => chosen.some(t => t.id === q.type)).length;
  return `
  <div class="page-head">
    <div class="page-title">ملزمة من البنك</div>
    <div class="page-sub">اختار وحدة أو درس، واطلع كل أسئلته في ملف واحد</div>
  </div>
  <div class="fld" style="margin-bottom:10px"><label>الصف</label>
    <select id="b-grade">${GRADES.map(g => `<option value="${g.id}" ${B.grade === g.id ? 'selected' : ''}>${g.ar}</option>`).join('')}</select>
  </div>
  ${units.length ? `<div class="sechead"><h2>الوحدات</h2></div>
  <div class="filters">
    <button class="chip" data-act="bunit" data-u="" aria-pressed="${!B.units.size}">كل المنهج</button>
    ${units.map(u => `<button class="chip" data-act="bunit" data-u="${esc(u)}" aria-pressed="${B.units.has(u)}">${esc(u)}</button>`).join('')}
  </div>` : '<div class="noteline">مفيش أسئلة في الصف ده لسه.</div>'}
  ${lessons.length ? `<div class="sechead"><h2>الدروس</h2></div>
  <div class="filters">
    <button class="chip" data-act="blesson" data-u="" aria-pressed="${!B.lessons.size}">كل الدروس</button>
    ${lessons.map(u => `<button class="chip" data-act="blesson" data-u="${esc(u)}" aria-pressed="${B.lessons.has(u)}">${esc(u)}</button>`).join('')}
  </div>` : ''}
  ${present.length ? `<div class="sechead"><h2>أنواع الأسئلة</h2><span class="c">${B.types.size ? B.types.size + ' مختار' : 'الكل'}</span></div>
  <div class="filters">
    <button class="chip" data-act="btype" data-u="" aria-pressed="${!B.types.size}">كل الأنواع</button>
    ${present.map(t => `<button class="chip" data-act="btype" data-u="${t.id}" aria-pressed="${B.types.has(t.id)}">${t.ar}</button>`).join('')}
  </div>` : ''}
  <div class="fld" style="margin:12px 0"><label>عنوان الملزمة (اختياري)</label>
    <input id="b-title" value="${esc(B.title)}" placeholder="Questions Booklet — Unit 3">
  </div>
  <label class="switch" style="margin-bottom:12px"><input type="checkbox" id="b-key" ${B.withKey ? 'checked' : ''}> ضيف مفتاح الإجابة في آخر الملزمة</label>
  <div class="spectotal"><span>الملزمة</span><span>${count} سؤال</span></div>
  <button class="btn btn-block bigbtn" data-act="genbooklet" style="margin-top:10px">ولّد الملزمة</button>
  ${UI.booklet ? '<button class="btn btn-ghost btn-block" data-act="goto" data-to="#bookletpaper" style="margin-top:8px">افتح آخر ملزمة</button>' : ''}
  <div class="savenote">بتطلع بترتيب الورقة (نفس ترتيب أقسام الامتحان) وبهوية ليلة الامتحان</div>`;
};

routes.after_booklet = () => {
  const g = $('#b-grade'); if (g) g.addEventListener('change', () => { UI.bk.grade = g.value; UI.bk.units.clear(); UI.bk.lessons.clear(); UI.bk.types.clear(); route(); });
  const t = $('#b-title'); if (t) t.addEventListener('input', () => { UI.bk.title = t.value; });
  const k = $('#b-key'); if (k) k.addEventListener('change', () => { UI.bk.withKey = k.checked; });
};

function genBooklet() {
  const B = UI.bk;
  const inScope = q => q.grade === B.grade
    && (!B.units.size || B.units.has(q.unit))
    && (!B.lessons.size || B.lessons.has(q.lesson))
    && (!B.types.size || B.types.has(q.type));
  const list = DB.questions.filter(inScope);
  const sections = [];
  TYPES.forEach(t => {
    const items = list.filter(q => q.type === t.id)
      .sort((a, b) => String(a.unit || '').localeCompare(String(b.unit || '')) || String(a.lesson || '').localeCompare(String(b.lesson || '')));
    if (!items.length) return;
    sections.push({ type: t.id, marks: 1, items: items, qmarks: items.map(q => q.marks || 1) });
  });
  if (!sections.length) return null;
  const totalMarks = sections.reduce((a, s) => a + s.qmarks.reduce((x, y) => x + y, 0), 0);
  const scopeName = [...B.units, ...B.lessons].join(' · ') || 'كل المنهج';
  return {
    id: uid('b_'), grade: B.grade,
    title: B.title.trim() || ('Questions Booklet — ' + GAR(B.grade) + ' — ' + scopeName),
    date: todayISO(), sections, totalMarks,
    content: 'questions', orientation: 'portrait', booklet: true, withKey: B.withKey,
    saved: false, created: new Date().toISOString()
  };
}

routes.bookletpaper = () => {
  const b = UI.booklet;
  if (!b) return '<div class="empty">مفيش ملزمة — روح للمولّد</div>';
  return `
  <div class="page-head noprint"><div class="page-title">الملزمة</div>
    <div class="page-sub">${esc(b.title)} · ${b.sections.reduce((a, s) => a + s.items.length, 0)} سؤال</div></div>
  <div class="rowbtns noprint" style="margin-bottom:10px">
    <button class="btn sm" data-act="printbooklet">طباعة / PDF</button>
    <button class="btn btn-ghost sm" data-act="wordbooklet">تنزيل Word</button>
    <button class="btn btn-ghost sm" data-act="goto" data-to="#booklet">المولّد</button>
  </div>
  <div class="paperwrap">${paperHTML(b, 'paper')}${b.withKey ? `<div class="pagebreak"></div>${paperHTML(b, 'key')}` : ''}</div>
  ${b.withKey ? `<div class="noprint noteline" style="margin-top:8px">مفتاح الإجابة جاي في آخر نفس الملف بعد الأسئلة (صفحة لوحده).</div>` : ''}`;
};

routes.after_bookletpaper = () => { if (UI.booklet) setPageOrient('portrait'); };

routes.more = () => {
  const byGrade = GRADES.map(g => ({ g, n: DB.questions.filter(q => q.grade === g.id).length })).filter(x => x.n);
  const exams = DB.exams.slice().reverse();
  return `
  <div class="page-head">
    <div class="page-title">المزيد</div>
    <div class="page-sub">${DB.questions.length} سؤال · ${DB.exams.length} امتحان</div>
  </div>

  <div class="sechead"><h2>أدوات</h2></div>
  <div class="card tight">
    <div class="rowbtns">
      <button class="btn sm" data-act="goto" data-to="#booklet">ملزمة من البنك</button>
      <button class="btn btn-ghost sm" data-act="goto" data-to="#dupes">تنضيف المكرر</button>
      <button class="btn btn-ghost sm" data-act="goto" data-to="#coverage">مؤشر التغطية</button>
      <button class="btn btn-ghost sm" data-act="goto" data-to="#student">نسخة للطلاب</button>
    </div>
  </div>

  <div class="sechead"><h2>المزامنة بين الأجهزة</h2></div>
  <div class="card tight">
    <div class="rowbtns">
      <button class="btn sm" data-act="goto" data-to="#sync">إعداد المزامنة</button>
    </div>
    <div class="hint" style="margin-top:7px">${(DB.settings && DB.settings.lastSyncAt) ? 'آخر مزامنة: ' + esc(fmtDate(new Date(DB.settings.lastSyncAt))) : 'مش مفعّلة — فعّلها عشان شغلك يبقى على الموبايل واللابتوب.'}</div>
  </div>

  <div class="sechead"><h2>ملزمة من البنك</h2></div>
  <div class="card tight">
    <div class="rowbtns">
      <button class="btn sm" data-act="goto" data-to="#booklet">ولّد ملزمة (وحدة/درس)</button>
    </div>
  </div>

  <div class="sechead"><h2>تسميع الكلمات</h2></div>
  <div class="card tight">
    <div class="rowbtns">
      <button class="btn sm" data-act="goto" data-to="#words">قايمة الكلمات (${(DB.words || []).length})</button>
      <button class="btn btn-ghost sm" data-act="goto" data-to="#dict">ورقة تسميع</button>
    </div>
  </div>

  <div class="sechead"><h2>نسخة احتياطية</h2></div>
  <div class="card tight">
    <div class="rowbtns">
      <button class="btn sm" data-act="exportjson">نزّل نسخة JSON</button>
      <button class="btn btn-ghost sm" data-act="importjson">استورد نسخة</button>
    </div>
    <div class="hint" style="margin-top:8px">النسخة فيها كل الأسئلة والمواصفات وسجل الامتحانات. البيانات على الجهاز ده بس — اعمل نسخة لو هتغيّر الموبايل أو تمسح المتصفح.</div>
    <input type="file" id="impfile" accept=".json,application/json" hidden>
  </div>

  <div class="sechead"><h2>الأسئلة لكل صف</h2></div>
  <div class="card tight">
    ${byGrade.length ? byGrade.map(x => `<div class="kv"><span class="lbl">${x.g.ar}</span><b>${x.n}</b></div>`).join('') : '<div class="empty">لسه مفيش أسئلة</div>'}
  </div>

  <div class="sechead"><h2>سجل الامتحانات</h2><span class="c">${exams.length}</span></div>
  ${exams.length ? exams.slice(0, 30).map(e => `
    <div class="card tight">
      <div class="kv"><b>${esc(e.title)}</b><span class="lbl">${esc(GAR(e.grade))}</span></div>
      <div class="kv"><span class="lbl">${esc(fmtDate(e.date))}</span><span class="lbl">${e.count} سؤال · ${e.totalMarks} درجة</span></div>
    </div>`).join('') : '<div class="card tight"><div class="empty">لسه مفيش امتحانات محفوظة</div></div>'}

  <div class="hr"></div>
  <div class="rowbtns">
    <button class="btn btn-ghost sm" data-act="clearall">مسح كل البيانات</button>
  </div>
  <div class="savenote">Question Bank · The Infinity Series — نسخة 1</div>`;
};

routes.after_more = () => {
  const f = $('#impfile');
  if (f) f.addEventListener('change', () => {
    const file = f.files[0]; if (!file) return;
    const r = new FileReader();
    r.onload = () => {
      try {
        const d = JSON.parse(r.result);
        if (!d || !Array.isArray(d.questions)) throw new Error('bad');
        if (!confirm('استيراد ' + d.questions.length + ' سؤال؟ ده هيضيفهم على اللي موجود.')) return;
        const ids = new Set(DB.questions.map(q => q.id));
        d.questions.forEach(q => { if (!ids.has(q.id)) DB.questions.push(q); });
        if (d.specs) Object.keys(d.specs).forEach(k => { if (!DB.specs[k]) DB.specs[k] = d.specs[k]; });
        if (Array.isArray(d.words)) { DB.words = (DB.words || []).concat(d.words); }
        if (Array.isArray(d.exams)) DB.exams = DB.exams.concat(d.exams);
        saveDB(true); toast('اتستورد ' + d.questions.length + ' سؤال'); route();
      } catch (e) { toast('الملف مش نسخة صحيحة'); }
    };
    r.readAsText(file);
  });
};

/* ---------- أفعال إضافية ---------- */
const ACT3 = {
  bunit(d) { const u = d.u || ''; if (!u) UI.bk.units.clear(); else if (UI.bk.units.has(u)) UI.bk.units.delete(u); else UI.bk.units.add(u); route(); },
  blesson(d) { const u = d.u || ''; if (!u) UI.bk.lessons.clear(); else if (UI.bk.lessons.has(u)) UI.bk.lessons.delete(u); else UI.bk.lessons.add(u); route(); },
  btype(d) { const u = d.u || ''; if (!u) UI.bk.types.clear(); else if (UI.bk.types.has(u)) UI.bk.types.delete(u); else UI.bk.types.add(u); route(); },
  genbooklet() {
    const b = genBooklet();
    if (!b) { toast('مفيش أسئلة في النطاق ده'); return; }
    UI.booklet = b; go('#bookletpaper');
  },
  printbooklet() { window.print(); },
  wordbooklet() {
    const b = UI.booklet; if (!b) return;
    download(buildExamDocx(b, 'paper'), safeName('booklet-' + b.grade + '-' + b.date) + '.docx');
    toast('اتنزلت الملزمة Word');
  },
  setschool(d) { UI.school = d.u; if (typeof WUI !== 'undefined') WUI.school = d.u; UI.selUnits.clear(); UI.selLessons.clear(); route(); },
  porient(d) { UI.paperOpts.orientation = d.u; route(); },
  pcontent(d) { UI.paperOpts.content = d.u; route(); },
  gunit(d) {
    const u = d.u || '';
    if (!u) UI.selUnits.clear();
    else if (UI.selUnits.has(u)) UI.selUnits.delete(u); else UI.selUnits.add(u);
    route();
  },
  glesson(d) {
    const u = d.u || '';
    if (!u) UI.selLessons.clear();
    else if (UI.selLessons.has(u)) UI.selLessons.delete(u); else UI.selLessons.add(u);
    route();
  },
  genpaper() {
    const title = ($('#g-title') && $('#g-title').value.trim()) || '';
    const p = genPaper(UI.specGrade, title);
    if (!p.sections.length) { toast('مفيش أسئلة كفاية في الصف ده'); return; }
    UI.paper = p;
    go('#paper');
  },
  printpaper() { window.print(); },
  printkey() { window.print(); },
  wordpaper() {
    const p = UI.paper; if (!p) return;
    download(buildExamDocx(p, 'paper'), safeName('exam-' + p.grade + '-' + p.date) + '.docx');
    toast('اتنزّل ملف Word');
  },
  wordkey() {
    const p = UI.paper; if (!p) return;
    download(buildExamDocx(p, 'key'), safeName('key-' + p.grade + '-' + p.date) + '.docx');
    toast('اتنزل مفتاح الإجابة Word');
  },
  savepaper() {
    const p = UI.paper; if (!p) return;
    const now = new Date().toISOString();
    DB.exams.push({
      id: p.id, title: p.title, grade: p.grade, date: p.date, created: p.created,
      totalMarks: p.totalMarks, count: p.sections.reduce((a, s) => a + s.items.length, 0),
      items: p.sections.map(s => ({ type: s.type, marks: s.marks, ids: s.items.map(q => q.id) }))
    });
    p.sections.forEach(s => s.items.forEach(q => {
      const real = DB.questions.find(x => x.id === q.id);
      if (real) { real.uses = real.uses || []; real.uses.push({ examId: p.id, date: now, title: p.title }); }
    }));
    p.saved = true;
    saveDB(true); toast('اتحفظ في السجل'); route();
  },
  exportjson() {
    const data = JSON.stringify(DB, null, 1);
    download(new Blob([data], { type: 'application/json' }), 'question-bank-backup-' + todayISO() + '.json');
    toast('اتنزلت النسخة');
  },
  importjson() { $('#impfile').click(); }
};

const _ACT_prev = ACT;
ACT = function (act, d, el) {
  if (ACT3[act]) return ACT3[act](d, el);
  return _ACT_prev(act, d, el);
};

/* ============================================================
   boot
   ============================================================ */
document.addEventListener('DOMContentLoaded', () => {
  $('#btn-quick').addEventListener('click', () => go('#add'));
  route();
  try { if (typeof autoSyncOnBoot === 'function') autoSyncOnBoot(); } catch (e) {}
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
});

/* build 20261231-1047 */


/* ============================================================
   استيراد من ملف Word (.docx) أو PDF — كله على الجهاز
   ============================================================ */

/* ---------- فك ضغط ZIP (docx) ---------- */
function unzipEntries(u8) {
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  let eocd = -1;
  for (let i = u8.length - 22; i >= Math.max(0, u8.length - 66000); i--) {
    if (u8[i] === 0x50 && u8[i + 1] === 0x4b && u8[i + 2] === 0x05 && u8[i + 3] === 0x06) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('الملف مش ZIP صالح');
  const count = dv.getUint16(eocd + 10, true);
  const cdOff = dv.getUint32(eocd + 16, true);
  let p = cdOff;
  const out = {};
  for (let i = 0; i < count; i++) {
    if (dv.getUint32(p, true) !== 0x02014b50) break;
    const method = dv.getUint16(p + 10, true);
    const csize = dv.getUint32(p + 20, true);
    const nlen = dv.getUint16(p + 28, true);
    const elen = dv.getUint16(p + 30, true);
    const clen = dv.getUint16(p + 32, true);
    const lho = dv.getUint32(p + 42, true);
    const name = new TextDecoder().decode(u8.subarray(p + 46, p + 46 + nlen));
    const lnlen = dv.getUint16(lho + 26, true);
    const lelen = dv.getUint16(lho + 28, true);
    const start = lho + 30 + lnlen + lelen;
    out[name] = { method: method, data: u8.subarray(start, start + csize) };
    p += 46 + nlen + elen + clen;
  }
  return out;
}

async function entryText(entry) {
  if (!entry) return '';
  if (entry.method === 0) return new TextDecoder('utf-8').decode(entry.data);
  if (typeof DecompressionStream === 'undefined') throw new Error('متصفحك قديم — حدّث Chrome');
  const stream = new Blob([entry.data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return await new Response(stream).text();
}

/* ---------- docx → نص ---------- */
function docxXmlToText(xml) {
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  let out = '';
  const walk = node => {
    const kids = node.childNodes;
    for (let i = 0; i < kids.length; i++) {
      const n = kids[i];
      if (n.nodeType !== 1) continue;
      const tag = n.nodeName.replace(/^.*:/, '');
      if (tag === 't') { out += n.textContent; continue; }
      if (tag === 'tab') { out += '\t'; continue; }
      if (tag === 'br' || tag === 'cr') { out += '\n'; continue; }
      walk(n);
      if (tag === 'p') out += '\n';
      else if (tag === 'tc') out += '\t';
      else if (tag === 'tr') out += '\n';
    }
  };
  walk(doc.documentElement);
  return out.replace(/\u00A0/g, ' ').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}

async function extractDocx(file) {
  const buf = new Uint8Array(await file.arrayBuffer());
  const entries = unzipEntries(buf);
  const main = entries['word/document.xml'];
  if (!main) throw new Error('الملف مش Word (.docx)');
  return docxXmlToText(await entryText(main));
}

/* ---------- PDF → نص ---------- */
const PDF_WORKER_CDN = 'https://unpkg.com/pdfjs-dist@3.11.174/legacy/build/pdf.worker.min.js';
async function pdfWorkerSrc() {
  if (window.__pdfWorkerUrl) return window.__pdfWorkerUrl;
  try {
    const r = await fetch(PDF_WORKER_CDN, { cache: 'force-cache' });
    if (!r.ok) throw new Error('fetch failed');
    const code = await r.text();
    window.__pdfWorkerUrl = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }));
  } catch (e) {
    window.__pdfWorkerUrl = PDF_WORKER_CDN;
  }
  return window.__pdfWorkerUrl;
}

async function extractPdf(file) {
  if (typeof pdfjsLib === 'undefined') throw new Error('قارئ PDF مش محمّل — اتأكد من النت');
  pdfjsLib.GlobalWorkerOptions.workerSrc = await pdfWorkerSrc();
  const data = new Uint8Array(await file.arrayBuffer());
  const doc = await pdfjsLib.getDocument({ data: data, isEvalSupported: false, useSystemFonts: true }).promise;
  const pages = [];
  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p);
    const tc = await page.getTextContent();
    const items = tc.items
      .filter(i => typeof i.str === 'string' && i.str.length)
      .map(i => ({ s: i.str, x: i.transform[4], y: i.transform[5], w: i.width || 0 }));
    if (!items.length) continue;
    items.sort((a, b) => (Math.abs(b.y - a.y) > 3 ? b.y - a.y : a.x - b.x));
    let line = '', lastY = null, lastX = null, lastW = 0, text = '';
    items.forEach(it => {
      if (lastY === null) { line = it.s; }
      else if (Math.abs(it.y - lastY) > 3) { text += line.trim() + '\n'; line = it.s; }
      else {
        const gap = it.x - (lastX + lastW);
        line += (gap > 12 ? '   ' : (line.endsWith(' ') || it.s.startsWith(' ') ? '' : ' ')) + it.s;
      }
      lastY = it.y; lastX = it.x; lastW = it.w;
    });
    text += line.trim();
    pages.push(text.replace(/[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n'));
  }
  return pages.join('\n\n').trim();
}

/* ---------- الواجهة ---------- */
async function importFile(file) {
  const name = (file.name || '').toLowerCase();
  const box = $('#p-text');
  const status = $('#p-file-status');
  const setStatus = (t, bad) => { if (status) { status.textContent = t; status.style.color = bad ? '#8a3a32' : '#1e4d42'; } };
  try {
    setStatus('بيستخرج النص…');
    let text = '';
    if (name.endsWith('.docx')) text = await extractDocx(file);
    else if (name.endsWith('.pdf')) text = await extractPdf(file);
    else if (name.endsWith('.txt')) text = await file.text();
    else throw new Error('امتداد مش مدعوم — .docx أو .pdf أو .txt');
    if (!text || text.replace(/\s/g, '').length < 20) {
      setStatus('مفيش نص في الملف — لو PDF صور، استخدم لصق النص', true);
      return;
    }
    box.value = text;
    box.dispatchEvent(new Event('input', { bubbles: true }));
    setStatus('اتقرأ ' + text.split('\n').length + ' سطر — راجعه وادوس فصل الأسئلة');
    toast('اتقرأ الملف — دوس فصل الأسئلة');
  } catch (e) {
    setStatus('مش قادر أقرا الملف: ' + (e && e.message ? e.message : 'خطأ'), true);
  }
}

function wireImport() {
  const inp = $('#p-file');
  if (!inp) return;
  inp.addEventListener('change', () => {
    const f = inp.files && inp.files[0];
    if (f) importFile(f);
    inp.value = '';
  });
  const btn = $('#p-file-btn');
  if (btn) btn.addEventListener('click', () => inp.click());
}


/* ============================================================
   مولّد Word (.docx) من غير أي مكتبة خارجية
   ZIP (store) + WordprocessingML — الملف بيفتح في Word نضيف
   ============================================================ */

/* ---------- CRC32 ---------- */
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(u8) {
  let c = 0xFFFFFFFF;
  for (let i = 0; i < u8.length; i++) c = CRC_TABLE[(c ^ u8[i]) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}
const enc = s => new TextEncoder().encode(s);

/* ---------- ZIP (store, no compression) ---------- */
function zipStore(files) {
  const chunks = [];
  const central = [];
  let offset = 0;
  const now = new Date();
  const dosTime = ((now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() / 2)) & 0xFFFF;
  const dosDate = (((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate()) & 0xFFFF;

  files.forEach(f => {
    const nameBytes = enc(f.name);
    const data = f.data instanceof Uint8Array ? f.data : enc(String(f.data));
    const crc = crc32(data);

    const lh = new Uint8Array(30 + nameBytes.length);
    const dv = new DataView(lh.buffer);
    dv.setUint32(0, 0x04034b50, true);
    dv.setUint16(4, 20, true);
    dv.setUint16(6, 0x0800, true);   // UTF-8 names
    dv.setUint16(8, 0, true);        // stored
    dv.setUint16(10, dosTime, true);
    dv.setUint16(12, dosDate, true);
    dv.setUint32(14, crc, true);
    dv.setUint32(18, data.length, true);
    dv.setUint32(22, data.length, true);
    dv.setUint16(26, nameBytes.length, true);
    dv.setUint16(28, 0, true);
    lh.set(nameBytes, 30);

    chunks.push(lh, data);

    const cd = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(cd.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, dosTime, true);
    cv.setUint16(14, dosDate, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, data.length, true);
    cv.setUint32(24, data.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint32(42, offset, true);
    cd.set(nameBytes, 46);
    central.push(cd);

    offset += lh.length + data.length;
  });

  const cdSize = central.reduce((a, b) => a + b.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, cdSize, true);
  ev.setUint32(16, offset, true);

  const all = chunks.concat(central, [eocd]);
  const total = all.reduce((a, b) => a + b.length, 0);
  const out = new Uint8Array(total);
  let p = 0;
  all.forEach(a => { out.set(a, p); p += a.length; });
  return out;
}

/* ---------- WordML helpers ---------- */
const X = s => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&apos;')
  .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '');

const FONT = 'Arial';

function rpr(o) {
  o = o || {};
  let s = '<w:rPr>';
  s += `<w:rFonts w:ascii="${FONT}" w:hAnsi="${FONT}" w:cs="${FONT}"/>`;
  if (o.bold) s += '<w:b/><w:bCs/>';
  if (o.italic) s += '<w:i/>';
  if (o.size) s += `<w:sz w:val="${o.size}"/><w:szCs w:val="${o.size}"/>`;
  if (o.color) s += `<w:color w:val="${o.color}"/>`;
  if (o.rtl) s += '<w:rtl/>';
  s += '</w:rPr>';
  return s;
}
function run(text, o) {
  o = o || {};
  const parts = String(text).split('\n');
  return parts.map((p, i) =>
    `<w:r>${rpr(o)}${i ? '<w:br/>' : ''}<w:t xml:space="preserve">${X(p)}</w:t></w:r>`
  ).join('');
}
function para(text, o) {
  o = o || {};
  let pPr = '<w:pPr>';
  if (o.rtl) pPr += '<w:bidi/>';
  if (o.align) pPr += `<w:jc w:val="${o.align}"/>`;
  if (o.before != null || o.after != null) pPr += `<w:spacing w:before="${o.before || 0}" w:after="${o.after || 0}" w:line="${o.line || 276}" w:lineRule="auto"/>`;
  if (o.shade) pPr += `<w:shd w:val="clear" w:color="auto" w:fill="${o.shade}"/>`;
  if (o.border) pPr += '<w:pBdr><w:bottom w:val="single" w:sz="6" w:space="1" w:color="1E4D42"/></w:pBdr>';
  if (o.indent) pPr += `<w:ind w:right="${o.indent}"/>`;
  if (o.tabs) pPr += o.tabs;
  pPr += '</w:pPr>';
  const runs = Array.isArray(text) ? text.map(r => run(r.t, r)).join('') : run(text, o);
  return `<w:p>${pPr}${runs}</w:p>`;
}
function table(rows, widths, o) {
  o = o || {};
  const grid = widths.map(w => `<w:gridCol w:w="${w}"/>`).join('');
  const body = rows.map(r => `<w:tr>${r.map((c, i) => `<w:tc><w:tcPr><w:tcW w:w="${widths[i]}" w:type="dxa"/>
    ${o.borders === false ? '<w:tcBorders><w:top w:val="nil"/><w:bottom w:val="nil"/><w:left w:val="nil"/><w:right w:val="nil"/></w:tcBorders>' : ''}
    </w:tcPr>${para(c, { size: o.size || 21, rtl: isArabic(c) })}</w:tc>`).join('')}</w:tr>`).join('');
  return `<w:tbl><w:tblPr><w:tblW w:w="0" w:type="auto"/>
    ${o.borders === false ? '<w:tblBorders><w:top w:val="nil"/><w:left w:val="nil"/><w:bottom w:val="nil"/><w:right w:val="nil"/><w:insideH w:val="nil"/><w:insideV w:val="nil"/></w:tblBorders>' : '<w:tblBorders><w:top w:val="single" w:sz="4" w:color="B9C8BF"/><w:left w:val="single" w:sz="4" w:color="B9C8BF"/><w:bottom w:val="single" w:sz="4" w:color="B9C8BF"/><w:right w:val="single" w:sz="4" w:color="B9C8BF"/><w:insideH w:val="single" w:sz="4" w:color="D6E2DB"/><w:insideV w:val="single" w:sz="4" w:color="D6E2DB"/></w:tblBorders>'}
    </w:tblPr><w:tblGrid>${grid}</w:tblGrid>${body}</w:tbl>`;
}
function pageBreak() { return '<w:p><w:r><w:br w:type="page"/></w:r></w:p>'; }

/* ---------- الملف نفسه ---------- */
const CONTENT_TYPES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
<Default Extension="xml" ContentType="application/xml"/>
<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
<Override PartName="/word/header1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/>
<Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/>
<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>
<Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>
</Types>`;

const RELS = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>
<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/>
</Relationships>`;

const DOC_RELS = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="header1.xml"/>
<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/>
</Relationships>`;

const STYLES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
<w:docDefaults><w:rPrDefault><w:rPr>
<w:rFonts w:ascii="${FONT}" w:hAnsi="${FONT}" w:cs="${FONT}"/>
<w:sz w:val="22"/><w:szCs w:val="22"/>
</w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="40" w:line="264" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>
<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>
</w:styles>`;

function headerXml(paper) {
  const t = paper.title || ('English Exam — ' + GAR(paper.grade));
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:hdr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
${para([{ t: 'The Infinity Series  ·  MA  ·  Mr. Mohamed Abdulhady', bold: true, size: 18, color: '1E4D42' }], { align: 'center', after: 0 })}
${para([{ t: t, size: 17, color: '5C6157' }], { align: 'center', after: 0, border: true })}
</w:hdr>`;
}
function footerXml(paper) {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:ftr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<w:p><w:pPr><w:jc w:val="center"/></w:pPr>
<w:r><w:rPr><w:rFonts w:ascii="${FONT}" w:hAnsi="${FONT}" w:cs="${FONT}"/><w:sz w:val="16"/><w:color w:val="5C6157"/></w:rPr><w:t xml:space="preserve">The Infinity Series — page </w:t></w:r>
<w:fldSimple w:instr=" PAGE "><w:r><w:rPr><w:rFonts w:ascii="${FONT}" w:hAnsi="${FONT}"/><w:sz w:val="16"/></w:rPr><w:t>1</w:t></w:r></w:fldSimple>
</w:p></w:ftr>`;
}

function coreXml(paper) {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
<dc:title>${X(paper.title || '')}</dc:title><dc:creator>Mr. Mohamed Abdulhady</dc:creator>
<cp:lastModifiedBy>Mr. Mohamed Abdulhady</cp:lastModifiedBy>
<dcterms:created xsi:type="dcterms:W3CDTF">${new Date().toISOString()}</dcterms:created>
</w:cp:coreProperties>`.replace('</w:cp:coreProperties>', '</cp:coreProperties>');
}
const APP_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>Infinity Question Bank</Application></Properties>`;

/* المحتوى: ورقة الامتحان أو مفتاح الإجابة */
function twoCol(left, right) {
  const w = 5300;
  const cell = c => `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/><w:tcMar><w:right w:w="220" w:type="dxa"/><w:left w:w="220" w:type="dxa"/></w:tcMar></w:tcPr>${c || para('')}</w:tc>`;
  return `<w:tbl><w:tblPr><w:tblW w:w="0" w:type="auto"/><w:tblLayout w:type="fixed"/>
    <w:tblBorders><w:top w:val="nil"/><w:left w:val="nil"/><w:bottom w:val="nil"/><w:right w:val="nil"/><w:insideH w:val="nil"/><w:insideV w:val="single" w:sz="4" w:color="CFDCD4"/></w:tblBorders>
    </w:tblPr><w:tblGrid><w:gridCol w:w="${w}"/><w:gridCol w:w="${w}"/></w:tblGrid>
    <w:tr>${cell(left)}${cell(right)}</w:tr></w:tbl>`;
}

function bodyXml(paper, mode) {
  const out = [];
  const dout = [];
  const isKey = mode === 'key';
  out.push(para([{ t: (paper.title || 'English Exam'), bold: true, size: 30, color: '16382F' }], { align: 'center', after: 40, rtl: false }));
  out.push(para([{ t: GAR(paper.grade) + '  ·  ' + (paper.date || todayISO()) + '  ·  ' + (isKey ? 'Answer Key' : 'Total: ' + paper.totalMarks + ' marks'), size: 18, color: '5C6157' }], { align: 'center', after: 120, rtl: true }));

  if (!isKey && !paper.booklet) {
    out.push(table([['Name: …………………………………', 'Class: ………………', 'Mark: ………… / ' + paper.totalMarks]], [4200, 2600, 2200], { size: 19 }));
    out.push(para('', { after: 40 }));
  }

  let n = 0;
  paperBlocks(paper).forEach(b => {
    out.push(para([{ t: (b.en || '') + '   (' + b.marks + ' marks)', bold: true, size: 24, color: '16382F' }],
      { shade: 'EEF3EF', after: 60, before: 140 }));
    b.items.forEach((it, idx) => {
      const q = it.q;
      it._i = idx;
      n++;
      if (isKey) {
        out.push(para([{ t: n + '. ', bold: true, size: 21 }, { t: String(q.answer || '—'), size: 21 }],
          { rtl: isArabic(q.answer), after: 40 }));
      } else {
        out.push(para([{ t: n + '. ', bold: true, size: 21, color: '8A3A32' }, { t: (q.text || '').replace(/\n+/g, '  '), size: 21 }],
          { rtl: isArabic(q.text), after: 40 }));
        if (q.choices && q.choices.length) {
          const cells = [];
          for (let i = 0; i < q.choices.length; i += 2) {
            const row = [];
            for (let k = i; k < i + 2; k++) row.push(k < q.choices.length ? ('abcd'[k] + ') ' + q.choices[k]) : '');
            cells.push(row);
          }
          out.push(table(cells, [4600, 4600], { borders: false, size: 20 }));
        } else if (LINES_TYPES.includes(it.type)) {
          const lines = Math.max(1, Math.min(4, Math.round(it.qmarks ? (it.qmarks[it._i] || 1) : it.marks)));
          for (let i = 0; i < lines; i++) out.push(para('……………………………………………………………………………………………………………', { size: 20, color: '9AA093', after: 60 }));
        }
        out.push(para('', { after: 20 }));
      }
    });
  });

  // مفتاح الإجابة في آخر الملزمة
  if (paper.withKey && !isKey) {
    out.push(pageBreak());
    out.push(para([{ t: 'Answer Key', bold: true, size: 30, color: '16382F' }], { align: 'center', after: 80 }));
    let kn = 0;
    paperBlocks(paper).forEach(b => {
      const t = T(b.sections[0].type);
      out.push(para([{ t: (b.en || t.ar), bold: true, size: 22, color: '16382F' }], { shade: 'EEF3EF', after: 50, before: 110 }));
      b.items.forEach(it => {
        kn++;
        out.push(para([{ t: kn + '. ', bold: true, size: 20 }, { t: String(it.q.answer || '—'), size: 20 }], { rtl: isArabic(it.q.answer), after: 40 }));
      });
    });
  }

  // بلوك التسميع
  if (paper.dict) {
    const dparts = [['ar2en', 'Write the English word', 'ar'], ['en2ar', 'Write the Arabic meaning', 'en']];
    let dn = 0;
    dparts.forEach(([k, title, label]) => {
      const arr = (paper.dict.parts || {})[k] || [];
      if (!arr.length) return;
      dout.push(para([{ t: title + '   (' + arr.length + ' words)', bold: true, size: 22, color: '16382F' }],
        { shade: 'EEF3EF', after: 50, before: 110 }));
      arr.forEach(w => {
        dn++;
        const prompt = label === 'ar' ? w.ar : w.en;
        const ans = isKey ? (label === 'ar' ? w.en : w.ar) : '…………………………………………………………';
        dout.push(para([{ t: dn + '. ', bold: true, size: 20, color: '8A3A32' }, { t: prompt + '   ' , size: 20, rtl: label === 'ar' }, { t: '  ' + ans, size: 20 }], { rtl: label === 'ar', after: 60 }));
      });
    });
  }
  const land = paper.orientation === 'landscape';
  const body = paper.content === 'both'
    ? twoCol(out.join(''), dout.join(''))
    : (paper.content === 'dict' ? dout.join('') : out.join('') + dout.join(''));
  const sect = `<w:sectPr><w:headerReference w:type="default" r:id="rId2"/><w:footerReference w:type="default" r:id="rId3"/>
    <w:pgSz w:w="${land ? 16838 : 11906}" w:h="${land ? 11906 : 16838}"${land ? ' w:orient="landscape"' : ''}/><w:pgMar w:top="850" w:right="800" w:bottom="850" w:left="800" w:header="450" w:footer="400" w:gutter="0"/></w:sectPr>`;
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<w:body>${body}${sect}</w:body></w:document>`;
}

function buildExamDocx(paper, mode) {
  const files = [
    { name: '[Content_Types].xml', data: CONTENT_TYPES },
    { name: '_rels/.rels', data: RELS },
    { name: 'word/document.xml', data: bodyXml(paper, mode) },
    { name: 'word/styles.xml', data: STYLES },
    { name: 'word/header1.xml', data: headerXml(paper) },
    { name: 'word/footer1.xml', data: footerXml(paper) },
    { name: 'word/_rels/document.xml.rels', data: DOC_RELS },
    { name: 'docProps/core.xml', data: coreXml(paper) },
    { name: 'docProps/app.xml', data: APP_XML }
  ];
  const zip = zipStore(files);
  return new Blob([zip], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
}


/* ============================================================
   تسميع الكلمات — جدول كلمات منفصل + مولّد ورقة تسميع
   ============================================================ */
const WLS = 'qbank.v1';   // نفس قاعدة البيانات (DB.words)

if (!DB.words) { DB.words = []; }
const WUI = { grade: 'm1', school: 'gov', dir: 'ar2en', count: 10, q: '', selUnits: new Set(), selLessons: new Set(), paper: null };

/* ---------- شاشة الكلمات ---------- */
routes.words = () => {
  const words = DB.words.slice().reverse().filter(w => {
    if (WUI.grade && w.grade !== WUI.grade) return false;
    if (WUI.q) {
      const s = (w.en + ' ' + w.ar + ' ' + (w.unit || '') + ' ' + (w.lesson || '')).toLowerCase();
      if (!s.includes(WUI.q.toLowerCase())) return false;
    }
    return true;
  });
  const all = DB.words.filter(w => w.grade === WUI.grade).length;
  return `
  <div class="page-head">
    <div class="page-title">تسميع الكلمات</div>
    <div class="page-sub">${all} كلمة في ${esc(GAR(WUI.grade))} · ${DB.words.length} في كل الصفوف</div>
  </div>
  <div class="frow" style="margin-bottom:9px">
    <div class="fld"><label>الصف</label>
      <select id="w-grade">${GRADES.map(g => `<option value="${g.id}" ${WUI.grade === g.id ? 'selected' : ''}>${g.ar}</option>`).join('')}</select>
    </div>
    <div class="fld"><label>بحث</label><input id="w-q" value="${esc(WUI.q)}" placeholder="كلمة…"></div>
  </div>
  <div class="card tight" style="margin-bottom:10px">
    <div class="rowbtns">
      <button class="btn sm" data-act="wadd">ضيف كلمة</button>
      <button class="btn btn-ghost sm" data-act="wpaste">لصق قايمة كلمات</button>
      <button class="btn btn-ghost sm" data-act="goto" data-to="#dict">ولّد ورقة تسميع</button>
    </div>
  </div>
  ${words.length ? `<div class="spec" style="display:block">
    <div class="sh" style="grid-template-columns:1fr 1fr 70px"><div>English</div><div>العربي</div><div>الدرس</div></div>
    ${words.slice(0, 200).map(w => `<div class="sr" style="grid-template-columns:1fr 1fr 70px">
      <div class="nm" style="direction:ltr">${esc(w.en)}</div>
      <div class="nm" style="direction:rtl">${esc(w.ar)}</div>
      <div class="av" style="text-align:center">${esc(w.lesson || w.unit || '—')}</div>
    </div>`).join('')}
  </div>` : '<div class="card tight"><div class="empty">مفيش كلمات في الصف ده</div></div>'}
  <div class="savenote">الكلمات متخزنة على الجهاز مع باقي البنك، وليها نفس التصنيف (صف/وحدة/درس)</div>`;
};

routes.after_words = () => {
  const g = $('#w-grade'); if (g) g.addEventListener('change', () => { WUI.grade = g.value; route(); });
  const q = $('#w-q'); if (q) q.addEventListener('input', () => { WUI.q = q.value; route(); const n = $('#w-q'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } });
};

/* ---------- مولّد التسميع ---------- */
function dictPool() {
  return DB.words.filter(w => w.grade === WUI.grade
    && (!WUI.selUnits.size || WUI.selUnits.has(w.unit))
    && (!WUI.selLessons.size || WUI.selLessons.has(w.lesson)));
}

routes.dict = () => {
  const pool = dictPool();
  const units = [...new Set(DB.words.filter(w => w.grade === WUI.grade).map(w => w.unit).filter(Boolean))].sort();
  const lessons = [...new Set(DB.words.filter(w => w.grade === WUI.grade).map(w => w.lesson).filter(Boolean))].sort();
  [...WUI.selUnits].forEach(u => { if (!units.includes(u)) WUI.selUnits.delete(u); });
  [...WUI.selLessons].forEach(l => { if (!lessons.includes(l)) WUI.selLessons.delete(l); });
  const dirs = [['ar2en', 'عربي → إنجليزي'], ['en2ar', 'إنجليزي → عربي'], ['mix', 'مختلط']];
  return `
  <div class="page-head">
    <div class="page-title">ورقة تسميع</div>
    <div class="page-sub">${pool.length} كلمة في النطاق المختار</div>
  </div>
  <div class="fld" style="margin-bottom:10px"><label>الصف</label>
    <select id="d-grade">${GRADES.map(g => `<option value="${g.id}" ${WUI.grade === g.id ? 'selected' : ''}>${g.ar}</option>`).join('')}</select>
  </div>
  ${units.length ? `<div class="sechead"><h2>الوحدات</h2></div>
  <div class="filters">
    <button class="chip" data-act="wunit" data-u="" aria-pressed="${!WUI.selUnits.size}">كل المنهج</button>
    ${units.map(u => `<button class="chip" data-act="wunit" data-u="${esc(u)}" aria-pressed="${WUI.selUnits.has(u)}">${esc(u)}</button>`).join('')}
  </div>` : ''}
  ${lessons.length ? `<div class="sechead"><h2>الدروس</h2></div>
  <div class="filters">
    <button class="chip" data-act="wlesson" data-u="" aria-pressed="${!WUI.selLessons.size}">كل الدروس</button>
    ${lessons.map(u => `<button class="chip" data-act="wlesson" data-u="${esc(u)}" aria-pressed="${WUI.selLessons.has(u)}">${esc(u)}</button>`).join('')}
  </div>` : ''}
  <div class="sechead"><h2>الاتجاه</h2></div>
  <div class="filters">
    ${dirs.map(d => `<button class="chip" data-act="wdir" data-u="${d[0]}" aria-pressed="${WUI.dir === d[0]}">${d[1]}</button>`).join('')}
  </div>
  <div class="fld" style="margin:12px 0"><label>عدد الكلمات</label>
    <input id="d-count" type="number" min="1" max="60" value="${WUI.count}">
  </div>
  <button class="btn btn-block bigbtn" data-act="gdict">ولّد ورقة التسميع</button>
  ${pool.length < WUI.count ? `<div class="warnline">عندك ${pool.length} كلمة بس في النطاق ده — الورقة هتطلع بالمتاح.</div>` : ''}
  <div class="savenote">الورقة بتطلع بعمودين: الكلمة والفراغ، ومعاها ورقة إجابات</div>`;
};

routes.after_dict = () => {
  const g = $('#d-grade'); if (g) g.addEventListener('change', () => { WUI.grade = g.value; WUI.selUnits.clear(); WUI.selLessons.clear(); route(); });
  const c = $('#d-count'); if (c) c.addEventListener('input', () => { WUI.count = clampInt(c.value, 1, 60); });
};

function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[a[i], a[j]] = [a[j], a[i]]; } return a; }

function genDict() {
  const pool = dictPool().slice();
  if (!pool.length) return null;
  shuffle(pool);
  const n = Math.min(WUI.count, pool.length);
  let picked = pool.slice(0, n);
  // توازن على الدروس لو «كل المنهج»
  const parts = { en2ar: [], ar2en: [] };
  picked.forEach((w, i) => {
    let d = WUI.dir;
    if (d === 'mix') d = i % 2 ? 'en2ar' : 'ar2en';
    parts[d].push(w);
  });
  return {
    id: uid('d_'), grade: WUI.grade, date: todayISO(),
    dir: WUI.dir, parts: parts, total: picked.length,
    title: 'Vocabulary Dictation'
  };
}

function dictPaperHTML(p, mode) {
  const isKey = mode === 'key';
  const rows = [];
  let n = 0;
  const part = (arr, title, promptLabel) => {
    if (!arr.length) return '';
    const body = arr.map(w => {
      n++;
      const prompt = promptLabel === 'ar' ? w.ar : w.en;
      const pc = promptLabel === 'ar' ? 'ar' : 'en';
      const ac = promptLabel === 'ar' ? 'en' : 'ar';
      return `<tr><td class="dn">${n}</td><td class="${pc}">${esc(prompt)}</td><td class="dblank ${ac}">${isKey ? esc(promptLabel === 'ar' ? w.en : w.ar) : ''}</td></tr>`;
    }).join('');
    return `<div class="sec"><h3>${esc(title)}<span>${arr.length} words</span></h3>
      <table class="dtable"><thead><tr><th>#</th><th class="${promptLabel === 'ar' ? 'ar' : 'en'}">${promptLabel === 'ar' ? 'الكلمة بالعربي' : 'Word'}</th><th class="${promptLabel === 'ar' ? 'en' : 'ar'}">${promptLabel === 'ar' ? 'Write it in English' : 'اكتب المعنى بالعربي'}</th></tr></thead>
      <tbody>${body}</tbody></table></div>`;
  };
  return `<div class="paper">
    <div class="wm">${wmTiles()}</div>
    <div class="ph">
      <div class="pl">The Infinity Series<br><span style="font-weight:600;color:#5c6157">English</span></div>
      <div class="pmark"><span class="inf">&#8734;</span><span class="ma">MA</span></div>
      <div class="pr">محمد عبد الهادي<br>${esc(GAR(p.grade))}</div>
    </div>
    <h1 class="pt">${esc(p.title)}${isKey ? ' — Answers' : ''}</h1>
    <div class="psub">${esc(GAR(p.grade))} · ${esc(fmtDate(p.date))}</div>
    ${isKey ? '' : `<div class="pmeta">
      <div><i>Name:</i> ………………………………………</div><div><i>Class:</i> ……………………</div>
      <div><i>Date:</i> ………………………………………</div><div><i>Total:</i> ${p.total} words</div>
    </div>`}
    ${part(p.parts.ar2en, 'Write the English word', 'ar')}
    ${part(p.parts.en2ar, 'Write the Arabic meaning', 'en')}
    <div class="pfoot"><span>The Infinity Series · MA</span><span>${esc(GAR(p.grade))}</span></div>
  </div>`;
}

routes.dictpaper = () => {
  const p = WUI.paper;
  if (!p) return '<div class="empty">مفيش ورقة تسميع — روح للمولّد</div>';
  return `
  <div class="page-head noprint"><div class="page-title">ورقة التسميع</div>
    <div class="page-sub">${esc(GAR(p.grade))} · ${p.total} كلمة</div></div>
  <div class="rowbtns noprint" style="margin-bottom:10px">
    <button class="btn sm" data-act="printdict">طباعة / PDF</button>
    <button class="btn btn-ghost sm" data-act="goto" data-to="#dictkey">ورقة الإجابات</button>
    <button class="btn btn-ghost sm" data-act="goto" data-to="#dict">المولّد</button>
  </div>
  <div class="paperwrap">${dictPaperHTML(p, 'paper')}</div>`;
};

routes.dictkey = () => {
  const p = WUI.paper;
  if (!p) return '<div class="empty">مفيش ورقة</div>';
  return `
  <div class="page-head noprint"><div class="page-title">ورقة الإجابات</div>
    <div class="page-sub">${esc(GAR(p.grade))} · ${p.total} كلمة</div></div>
  <div class="rowbtns noprint" style="margin-bottom:10px">
    <button class="btn sm" data-act="printdict">طباعة / PDF</button>
    <button class="btn btn-ghost sm" data-act="goto" data-to="#dictpaper">ورقة التسميع</button>
  </div>
  <div class="paperwrap">${dictPaperHTML(p, 'key')}</div>`;
};

/* بلوك التسميع جوه ورقة الامتحان (الاتنين مع بعض) */
function dictBlockHTML(dict, isKey) {
  let n = 0;
  const part = (arr, title, promptLabel) => {
    if (!arr.length) return '';
    const body = arr.map(w => {
      n++;
      const prompt = promptLabel === 'ar' ? w.ar : w.en;
      const pc = promptLabel === 'ar' ? 'ar' : 'en';
      const ac = promptLabel === 'ar' ? 'en' : 'ar';
      return `<tr><td class="dn">${n}</td><td class="${pc}">${esc(prompt)}</td><td class="dblank ${ac}">${isKey ? esc(promptLabel === 'ar' ? w.en : w.ar) : ''}</td></tr>`;
    }).join('');
    return `<div class="sec"><h3>${esc(title)}<span>${arr.length} words</span></h3>
      <table class="dtable"><thead><tr><th>#</th><th class="${promptLabel === 'ar' ? 'ar' : 'en'}">${promptLabel === 'ar' ? 'الكلمة بالعربي' : 'Word'}</th><th class="${promptLabel === 'ar' ? 'en' : 'ar'}">${promptLabel === 'ar' ? 'Write it in English' : 'اكتب المعنى بالعربي'}</th></tr></thead>
      <tbody>${body}</tbody></table></div>`;
  };
  return part(dict.parts.ar2en, 'Write the English word', 'ar')
    + part(dict.parts.en2ar, 'Write the Arabic meaning', 'en');
}

/* ---------- أفعال الكلمات ---------- */
const VACT = {
  wunit(d) { const u = d.u || ''; if (!u) WUI.selUnits.clear(); else if (WUI.selUnits.has(u)) WUI.selUnits.delete(u); else WUI.selUnits.add(u); route(); },
  wlesson(d) { const u = d.u || ''; if (!u) WUI.selLessons.clear(); else if (WUI.selLessons.has(u)) WUI.selLessons.delete(u); else WUI.selLessons.add(u); route(); },
  wdir(d) { WUI.dir = d.u; route(); },
  gdict() {
    const p = genDict();
    if (!p) { toast('مفيش كلمات — ضيف كلمات الأول'); return; }
    WUI.paper = p; go('#dictpaper');
  },
  printdict() { window.print(); },
  wadd() {
    openSheet(`<div class="sheet-grab"></div><h3>كلمة جديدة</h3>
      <div class="fld"><label>English</label><input id="wn-en" placeholder="apple"></div>
      <div class="fld"><label>العربي</label><input id="wn-ar" placeholder="تفاحة"></div>
      <div class="frow">
        <div class="fld"><label>الوحدة</label><input id="wn-unit" placeholder="Unit 1"></div>
        <div class="fld"><label>الدرس</label><input id="wn-lesson" placeholder="Lesson 1"></div>
      </div>
      <div class="sheet-actions">
        <button class="btn btn-ghost" data-close="1">إلغاء</button>
        <button class="btn" data-act="wsave">حفظ</button>
      </div>`);
  },
  wsave() {
    const en = $('#wn-en').value.trim(), ar = $('#wn-ar').value.trim();
    if (!en) { toast('اكتب الكلمة'); return; }
    DB.words.push({ id: uid('w_'), grade: WUI.grade, school: WUI.school || 'gov', unit: $('#wn-unit').value.trim(), lesson: $('#wn-lesson').value.trim(), en, ar, created: new Date().toISOString() });
    saveDB(true); closeSheet(); route(); toast('اتحفظت');
  },
  wpaste() {
    openSheet(`<div class="sheet-grab"></div><h3>لصق قايمة كلمات</h3>
      <div class="sheet-hint">سطر لكل كلمة: <b>apple = تفاحة</b> أو <b>apple - تفاحة</b> أو مفصولة بـ Tab.</div>
      <textarea id="wp-text" class="pastebox" style="min-height:150px" placeholder="apple = تفاحة
book = كتاب"></textarea>
      <div class="frow" style="margin-top:8px">
        <div class="fld"><label>الوحدة</label><input id="wp-unit" placeholder="Unit 1"></div>
        <div class="fld"><label>الدرس</label><input id="wp-lesson" placeholder="Lesson 1"></div>
      </div>
      <div class="sheet-actions">
        <button class="btn btn-ghost" data-close="1">إلغاء</button>
        <button class="btn" data-act="wpsave">حفظ الكل</button>
      </div>`);
  },
  wpsave() {
    const raw = $('#wp-text').value || '';
    const unit = $('#wp-unit').value.trim(), lesson = $('#wp-lesson').value.trim();
    const rows = raw.split('\n').map(l => l.trim()).filter(Boolean);
    let n = 0;
    rows.forEach(line => {
      const parts = line.split(/\t|=|–|—|\s+-\s+|\s*:\s*/).map(s => s.trim()).filter(Boolean);
      if (parts.length < 2) return;
      DB.words.push({ id: uid('w_'), grade: WUI.grade, school: WUI.school || 'gov', unit, lesson, en: parts[0], ar: parts.slice(1).join(' '), created: new Date().toISOString() });
      n++;
    });
    saveDB(true); closeSheet(); route();
    toast(n ? 'اتحفظوا ' + n + ' كلمة' : 'مفيش سطور مفهومة');
  }
};

const _ACT_v = ACT;
ACT = function (act, d, el) {
  if (VACT[act]) return VACT[act](d, el);
  return _ACT_v(act, d, el);
};


/* ============================================================
   تنضيف المكرر — يلاقي الأسئلة المتشابهة ويشيل اللي مش عايزه
   ============================================================ */
function normQ(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/[\u064B-\u0652\u0640]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
function tokensOf(s) { return new Set(normQ(s).split(' ').filter(w => w.length > 1)); }
function containSim(a, b) {
  // نسبة كلمات الأصغر الموجودة في الأكبر (تحمّل الزيادة والنقص البسيط)
  const A = tokensOf(a), B = tokensOf(b);
  if (!A.size || !B.size) return 0;
  let inter = 0;
  A.forEach(w => { if (B.has(w)) inter++; });
  return inter / Math.min(A.size, B.size);
}

function findDupeGroups(gradeFilter) {
  const out = [];
  const byKey = new Map();
  DB.questions.forEach(q => {
    if (gradeFilter && q.grade !== gradeFilter) return;
    const k = q.grade + '|' + q.type;
    if (!byKey.has(k)) byKey.set(k, []);
    byKey.get(k).push(q);
  });
  byKey.forEach(list => {
    const n = list.length;
    if (n < 2) return;
    const parent = Array.from({ length: n }, (_, i) => i);
    const find = i => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; };
    const uni = (a, b) => { const ra = find(a), rb = find(b); if (ra !== rb) parent[rb] = ra; };
    const toks = list.map(q => normQ(q.text));
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        if (toks[i] === toks[j]) { uni(i, j); continue; }
        const shortA = toks[i].length, shortB = toks[j].length;
        if (Math.min(shortA, shortB) / Math.max(shortA, shortB) < 0.5) continue; // فرق طول كبير
        if (containSim(list[i].text, list[j].text) >= 0.8) uni(i, j);
      }
    }
    const groups = new Map();
    for (let i = 0; i < n; i++) {
      const r = find(i);
      if (!groups.has(r)) groups.set(r, []);
      groups.get(r).push(list[i]);
    }
    groups.forEach(g => { if (g.length > 1) out.push(g); });
  });
  return out.sort((a, b) => b.length - a.length);
}

const DUI = { grade: '', groups: null, sel: new Set(), scanned: false };

routes.dupes = () => {
  if (!DUI.scanned) { DUI.groups = findDupeGroups(DUI.grade); DUI.scanned = true; DUI.sel = defaultDupeSel(DUI.groups); }
  const groups = DUI.groups || [];
  const totalDupes = groups.reduce((a, g) => a + g.length - 1, 0);
  return `
  <div class="page-head">
    <div class="page-title">تنضيف المكرر</div>
    <div class="page-sub">${groups.length ? groups.length + ' مجموعة متشابهة · ' + totalDupes + ' سؤال زيادة' : 'مفيش تكرار واضح'}</div>
  </div>
  <div class="frow" style="margin-bottom:9px">
    <div class="fld"><label>الصف</label>
      <select id="u-grade">
        <option value="">كل الصفوف</option>
        ${GRADES.map(g => `<option value="${g.id}" ${DUI.grade === g.id ? 'selected' : ''}>${g.ar}</option>`).join('')}
      </select>
    </div>
    <div class="fld"><label>&nbsp;</label>
      <button class="btn btn-ghost" data-act="rescan">افحص تاني</button>
    </div>
  </div>
  ${groups.length ? `
  <div class="rowbtns" style="margin-bottom:10px">
    <button class="btn sm" data-act="dupedel">احذف المختار (${DUI.sel.size})</button>
    <button class="btn btn-ghost sm" data-act="dupeselall">اختار كل الزيادة</button>
    <button class="btn btn-ghost sm" data-act="dupeselnone">شيل الاختيار</button>
  </div>
  ${groups.map((g, gi) => `
    <div class="rv">
      <div class="rvtop"><span class="rvnum">${gi + 1}</span>
        <span class="tiny" style="font-weight:700">${esc(T(g[0].type).ar)} · ${esc(GAR(g[0].grade))} · ${g.length} نسخ</span>
      </div>
      ${g.map(q => `<label class="duperow">
        <input type="checkbox" class="dupchk" data-id="${q.id}" ${DUI.sel.has(q.id) ? 'checked' : ''}>
        <span class="duptxt ${isArabic(q.text) ? 'ar' : ''}">${esc(q.text.slice(0, 220))}</span>
        <span class="dupmeta">${esc(q.unit || '—')}${q.lesson ? ' · ' + esc(q.lesson) : ''} · ${(q.uses || []).length ? 'استُخدم ' + q.uses.length : 'جديد'}</span>
      </label>`).join('')}
    </div>`).join('')}
  ` : `<div class="card tight"><div class="empty">مفيش أسئلة متشابهة في النطاق ده — تمام.</div></div>`}
  <div class="savenote">الحذف نهائي من البنك (الأسئلة اللي استُخدمت في امتحانات قديمة مش بتتأثر)</div>`;
};

function defaultDupeSel(groups) {
  const sel = new Set();
  (groups || []).forEach(g => {
    const sorted = g.slice().sort((a, b) => (b.uses || []).length - (a.uses || []).length
      || new Date(a.created || 0) - new Date(b.created || 0));
    sorted.slice(1).forEach(q => sel.add(q.id));
  });
  return sel;
}

routes.after_dupes = () => {
  const g = $('#u-grade');
  if (g) g.addEventListener('change', () => { DUI.grade = g.value; DUI.scanned = false; DUI.sel = new Set(); route(); });
  $$('.dupchk').forEach(chk => chk.addEventListener('change', () => {
    if (chk.checked) DUI.sel.add(chk.dataset.id); else DUI.sel.delete(chk.dataset.id);
    const b = document.querySelector('[data-act="dupedel"]');
    if (b) b.textContent = 'احذف المختار (' + DUI.sel.size + ')';
  }));
};

const DACT = {
  rescan() { DUI.scanned = false; DUI.sel = new Set(); route(); },
  dupeselall() { DUI.sel = defaultDupeSel(DUI.groups); route(); },
  dupeselnone() { DUI.sel = new Set(); route(); },
  dupedel() {
    const n = DUI.sel.size;
    if (!n) { toast('مفيش حاجة مختارة'); return; }
    openSheet(`<div class="sheet-grab"></div><h3>حذف ${n} سؤال؟</h3>
      <div class="sheet-hint">هيتشالوا من البنك نهائي. الأسئلة اللي استُخدمت في امتحانات قديمة مش بتتأثر.</div>
      <div class="sheet-actions"><button class="btn btn-ghost" data-close="1">إلغاء</button>
      <button class="btn" style="background:#8a3a32;border-color:#8a3a32" data-act="dupedel2">احذف</button></div>`);
  },
  dupedel2() {
    const n = DUI.sel.size;
    DB.questions = DB.questions.filter(q => !DUI.sel.has(q.id));
    saveDB(true); DUI.sel = new Set(); DUI.scanned = false;
    closeSheet(); toast('اتحذفوا ' + n + ' سؤال'); route();
  }
};

const _ACT_d = ACT;
ACT = function (act, d, el) {
  if (DACT[act]) return DACT[act](d, el);
  return _ACT_d(act, d, el);
};


/* ============================================================
   مؤشر التغطية — أي درس فيه أسئلة قليلة
   ============================================================ */
const CUI = { grade: 'm1', min: 3 };

function coverageRows(grade) {
  const qs = DB.questions.filter(q => q.grade === grade);
  const ws = (DB.words || []).filter(w => w.grade === grade);
  const map = new Map();
  const keyOf = (u, l) => (u || '—') + '\u0001' + (l || '—');
  const touch = (u, l) => {
    const k = keyOf(u, l);
    if (!map.has(k)) map.set(k, { unit: u || '—', lesson: l || '—', q: 0, w: 0, types: {} });
    return map.get(k);
  };
  qs.forEach(q => { const r = touch(q.unit, q.lesson); r.q++; r.types[q.type] = (r.types[q.type] || 0) + 1; });
  ws.forEach(w => { const r = touch(w.unit, w.lesson); r.w++; });
  const rows = [...map.values()].sort((a, b) =>
    String(a.unit).localeCompare(String(b.unit)) || String(a.lesson).localeCompare(String(b.lesson)));
  rows.forEach(r => {
    r.state = r.q === 0 ? 'empty' : (r.q < CUI.min ? 'thin' : (r.q < CUI.min * 2 ? 'ok' : 'good'));
  });
  return rows;
}

routes.coverage = () => {
  const rows = coverageRows(CUI.grade);
  const totalQ = rows.reduce((a, r) => a + r.q, 0);
  const thin = rows.filter(r => r.state === 'thin' || r.state === 'empty');
  const label = { empty: 'مفيش أسئلة', thin: 'قليل', ok: 'مقبول', good: 'كويس' };
  return `
  <div class="page-head">
    <div class="page-title">مؤشر التغطية</div>
    <div class="page-sub">${rows.length} درس · ${totalQ} سؤال · ${thin.length} محتاج شغل</div>
  </div>
  <div class="frow" style="margin-bottom:10px">
    <div class="fld"><label>الصف</label>
      <select id="c-grade">${GRADES.map(g => `<option value="${g.id}" ${CUI.grade === g.id ? 'selected' : ''}>${g.ar}</option>`).join('')}</select>
    </div>
    <div class="fld"><label>حد «قليل»</label>
      <input id="c-min" type="number" min="1" max="20" value="${CUI.min}">
    </div>
  </div>
  ${rows.length ? `
  <div class="pstat">
    <div class="p"><b>${totalQ}</b><small>سؤال</small></div>
    <div class="p"><b>${rows.filter(r => r.state === 'good').length}</b><small>درس كويس</small></div>
    <div class="p"><b style="color:#8a6420">${rows.filter(r => r.state === 'thin' || r.state === 'ok').length}</b><small>محتاج زيادة</small></div>
    <div class="p"><b style="color:#8a3a32">${rows.filter(r => r.state === 'empty').length}</b><small>فاضي</small></div>
  </div>
  <div class="spec" style="display:block">
    <div class="sh" style="grid-template-columns:1fr 52px 52px 70px"><div>الوحدة / الدرس</div><div style="text-align:center">أسئلة</div><div style="text-align:center">كلمات</div><div style="text-align:center">الحالة</div></div>
    ${rows.map(r => `<div class="sr" style="grid-template-columns:1fr 52px 52px 70px">
      <div class="nm">${esc(r.lesson)}<small>${esc(r.unit)}${Object.keys(r.types).length ? ' · ' + Object.keys(r.types).map(t => T(t).ar.split(' ')[0]).slice(0, 3).join('، ') : ''}</small></div>
      <div class="av" style="text-align:center;font-weight:800;color:${r.state === 'empty' ? '#8a3a32' : (r.state === 'thin' ? '#8a6420' : '#1e4d42')}">${r.q}</div>
      <div class="av" style="text-align:center">${r.w}</div>
      <div class="av" style="text-align:center"><span class="pill ${r.state === 'good' ? 'ok' : (r.state === 'ok' ? 'gold' : 'red')}">${label[r.state]}</span></div>
    </div>`).join('')}
  </div>
  ${thin.length ? `<div class="warnline">أضعف الدروس: ${thin.slice(0, 5).map(r => esc(r.unit) + ' · ' + esc(r.lesson) + ' (' + r.q + ')').join(' — ')}</div>` : ''}
  <button class="btn btn-ghost btn-block" data-act="goto" data-to="#booklet" style="margin-top:10px">اعمل ملزمة لدرس ناقص</button>
  ` : '<div class="card tight"><div class="empty">مفيش أسئلة في الصف ده لسه</div></div>'}
  <div class="savenote">العدّاد بيعتمد على الوحدة والدرس اللي مسجلين على كل سؤال وكلمة</div>`;
};

routes.after_coverage = () => {
  const g = $('#c-grade');
  if (g) g.addEventListener('change', () => { CUI.grade = g.value; route(); });
  const m = $('#c-min');
  if (m) m.addEventListener('input', () => { CUI.min = clampInt(m.value, 1, 20); route(); });
};

const CACT = {};
const _ACT_c = ACT;
ACT = function (act, d, el) {
  if (CACT[act]) return CACT[act](d, el);
  return _ACT_c(act, d, el);
};


/* ============================================================
   نسخة الطلاب — ورقة إلكترونية بتصحّح نفسها (ملف HTML مستقل)
   ============================================================ */
function studentData(paper) {
  const items = [];
  let n = 0;
  paperBlocks(paper).forEach(b => {
    b.items.forEach(it => {
      n++;
      items.push({
        n: n,
        type: it.type,
        kind: b.kind,
        text: it.q.text,
        choices: (it.q.choices || []),
        answer: String(it.q.answer || ''),
        open: !!it.q.open,
        marks: it.marks
      });
    });
  });
  return {
    title: paper.title || 'English Exam',
    grade: GAR(paper.grade),
    date: paper.date,
    total: paper.totalMarks,
    items: items
  };
}

function buildStudentHTML(paper) {
  const d = studentData(paper);
  const json = JSON.stringify(d).replace(/</g, '\\u003c');
  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#1e4d42">
<title>${d.title} — ${d.grade}</title>
<style>
*{box-sizing:border-box}
body{margin:0;background:#f6f4ef;color:#1c231f;font-family:'Cairo',-apple-system,'Segoe UI',Tahoma,Arial,sans-serif;font-size:15px;line-height:1.7}
.wrap{max-width:720px;margin:0 auto;padding:0 0 90px}
header{background:#1e4d42;color:#f2efe6;padding:14px 16px;display:flex;align-items:center;gap:12px;position:sticky;top:0;z-index:5}
.mono{width:38px;height:38px;border-radius:9px;background:#16382f;border:1px solid #a9843c;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1;flex:0 0 auto}
.mono .i{font-size:9px;color:#d9b978}.mono .m{font-size:11px;font-weight:800;color:#f4f0e4}
.ht{font-size:15px;font-weight:800;line-height:1.35}
.hs{font-size:11px;color:#c6d8cf}
main{padding:14px}
.card{background:#fff;border:1px solid #e6e1d6;border-radius:12px;padding:13px;margin-bottom:10px}
.q{border-bottom:1px solid #efece3;padding:9px 0}
.q:last-child{border-bottom:0}
.qn{color:#8a3a32;font-weight:800;margin-inline-end:5px}
.qt{direction:ltr;text-align:left;unicode-bidi:plaintext;white-space:pre-wrap;display:block}
.qt.ar{direction:rtl;text-align:right}
.ch{display:grid;grid-template-columns:1fr 1fr;gap:6px 10px;margin-top:7px;direction:ltr}
.ch label{display:flex;gap:6px;align-items:flex-start;background:#faf9f4;border:1px solid #e6e1d6;border-radius:8px;padding:7px 9px;font-size:14px;cursor:pointer}
.ch label.sel{border-color:#1e4d42;background:#eef3ef}
.ch input{margin-top:3px;accent-color:#1e4d42}
textarea{width:100%;min-height:64px;border:1px solid #e6e1d6;border-radius:8px;padding:8px;font-family:inherit;font-size:14px;direction:ltr;text-align:left;margin-top:6px}
h3{font-size:13px;background:#eef3ef;border:1px solid #cfdcd4;border-right:4px solid #1e4d42;padding:6px 10px;border-radius:6px;margin:14px 0 8px;color:#16382f;display:flex;justify-content:space-between}
h3 span{font-size:11px;color:#5c6157}
input.name{width:100%;border:1px solid #e6e1d6;border-radius:9px;padding:10px;font-family:inherit;font-size:15px;margin-bottom:8px}
.bar{position:fixed;bottom:0;left:0;right:0;background:#fff;border-top:1px solid #e6e1d6;padding:10px 14px;display:flex;gap:8px;align-items:center}
button{flex:1;background:#1e4d42;color:#f7f4ea;border:1px solid #1e4d42;border-radius:10px;padding:12px;font-size:15px;font-weight:800;font-family:inherit}
button.ghost{background:#fff;color:#1e4d42;border-color:#e6e1d6;flex:0 0 auto;padding:12px 16px}
.res{display:none;background:#fff;border:2px solid #1e4d42;border-radius:12px;padding:14px;margin:12px 0}
.res.show{display:block}
.res b{color:#1e4d42;font-size:20px}
.ok{color:#1e4d42;font-weight:800}.bad{color:#8a3a32;font-weight:800}
.model{margin-top:5px;font-size:13px;background:#f6f8f6;border:1px dashed #cfdcd4;border-radius:8px;padding:7px 9px;color:#3c4a42}
.mk{font-size:11px;color:#71766b;margin-inline-start:6px}
</style>
</head>
<body>
<header>
  <div class="mono"><span class="i">&#8734;</span><span class="m">MA</span></div>
  <div><div class="ht" id="ttl"></div><div class="hs">The Infinity Series · محمد عبد الهادي</div></div>
</header>
<main class="wrap">
  <div class="card">
    <input class="name" id="sname" placeholder="اكتب اسمك الثلاثي">
    <div class="hs" id="meta"></div>
  </div>
  <div id="body"></div>
  <div class="res" id="res"></div>
</main>
<div class="bar">
  <button id="mark">صحّح ورقتك</button>
  <button class="ghost" id="again">من الأول</button>
</div>
<script>
const D = ${json};
const $ = s => document.querySelector(s);
$('#ttl').textContent = D.title;
$('#meta').textContent = D.grade + ' · ' + D.date + ' · ' + D.total + ' درجة';
let html = '', cur = null, n = 0;
const groups = {};
D.items.forEach(it => { (groups[it.type] = groups[it.type] || []).push(it); });
const NAMES = ${JSON.stringify(Object.fromEntries(TYPES.map(t => [t.id, t.en || t.ar])))};
const KIND = ${JSON.stringify(Object.fromEntries(TYPES.map(t => [t.id, t.kind])))};
Object.keys(groups).forEach(tp => {
  const arr = groups[tp];
  const mk = arr.reduce((a, i) => a + i.marks, 0);
  html += '<h3>' + NAMES[tp] + '<span>' + mk + ' marks</span></h3><div class="card">';
  arr.forEach(it => {
    html += '<div class="q"><span class="qn">' + it.n + '.</span><span class="qt' + (/[\\u0600-\\u06FF]/.test(it.text) ? ' ar' : '') + '">' + esc(it.text) + '</span>';
    if (it.choices && it.choices.length) {
      html += '<div class="ch">' + it.choices.map((c, i) => '<label data-q="' + it.n + '" data-i="' + i + '"><input type="radio" name="q' + it.n + '" value="' + i + '"><span>' + 'abcd'[i] + ') ' + esc(c) + '</span></label>').join('') + '</div>';
    } else {
      html += '<textarea data-a="' + it.n + '" placeholder="اكتب إجابتك"></textarea>';
    }
    html += '</div>';
  });
  html += '</div>';
});
$('#body').innerHTML = html;
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));}
document.querySelectorAll('.ch label').forEach(l => l.addEventListener('click', () => {
  document.querySelectorAll('.ch label[data-q="' + l.dataset.q + '"]').forEach(x => x.classList.remove('sel'));
  l.classList.add('sel');
}));
$('#mark').addEventListener('click', () => {
  const name = $('#sname').value.trim();
  if (!name) { $('#sname').focus(); $('#sname').style.borderColor = '#8a3a32'; return; }
  let mcqTotal = 0, mcqGot = 0, writtenTotal = 0;
  let rows = '';
  D.items.forEach(it => {
    if (it.choices && it.choices.length) {
      mcqTotal += it.marks;
      const picked = document.querySelector('input[name="q' + it.n + '"]:checked');
      const val = picked ? it.choices[+picked.value] : null;
      const ok = val != null && String(val).trim().toLowerCase() === String(it.answer).trim().toLowerCase();
      if (ok) mcqGot += it.marks;
      rows += '<div class="q"><span class="qn">' + it.n + '.</span>' + (ok ? '<span class="ok">صح</span>' : '<span class="bad">' + (val == null ? 'ماسبتش' : 'غلط') + '</span>') +
        '<span class="mk">' + (ok ? it.marks : 0) + '/' + it.marks + '</span>' +
        (ok ? '' : '<div class="model">الإجابة الصح: <b>' + esc(it.answer) + '</b></div>') + '</div>';
    } else {
      writtenTotal += it.marks;
      rows += '<div class="q"><span class="qn">' + it.n + '.</span><span class="mk">' + it.marks + ' درجة (تصحيح يدوي)</span>' +
        '<div class="model">الإجابة النموذجية: ' + esc(it.answer || '—') + '</div></div>';
    }
  });
  const box = $('#res');
  box.innerHTML = '<div style="font-size:15px;font-weight:800;margin-bottom:6px">' + esc(name) + '</div>' +
    '<div>الاختياري: <b>' + mcqGot + ' / ' + mcqTotal + '</b></div>' +
    '<div class="hs" style="margin:4px 0 10px">المكتوب (' + writtenTotal + ' درجة) بيتصحح يدوي — قارن إجابتك بالنموذج تحت.</div>' + rows;
  box.classList.add('show');
  box.scrollIntoView({ behavior: 'smooth' });
});
$('#again').addEventListener('click', () => location.reload());
</script>
</body>
</html>`;
}

/* ---------- الشاشة ---------- */
routes.student = () => {
  const p = UI.paper;
  return `
  <div class="page-head">
    <div class="page-title">نسخة للطلاب</div>
    <div class="page-sub">ورقة إلكترونية الطالب يفتحها على موبايله وتصحّح نفسها</div>
  </div>
  ${p ? `<div class="card tight">
    <div class="kv"><b>${esc(p.title)}</b><span class="lbl">${esc(GAR(p.grade))}</span></div>
    <div class="kv"><span class="lbl">${p.sections.reduce((a, s) => a + s.items.length, 0)} سؤال · ${p.totalMarks} درجة</span>
      <span class="lbl">${esc(fmtDate(p.date))}</span></div>
  </div>
  <button class="btn btn-block bigbtn" data-act="dlstudent">نزّل ورقة الطالب (ملف HTML)</button>
  <div class="noteline" style="margin-top:10px">ابعته للطلبة على واتساب أو تليجرام. بيفتح في أي متصفح من غير نت، الطالب بيكتب اسمه ويجاوب ويضغط «صحّح ورقتك» فيشوف درجة الاختياري والإجابة الصح لكل سؤال غلط، والإجابة النموذجية للمكتوب.</div>
  <div class="warnline">الملف فيه الإجابات جواه (عشان يصحّح لوحده) — يعني طالب فاهم في الكود يقدر يشوفها. مناسب للتدريب والمراجعة، مش لامتحان رسمي.</div>
  ` : `<div class="card tight"><div class="empty">روح لمولّد الامتحان وولّد ورقة الأول، وبعدين ارجع هنا.</div></div>
  <button class="btn btn-block" data-act="goto" data-to="#gen">المولّد</button>`}`;
};

const SACT = {
  dlstudent() {
    const p = UI.paper; if (!p) return;
    const html = buildStudentHTML(p);
    download(new Blob([html], { type: 'text/html;charset=utf-8' }), safeName('exam-' + p.grade + '-' + p.date) + '.html');
    toast('اتنزلت ورقة الطالب');
  }
};
const _ACT_s = ACT;
ACT = function (act, d, el) {
  if (SACT[act]) return SACT[act](d, el);
  return _ACT_s(act, d, el);
};


/* ============================================================
   المزامنة مع Google Drive (drive.file — الملف اللي التطبيق عمله بس)
   ============================================================ */
const SYNC = {
  cid: () => (DB.settings && DB.settings.oauthClientId) || DEFAULT_CLIENT_ID || '',
  token: null,
  expires: 0,
  email: '',
  busy: false,
  lastAt: () => (DB.settings && DB.settings.lastSyncAt) || 0,
  lastPushed: '',
  suppress: false,
  fileName: 'question-bank-backup.json'
};
const DEFAULT_CLIENT_ID = '774431902304-upnc2078el3feb1qtblin67ve8oh4624.apps.googleusercontent.com';
const SCOPE = 'https://www.googleapis.com/auth/drive.file';

function loadGIS() {
  return new Promise((res, rej) => {
    if (window.google && window.google.accounts && window.google.accounts.oauth2) return res();
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.onload = () => res();
    s.onerror = () => rej(new Error('مش قادر أحمّل مكتبة جوجل — اتأكد من النت'));
    document.head.appendChild(s);
  });
}

async function getToken(silent) {
  const cid = SYNC.cid();
  if (!cid) throw new Error('محتاج معرّف التطبيق (Client ID) الأول');
  if (SYNC.token && Date.now() < SYNC.expires - 60000) return SYNC.token;
  await loadGIS();
  return new Promise((res, rej) => {
    const tc = google.accounts.oauth2.initTokenClient({
      client_id: cid,
      scope: SCOPE,
      callback: resp => {
        if (resp && resp.access_token) {
          SYNC.token = resp.access_token;
          SYNC.expires = Date.now() + (parseInt(resp.expires_in || '3600', 10) * 1000);
          res(SYNC.token);
        } else {
          rej(new Error((resp && resp.error) || 'مفيش إذن'));
        }
      },
      error_callback: e => rej(new Error((e && e.type) || 'اتقفلت نافذة الإذن'))
    });
    tc.requestAccessToken({ prompt: silent ? '' : 'consent' });
  });
}

async function driveGet(token, id) {
  const r = await fetch('https://www.googleapis.com/drive/v3/files/' + id + '?fields=id,modifiedTime,size', {
    headers: { Authorization: 'Bearer ' + token }
  });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error('Drive: ' + r.status);
  return await r.json();
}

async function driveFind(token) {
  // المعرّف محفوظ عندنا: بنسأل عليه مباشرة (أسرع وأدق من البحث بالاسم)
  const saved = DB.settings && DB.settings.driveFileId;
  if (saved) {
    const f = await driveGet(token, saved);
    if (f) return f;
  }
  const q = encodeURIComponent(`name='${SYNC.fileName}'`);
  const r = await fetch('https://www.googleapis.com/drive/v3/files?q=' + q + '&fields=files(id,modifiedTime,size)&pageSize=20&_=' + Date.now(), {
    cache: 'no-store',
    headers: { Authorization: 'Bearer ' + token }
  });
  if (!r.ok) throw new Error('Drive: ' + r.status);
  const j = await r.json();
  const files = (j.files || []).filter(f => f && f.id)
    .sort((a, b) => String(b.modifiedTime || '').localeCompare(String(a.modifiedTime || '')));
  if (!files.length) return null;
  DB.settings = DB.settings || {};
  DB.settings.driveFileId = files[0].id;
  return files[0];
}

async function driveUpload(token, content) {
  const found = await driveFind(token);
  if (found) {
    const r = await fetch('https://www.googleapis.com/upload/drive/v3/files/' + found.id + '?uploadType=media', {
      method: 'PATCH',
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: content
    });
    if (!r.ok) throw new Error('رفع: ' + r.status);
    return found.id;
  }
  const meta = { name: SYNC.fileName, mimeType: 'application/json' };
  const fd = new FormData();
  fd.append('metadata', new Blob([JSON.stringify(meta)], { type: 'application/json' }));
  fd.append('file', new Blob([content], { type: 'application/json' }));
  const r = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id', {
    method: 'POST', headers: { Authorization: 'Bearer ' + token }, body: fd
  });
  if (!r.ok) throw new Error('إنشاء: ' + r.status);
  const j = await r.json();
  DB.settings = DB.settings || {};
  DB.settings.driveFileId = j.id;   // نفتكر الملف عشان المرة الجاية نعدّله هو نفسه
  saveDB(true);
  return j.id;
}

async function driveDownload(token) {
  const found = await driveFind(token);
  if (!found) return null;
  const r = await fetch('https://www.googleapis.com/drive/v3/files/' + found.id + '?alt=media', {
    headers: { Authorization: 'Bearer ' + token }
  });
  if (!r.ok) throw new Error('تنزيل: ' + r.status);
  return { data: await r.json(), modified: found.modifiedTime };
}

/* دمج نسختين: كل عنصر بالـ id، والأحدث يفوز */
function mergeDB(local, remote) {
  const out = clone(local);
  const byId = (a, b, key) => {
    const m = new Map();
    (a || []).forEach(x => m.set(x.id, x));
    (b || []).forEach(x => { if (!m.has(x.id)) m.set(x.id, x); });
    return [...m.values()];
  };
  out.questions = byId(local.questions, remote.questions);
  out.words = byId(local.words, remote.words);
  out.exams = byId(local.exams, remote.exams);
  out.specs = Object.assign({}, remote.specs || {}, local.specs || {});
  out.settings = Object.assign({}, remote.settings || {}, local.settings || {});
  return out;
}

async function syncNow(opts) {
  if (SYNC.busy) return { skipped: true };
  SYNC.busy = true;
  SYNC.suppress = true;
  try {
    const token = await getToken(!!(opts && opts.silent));
    const remote = await driveDownload(token);
    let merged = DB;
    if (remote && remote.data && Array.isArray(remote.data.questions)) {
      const rTime = new Date(remote.modified || 0).getTime();
      const localTime = SYNC.lastAt();
      if (rTime > localTime + 2000) {
        const before = DB.questions.length + (DB.words || []).length;
        merged = mergeDB(DB, remote.data);
        DB = merged;
        const added = (DB.questions.length + (DB.words || []).length) - before;
        if (added > 0 && opts && opts.notify) toast('اتزامن — نزل ' + added + ' عنصر جديد');
      }
    }
    DB.settings = DB.settings || {};
    DB.settings.lastSyncAt = Date.now();
    saveDB(true);
    const payload = JSON.stringify(DB);
    if (payload !== SYNC.lastPushed) {
      await driveUpload(token, payload);
      SYNC.lastPushed = payload;
    }
    return { ok: true };
  } finally {
    SYNC.busy = false;
    setTimeout(() => { SYNC.suppress = false; }, 800);
  }
}

let syncTimer = null;
function queueSync() {
  if (SYNC.suppress || SYNC.busy) return;
  if (!SYNC.cid() || !SYNC.token) return;
  clearTimeout(syncTimer);
  syncTimer = setTimeout(() => { syncNow({ silent: true }).catch(() => {}); }, 5000);
}

/* مزامنة صامتة أول ما يفتح، لو مربوط قبل كده */
function autoSyncOnBoot() {
  if (!SYNC.cid() || !SYNC.lastAt()) return;
  setTimeout(() => { syncNow({ silent: true }).catch(() => {}); }, 2500);
}

/* ---------- الشاشة ---------- */
routes.sync = () => {
  const cid = SYNC.cid();
  const last = SYNC.lastAt();
  return `
  <div class="page-head">
    <div class="page-title">المزامنة</div>
    <div class="page-sub">شغلك يتحفظ على Google Drive ويفتح على الموبايل واللابتوب</div>
/* ============================================================
   بنك الأسئلة · The Infinity Series — v1
   كل البيانات على الجهاز (localStorage). مفيش سيرفر.
   ============================================================ */

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const todayISO = () => new Date().toISOString().slice(0, 10);
const fmtDate = d => { try { return new Date(d).toLocaleDateString('ar-EG', { day: '2-digit', month: '2-digit', year: 'numeric' }); } catch (e) { return d; } };
const clone = o => JSON.parse(JSON.stringify(o));
const clampInt = (v, a, b) => { v = parseInt(v, 10); if (isNaN(v)) v = a; return Math.max(a, Math.min(b, v)); };
const isArabic = s => /[\u0600-\u06FF]/.test(s || '');

/* ---------- constants ---------- */
const LS = 'qbank.v1';

const GRADES = [
  { id: 'p1', ar: 'أولى ابتدائي' }, { id: 'p2', ar: 'تانية ابتدائي' }, { id: 'p3', ar: 'تالتة ابتدائي' },
  { id: 'p4', ar: 'رابعة ابتدائي' }, { id: 'p5', ar: 'خامسة ابتدائي' }, { id: 'p6', ar: 'ستة ابتدائي' },
  { id: 'm1', ar: 'أولى إعدادي' }, { id: 'm2', ar: 'تانية إعدادي' }, { id: 'm3', ar: 'تالتة إعدادي' },
  { id: 's1', ar: 'أولى ثانوي' }, { id: 's2', ar: 'تانية ثانوي' }, { id: 's3', ar: 'تالتة ثانوي' }
];
const GAR = id => (GRADES.find(g => g.id === id) || { ar: id }).ar;

/* نوع المدرسة: تصنيف كامل — لكل نوع مناهجه ومواصفاته لوحده */
const SCHOOLS = [
  { id: 'gov', ar: 'حكومي' }, { id: 'exp', ar: 'تجريبي' }, { id: 'lang', ar: 'لغات' }
];
const SAR = id => (SCHOOLS.find(s => s.id === id) || SCHOOLS[0]).ar;
const specKey = (school, grade) => (school || 'gov') + '|' + grade;

const TYPES = [
  { id: 'mcq_vocab', ar: 'اختيار مفردات', en: 'Choose the correct answer', kind: 'mcq' },
  { id: 'mcq_grammar', ar: 'اختيار قواعد', en: 'Choose the correct answer', kind: 'mcq' },
  { id: 'complete', ar: 'إكمال نص / صيغة الكلمة', en: 'Complete the text', kind: 'written' },
  { id: 'reorder', ar: 'إعادة ترتيب', en: 'Re-order the words', kind: 'written' },
  { id: 'punct', ar: 'ترقيم', en: 'Punctuate', kind: 'written' },
  { id: 'passage', ar: 'قطعة فهم', en: 'Read and answer', kind: 'written' },
  { id: 'story', ar: 'أسئلة قصة', en: 'Answer the questions', kind: 'written' },
  { id: 'rewrite', ar: 'إعادة صياغة', en: 'Rewrite as required', kind: 'written' },
  { id: 'translate', ar: 'ترجمة', en: 'Translate', kind: 'written' },
  { id: 'dialogue', ar: 'محادثة', en: 'Complete the dialogue', kind: 'written' },
  { id: 'essay', ar: 'موضوع تعبير', en: 'Write a paragraph about', kind: 'written' }
];
const T = id => TYPES.find(t => t.id === id) || (id === 'mcq' ? TYPES[0] : { id: id, ar: id, en: '', kind: 'written' });

/* افتراضي لكل صف — المستر بيعدّله من شاشة المولّد.
   أولى إعدادي مبني على تقسيم أوراقه: اختياري 5 + مكتوب 18 = 23. */
const DEFAULT_SPECS = {
  p1: [['mcq_vocab', 4, 1], ['mcq_grammar', 3, 1], ['complete', 1, 4], ['punct', 1, 4], ['reorder', 1, 4], ['passage', 1, 4], ['essay', 1, 4]],
  p2: [['mcq_vocab', 4, 1], ['mcq_grammar', 3, 1], ['complete', 1, 4], ['punct', 1, 4], ['reorder', 1, 4], ['passage', 1, 4], ['essay', 1, 4]],
  p3: [['mcq_vocab', 4, 1], ['mcq_grammar', 4, 1], ['complete', 1, 4], ['punct', 1, 4], ['reorder', 1, 4], ['passage', 1, 4], ['essay', 1, 4]],
  p4: [['mcq_vocab', 4, 1], ['mcq_grammar', 4, 1], ['complete', 1, 4], ['reorder', 1, 4], ['passage', 1, 4], ['story', 2, 1], ['essay', 1, 4]],
  p5: [['mcq_vocab', 4, 1], ['mcq_grammar', 4, 1], ['complete', 1, 4], ['reorder', 1, 4], ['passage', 1, 4], ['story', 2, 1], ['essay', 1, 4]],
  p6: [['mcq_vocab', 3, 1], ['mcq_grammar', 3, 1], ['complete', 1, 4], ['punct', 1, 4], ['reorder', 1, 4], ['passage', 1, 4], ['story', 2, 1], ['essay', 1, 4]],
  m1: [['mcq_vocab', 3, 1], ['mcq_grammar', 2, 1], ['complete', 1, 4], ['passage', 1, 4], ['story', 3, 1], ['rewrite', 4, 1], ['dialogue', 1, 3]],
  m2: [['mcq_vocab', 3, 1], ['mcq_grammar', 2, 1], ['complete', 1, 4], ['passage', 1, 4], ['story', 3, 1], ['rewrite', 4, 1], ['dialogue', 1, 3]],
  m3: [['mcq_vocab', 4, 1], ['mcq_grammar', 3, 1], ['complete', 1, 4], ['passage', 1, 4], ['story', 3, 1], ['rewrite', 4, 1], ['dialogue', 1, 3]],
  s1: [['mcq_vocab', 5, 1], ['mcq_grammar', 5, 1], ['rewrite', 4, 1], ['translate', 4, 1], ['passage', 1, 4], ['story', 2, 1], ['essay', 1, 6]],
  s2: [['mcq_vocab', 5, 1], ['mcq_grammar', 5, 1], ['rewrite', 4, 1], ['translate', 4, 1], ['passage', 1, 4], ['essay', 1, 6]],
  s3: [['mcq_vocab', 5, 1], ['mcq_grammar', 5, 1], ['rewrite', 4, 1], ['translate', 4, 1], ['passage', 1, 4], ['essay', 1, 6]]
};
const specOf = (grade, school) => {
  const k = specKey(school || (typeof UI !== 'undefined' && UI.school) || 'gov', grade);
  if (!DB.specs[k]) {
    const legacy = DB.specs[grade];              // مواصفات قديمة كانت بالصف بس
    const d = DEFAULT_SPECS[grade] || [];
    DB.specs[k] = legacy
      ? legacy.map(r => ({ t: r.t, n: r.n, m: r.m }))
      : d.map(r => ({ t: r[0], n: r[1], m: r[2] }));
  }
  return DB.specs[k];
};

/* ---------- storage ---------- */
let DB = loadDB();
function loadDB() {
  try {
    const raw = localStorage.getItem(LS);
    if (raw) {
      const d = JSON.parse(raw);
      if (d && d.v === 1) {
        d.questions = d.questions || []; d.exams = d.exams || []; d.specs = d.specs || {}; d.words = d.words || [];
        // ترحيل: كل البيانات القديمة بقت «حكومي»
        d.questions.forEach(q => { if (!q.school) q.school = 'gov'; });
        d.words.forEach(w => { if (!w.school) w.school = 'gov'; });
        Object.keys(d.specs).forEach(k => {
          if (k.indexOf('|') < 0) { const nk = 'gov|' + k; if (!d.specs[nk]) d.specs[nk] = d.specs[k]; }
        });
        return d;
      }
    }
  } catch (e) { console.warn('load failed', e); }
  return { v: 1, questions: [], exams: [], specs: {}, created: new Date().toISOString() };
}
let saveTimer = null;
function saveDB(now) {
  const write = () => {
    try { localStorage.setItem(LS, JSON.stringify(DB)); }
    catch (e) { toast('مساحة التخزين اتملّت — اعمل نسخة احتياطية'); }
    try { if (typeof queueSync === 'function') queueSync(); } catch (e) {}
  };
  if (now) { clearTimeout(saveTimer); write(); return; }
  clearTimeout(saveTimer);
  saveTimer = setTimeout(write, 250);
}

/* ---------- UI state ---------- */
const UI = {
  q: '', grade: '', type: '', unit: '', school: 'gov',
  limit: 40,
  parsed: [],            // نتيجة تحليل اللصق
  pasteMeta: { grade: '', unit: '', lesson: '', type: '' },
  specGrade: 'm1',
  selUnits: new Set(), selLessons: new Set(),
  paperOpts: { orientation: 'landscape', content: 'both', dictN: 20, dictDir: 'ar2en', layout: 'sample', written: 0 },
  bk: { grade: 'm1', units: new Set(), lessons: new Set(), types: new Set(), withKey: true, title: '' },
  booklet: null,
  paper: null,           // الورقة المولّدة
  keyOnly: false,
  editId: null
};

/* ---------- toast / sheet ---------- */
let toastTimer = null;
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2400);
}
function openSheet(html) { $('#sheet-body').innerHTML = html; $('#sheet').hidden = false; }
function closeSheet() { $('#sheet').hidden = true; $('#sheet-body').innerHTML = ''; }
document.addEventListener('click', e => {
  const bd = e.target.closest('[data-close]');
  if (bd) closeSheet();
  const act = e.target.closest('[data-act]');
  if (act) { e.preventDefault(); ACT(act.dataset.act, act.dataset, act); }
});

/* ---------- نوع المدرسة: شريط اختيار ---------- */
function schoolChips() {
  return `<div class="filters" style="margin-bottom:9px">
    ${SCHOOLS.map(sc => `<button class="chip" data-act="setschool" data-u="${sc.id}" aria-pressed="${UI.school === sc.id}">${sc.ar}</button>`).join('')}
  </div>`;
}

/* ---------- router ---------- */
const routes = {};
function go(hash) { location.hash = hash; }
function route() {
  const raw = (location.hash || '#bank').slice(1);
  const [name, qs] = raw.split('?');
  const params = new URLSearchParams(qs || '');
  const fn = routes[name] || routes.bank;
  $('#view').innerHTML = fn(params) || '';
  $$('#tabbar a').forEach(a => a.classList.toggle('on', a.dataset.tab === (name === 'paper' || name === 'key' ? 'gen' : name)));
  window.scrollTo(0, 0);
  if (routes['after_' + name]) routes['after_' + name](params);
}
window.addEventListener('hashchange', route);

/* ============================================================
   1) بنك الأسئلة
   ============================================================ */
routes.bank = () => {
  const total = DB.questions.length;
  const used = DB.questions.filter(q => q.uses && q.uses.length).length;
  const units = [...new Set(DB.questions.filter(q => (!UI.grade || q.grade === UI.grade) && (!q.school || q.school === UI.school)).map(q => q.unit).filter(Boolean))].sort();
  let list = DB.questions.slice().reverse().filter(q => {
    if (q.school && q.school !== UI.school) return false;
    if (UI.grade && q.grade !== UI.grade) return false;
    if (UI.type && q.type !== UI.type) return false;
    if (UI.unit && q.unit !== UI.unit) return false;
    if (UI.q) {
      const s = (q.text + ' ' + (q.choices || []).join(' ') + ' ' + (q.answer || '') + ' ' + (q.unit || '') + ' ' + (q.lesson || '')).toLowerCase();
      if (!s.includes(UI.q.toLowerCase())) return false;
    }
    return true;
  });
  const shown = list.slice(0, UI.limit);

  return `
  <div class="page-head">
    <div class="page-title">بنك الأسئلة</div>
    <div class="page-sub">${total} سؤال${total ? ' · ' + used + ' استُخدم في امتحان' : ''}${list.length !== total ? ' · ظاهر ' + list.length : ''}</div>
  </div>
  ${total === 0 ? emptyBank() : `
  ${schoolChips()}
  <div class="searchbar">
    <input id="f-q" value="${esc(UI.q)}" placeholder="دوّر بكلمة في السؤال…" autocomplete="off">
    <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>
  </div>
  <div class="frow" style="margin-bottom:9px">
    <div class="fld"><select id="f-grade">
      <option value="">كل الصفوف</option>
      ${GRADES.map(g => `<option value="${g.id}" ${UI.grade === g.id ? 'selected' : ''}>${g.ar}</option>`).join('')}
    </select></div>
    <div class="fld"><select id="f-type">
      <option value="">كل الأنواع</option>
      ${TYPES.map(t => `<option value="${t.id}" ${UI.type === t.id ? 'selected' : ''}>${t.ar}</option>`).join('')}
    </select></div>
  </div>
  ${units.length > 1 ? `<div class="filters">
    <button class="chip" data-act="unit" data-unit="" aria-pressed="${!UI.unit}">كل الوحدات</button>
    ${units.map(u => `<button class="chip" data-act="unit" data-unit="${esc(u)}" aria-pressed="${UI.unit === u}">${esc(u)}</button>`).join('')}
  </div>` : ''}
  <div id="qlist">${shown.map(qCard).join('') || '<div class="empty">مفيش أسئلة بالفلتر ده</div>'}</div>
  ${list.length > shown.length ? `<button class="btn btn-ghost btn-block" data-act="moreq">عرض المزيد (${list.length - shown.length} كمان)</button>` : ''}
  <div class="savenote">كل حاجة محفوظة على الجهاز ده بس</div>
  `}`;
};

function emptyBank() {
  return `
  <div class="hero" style="margin-top:6px">
    <h1>ابدأ ببنك الأسئلة</h1>
    <div class="sub">حطّ أسئلتك مرة واحدة، واطلب امتحان يطلعلك في دقيقة.</div>
    <div class="herobtns">
      <button class="herobtn" data-act="goto" data-to="#paste">لصق دفعة أسئلة</button>
      <button class="herobtn" data-act="goto" data-to="#add">سؤال واحد</button>
      <button class="herobtn" data-act="loaddemo">تحميل 12 سؤال تجربة</button>
    </div>
  </div>
  <div class="section"><span class="dot"></span><h2>إزاي بيشتغل</h2></div>
  <div class="card tight">
    <div class="kv"><span class="lbl">1</span><b>الصق قسم كامل من ملفك</b></div>
    <div class="kv"><span class="lbl">2</span><b>راجع الأسئلة اللي اتفصلت واحفظهم</b></div>
    <div class="kv"><span class="lbl">3</span><b>من المولّد اختار الصف وولّد الورقة</b></div>
    <div class="kv"><span class="lbl">4</span><b>صدّر PDF أو Word + مفتاح الإجابة</b></div>
  </div>`;
}

function qCard(q) {
  const t = T(q.type);
  const uses = (q.uses || []).length;
  return `
  <div class="qcard">
    <div class="qtop">
      <span class="qtype ${t.kind === 'written' ? 'wr' : ''}">${t.ar}</span>
      <span class="qunit">${esc(GAR(q.grade))}${q.unit ? ' · ' + esc(q.unit) : ''}${q.lesson ? ' · ' + esc(q.lesson) : ''}</span>
      <span class="quse">${uses ? 'استُخدم ' + uses + ' مرة' : 'جديد'}${q.marks ? ' · ' + q.marks + ' درجة' : ''}</span>
    </div>
    <div class="qtext ${isArabic(q.text) ? 'ar' : ''}">${esc(q.text)}</div>
    ${(q.choices && q.choices.length) ? `<div class="qopts">${q.choices.map((c, i) => `<span class="${q.answer && c.trim() === String(q.answer).trim() ? 'ok' : ''}">${'abcd'[i] || i + 1}) ${esc(c)}</span>`).join('')}</div>` : ''}
    <div class="qfoot">
      <button class="btn btn-ghost sm" data-act="edit" data-id="${q.id}">تعديل</button>
      <button class="btn btn-ghost sm" data-act="delq" data-id="${q.id}">حذف</button>
    </div>
  </div>`;
}

routes.after_bank = () => {
  const fq = $('#f-q');
  if (fq) {
    fq.addEventListener('input', () => {
      UI.q = fq.value; UI.limit = 40;
      route();
      const n = $('#f-q');
      if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); }
    });
  }
  const fg = $('#f-grade'); if (fg) fg.addEventListener('change', () => { UI.grade = fg.value; UI.unit = ''; UI.limit = 40; route(); });
  const ft = $('#f-type'); if (ft) ft.addEventListener('change', () => { UI.type = ft.value; UI.limit = 40; route(); });
};

/* ============================================================
   2) إضافة / تعديل سؤال
   ============================================================ */
const unitList = grade => [...new Set(DB.questions.filter(q => !grade || q.grade === grade).map(q => q.unit).filter(Boolean))].sort();
const lessonList = grade => [...new Set(DB.questions.filter(q => !grade || q.grade === grade).map(q => q.lesson).filter(Boolean))].sort();

routes.add = params => {
  const id = params.get('id');
  const q = id ? DB.questions.find(x => x.id === id) : null;
  const grade = q ? q.grade : (UI.grade || 'm1');
  const type = q ? q.type : 'mcq_vocab';
  const t = T(type);
  const choices = (q && q.choices && q.choices.length) ? q.choices : ['', '', '', ''];
  return `
  <div class="page-head">
    <div class="page-title">${q ? 'تعديل سؤال' : 'سؤال جديد'}</div>
    <div class="page-sub">${q ? 'التعديل بيحفظ مكانه في البنك' : 'سؤال واحد بالإيد'}</div>
  </div>
  <div class="fgrid">
    <div class="frow">
      <div class="fld"><label>الصف</label>
        <select id="a-grade">${GRADES.map(g => `<option value="${g.id}" ${grade === g.id ? 'selected' : ''}>${g.ar}</option>`).join('')}</select>
      </div>
      <div class="fld"><label>الوحدة</label>
        <input id="a-unit" list="unitlist" value="${esc(q ? q.unit : '')}" placeholder="Unit 3">
        <datalist id="unitlist">${unitList(grade).map(u => `<option value="${esc(u)}">`).join('')}</datalist>
      </div>
    </div>
    <div class="fld"><label>الدرس / Lesson</label>
      <input id="a-lesson" list="lessonlist" value="${esc(q ? (q.lesson || '') : '')}" placeholder="Lesson 2 — Water">
      <datalist id="lessonlist">${lessonList(grade).map(u => `<option value="${esc(u)}">`).join('')}</datalist>
    </div>
    <div class="fld"><label>نوع السؤال</label>
      <select id="a-type">${TYPES.map(x => `<option value="${x.id}" ${type === x.id ? 'selected' : ''}>${x.ar}</option>`).join('')}</select>
    </div>
    <div class="fld ltr"><label>نص السؤال</label>
      <textarea id="a-text" placeholder="Choose the correct answer: …">${esc(q ? q.text : '')}</textarea>
      <div class="hint">اكتب الاختيارات في الخانات تحت لو السؤال اختياري</div>
    </div>
    <div class="fld" id="choices-wrap" ${t.kind === 'mcq' ? '' : 'hidden'}>
      <label>الاختيارات — علّم على الصح</label>
      <div class="choices">
        ${choices.map((c, i) => `<div class="choice">
          <input type="radio" name="ans" value="${i}" ${q && q.answer && String(q.answer).trim() === String(c).trim() && c ? 'checked' : ''} title="الإجابة الصح">
          <span class="lt">${'abcd'[i]}</span>
          <input class="ch-in" data-i="${i}" value="${esc(c)}" placeholder="الاختيار ${'abcd'[i]}">
        </div>`).join('')}
      </div>
    </div>
    <div class="fld ltr"><label>الإجابة الصح / مفتاح التصحيح</label>
      <input id="a-answer" value="${esc(q ? q.answer : '')}" placeholder="الإجابة الصح">
    </div>
    <div class="frow">
      <div class="fld"><label>الدرجة</label><input id="a-marks" type="number" min="0.5" step="0.5" value="${q ? q.marks : 1}"></div>
      <div class="fld"><label>النوع</label>
        <label class="switch"><input type="checkbox" id="a-open" ${q && q.open ? 'checked' : ''}> إجابة مفتوحة</label>
      </div>
    </div>
    <div class="rowbtns">
      <button class="btn bigbtn" data-act="saveq" data-id="${q ? q.id : ''}">${q ? 'حفظ التعديل' : 'حفظ السؤال'}</button>
      ${q ? '' : '<button class="btn btn-ghost" data-act="saveq" data-again="1" style="flex:0 0 auto">حفظ وواحد جديد</button>'}
    </div>
  </div>`;
};

routes.after_add = () => {
  const ts = $('#a-type');
  const sync = () => {
    const mcq = T(ts.value).kind === 'mcq';
    $('#choices-wrap').hidden = !mcq;
  };
  ts.addEventListener('change', sync);
  // اختيار الصح يملا خانة الإجابة
  $$('input[name=ans]').forEach(r => r.addEventListener('change', () => {
    const i = +r.value; const v = $(`.ch-in[data-i="${i}"]`).value.trim();
    if (v) $('#a-answer').value = v;
  }));
};

function readQForm() {
  const grade = $('#a-grade').value;
  const type = $('#a-type').value;
  const t = T(type);
  const text = $('#a-text').value.trim();
  let choices = [];
  if (t.kind === 'mcq') choices = $$('.ch-in').map(i => i.value.trim()).filter(Boolean);
  const open = $('#a-open').checked;
  let answer = $('#a-answer').value.trim();
  if (t.kind === 'mcq') {
    const r = $('input[name=ans]:checked');
    if (r) answer = $$('.ch-in')[+r.value].value.trim() || answer;
  }
  return { grade, type, text, choices, answer, open, marks: parseFloat($('#a-marks').value) || 1, unit: $('#a-unit').value.trim(), lesson: $('#a-lesson').value.trim() };
}

/* ============================================================
   ACT — كل الأفعال من ضغطة واحدة
   ============================================================ */
function ACT(act, d, el) {
  switch (act) {
    case 'goto': go(d.to); break;

    case 'unit': UI.unit = d.unit || ''; UI.limit = 40; route(); break;
    case 'moreq': UI.limit += 40; route(); break;

    case 'edit': go('#add?id=' + d.id); break;

    case 'delq': {
      const q = DB.questions.find(x => x.id === d.id); if (!q) break;
      openSheet(`<div class="sheet-grab"></div><h3>حذف السؤال؟</h3>
        <div class="sheet-hint">هيتشال من البنك خالص. الأسئلة اللي استُخدمت في امتحانات قبل كده مش هتتأثر.</div>
        <div class="msgbox" style="max-height:22vh">${esc(q.text.slice(0, 300))}</div>
        <div class="sheet-actions">
          <button class="btn btn-ghost" data-close="1">إلغاء</button>
          <button class="btn" style="background:#8a3a32;border-color:#8a3a32" data-act="delq2" data-id="${q.id}">احذف</button>
        </div>`);
      break;
    }
    case 'delq2': {
      DB.questions = DB.questions.filter(x => x.id !== d.id);
      saveDB(true); closeSheet(); toast('اتحذف'); route(); break;
    }

    case 'saveq': {
      const v = readQForm();
      if (!v.text) { toast('اكتب نص السؤال'); break; }
      if (d.id) {
        const q = DB.questions.find(x => x.id === d.id);
        Object.assign(q, v);
        toast('اتحفظ التعديل');
      } else {
        DB.questions.push(Object.assign({ id: uid('q_'), created: new Date().toISOString(), uses: [], school: UI.school || 'gov' }, v));
        toast('اتحفظ السؤال');
        UI.grade = v.grade;
      }
      saveDB(true);
      if (d.again) {
        $('#a-text').value = ''; $('#a-answer').value = '';
        $$('.ch-in').forEach(i => i.value = '');
        $$('input[name=ans]').forEach(r => r.checked = false);
        $('#a-text').focus();
      } else { go('#bank'); }
      break;
    }

    case 'loaddemo': {
      const demo = demoQuestions();
      DB.questions.push(...demo);
      saveDB(true); UI.grade = 'm1'; toast('اتحمّلوا ' + demo.length + ' سؤال تجربة'); go('#bank'); break;
    }

    case 'clearall': {
      openSheet(`<div class="sheet-grab"></div><h3>مسح كل البيانات؟</h3>
        <div class="sheet-hint">ده بيمسح ${DB.questions.length} سؤال و${DB.exams.length} امتحان من الجهاز. لو محتاج تحتفظ بيهم، اعمل نسخة احتياطية الأول من «المزيد».</div>
        <div class="sheet-actions"><button class="btn btn-ghost" data-close="1">إلغاء</button>
        <button class="btn" style="background:#8a3a32;border-color:#8a3a32" data-act="clearall2">امسح</button></div>`);
      break;
    }
    case 'clearall2': { DB = { v: 1, questions: [], exams: [], specs: {}, words: [] }; saveDB(true); closeSheet(); route(); toast('اتمسح كله'); break; }
  }
}

/* أسئلة تجربة (مش من ملفات المستر — للعرض بس) */
function demoQuestions() {
  const mk = (type, unit, lesson, text, choices, answer, marks, open) => ({ id: uid('q_'), grade: 'm1', school: 'gov', unit, lesson, type, text, choices: choices || [], answer, marks: marks || 1, open: !!open, created: new Date().toISOString(), uses: [] });
  return [
    mk('mcq_vocab', 'Unit 1', 'Lesson 1', 'Choose the correct answer: My brother is very ……… ; he always helps people.', ['generous', 'mean', 'lazy', 'silent'], 'generous', 1),
    mk('mcq_vocab', 'Unit 1', 'Lesson 2', 'Choose the correct answer: We should ……… water instead of wasting it.', ['save', 'spend', 'throw', 'waste'], 'save', 1),
    mk('mcq_vocab', 'Unit 2', 'Lesson 1', 'Choose the correct answer: The film was so ……… that I fell asleep.', ['boring', 'exciting', 'funny', 'short'], 'boring', 1),
    mk('mcq_grammar', 'Unit 1', 'Lesson 1', 'Choose the correct answer: She ……… to school every day.', ['goes', 'go', 'going', 'gone'], 'goes', 1),
    mk('mcq_grammar', 'Unit 2', 'Lesson 2', 'Choose the correct answer: I have lived here ……… 2019.', ['since', 'for', 'from', 'ago'], 'since', 1),
    mk('complete', 'Unit 1', 'Lesson 2', 'Complete the text with the correct form of the words in brackets:\n\nMy name is Ali. I (1) ……… (be) a student at a preparatory school. Last year I (2) ……… (join) the school football team. Now I (3) ……… (practise) every day after school. I hope I (4) ……… (become) a famous player one day.', [], '1) am  2) joined  3) practise  4) will become', 4),
    mk('passage', 'Unit 2', 'Lesson 1', 'Read the passage and answer the questions:\n\nWater is the most important thing on Earth. We use it for drinking, cooking and washing. But clean water is not available everywhere. Many people walk for hours to find it. We can help by turning off the tap while brushing our teeth and by fixing broken pipes.\n\n1. Why is water important?\n2. How can we save water at home?', [], '1) We use it for drinking, cooking and washing.  2) By turning off the tap and fixing broken pipes.', 4, true),
    mk('story', 'Unit 3', 'Lesson 1', 'Answer the following questions:\n\n1. Why did the narrator feel worried at the beginning of the story?', [], 'Because he had lost his notebook.', 1, true),
    mk('story', 'Unit 3', 'Lesson 1', 'Answer the following questions:\n\n2. What did Sara decide to do at the end?', [], 'She decided to tell the truth.', 1, true),
    mk('rewrite', 'Unit 1', 'Lesson 1', 'Rewrite using the word in brackets: He started playing tennis three years ago. (for)', [], 'He has played tennis for three years.', 1, true),
    mk('rewrite', 'Unit 2', 'Lesson 2', 'Rewrite using the word in brackets: "I will visit my uncle tomorrow," said Ali. (that)', [], 'Ali said that he would visit his uncle the next day.', 1, true),
    mk('dialogue', 'Unit 2', 'Lesson 2', 'Complete the dialogue:\n\nSara: What are you going to do at the weekend?\nOmar: (1) ………………………………\nSara: (2) ………………………………\nOmar: I usually play football with my friends.\nSara: (3) ………………………………', [], '1) I am going to visit my grandmother.  2) What do you usually do?  3) That sounds great.', 3)
  ];
}

/* ============================================================
   3) لصق دفعة أسئلة + التحليل
   ============================================================ */
routes.paste = () => {
  const n = UI.parsed.length;
  return `
  <div class="page-head">
    <div class="page-title">لصق دفعة أسئلة</div>
    <div class="page-sub">الصق قسم كامل من ملفك، والتطبيق يفصله لأسئلة</div>
  </div>
  ${n ? '' : `
  <div class="card tight" style="margin-bottom:11px">
    <div class="rowbtns">
      <button class="btn sm" id="p-file-btn">ارفع ملف Word أو PDF</button>
      <span class="tiny" id="p-file-status" style="color:#71766b;align-self:center">.docx · .pdf · .txt</span>
    </div>
    <input type="file" id="p-file" accept=".docx,.pdf,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain" hidden>
    <div class="hint" style="margin-top:7px">الملف بيتقرأ على الجهاز — مفيش حاجة بتترفع لأي سيرفر. بعد القراءة تقدر تعدّل النص قبل الفصل.</div>
  </div>
  <div class="frow" style="margin-bottom:9px">
    <div class="fld"><label>الصف</label>
      <select id="p-grade">${GRADES.map(g => `<option value="${g.id}" ${UI.pasteMeta.grade === g.id ? 'selected' : ''}>${g.ar}</option>`).join('')}</select>
    </div>
    <div class="fld"><label>الوحدة</label><input id="p-unit" value="${esc(UI.pasteMeta.unit || '')}" placeholder="Unit 2"></div>
  </div>
  <div class="fld" style="margin-bottom:9px"><label>الدرس / Lesson</label><input id="p-lesson" value="${esc(UI.pasteMeta.lesson || '')}" placeholder="Lesson 3 — Healthy Food"></div>
  <div class="fld"><label>النوع الافتراضي (لو مفيش عنوان قسم في النص)</label>
    <select id="p-type">${TYPES.map(t => `<option value="${t.id}" ${UI.pasteMeta.type === t.id ? 'selected' : ''}>${t.ar}</option>`).join('')}</select>
  </div>
  <div class="fld ltr"><label>النص الملصوق</label>
    <textarea id="p-text" class="pastebox" placeholder="Choose the correct answer:
1. My brother is very ……… ; he always helps people.
a) generous   b) mean   c) lazy   d) silent
2. …"></textarea>
    <div class="hint">بيفهم: أرقام الأسئلة (1. / 1))، الاختيارات (a) b) c) d))، وعناوين الأقسام زي Choose the correct answer / Rewrite / Read and answer.</div>
  </div>
  <button class="btn btn-block bigbtn" data-act="parse">فصل الأسئلة</button>
  `}
  ${n ? reviewHTML() : ''}
  `;
};

function reviewHTML() {
  const mcq = UI.parsed.filter(p => T(p.type).kind === 'mcq').length;
  const noAns = UI.parsed.filter(p => !p.answer).length;
  return `
  <div class="pstat">
    <div class="p"><b>${UI.parsed.length}</b><small>سؤال اتفصل</small></div>
    <div class="p"><b>${mcq}</b><small>اختياري</small></div>
    <div class="p"><b>${UI.parsed.length - mcq}</b><small>مكتوب</small></div>
    <div class="p"><b style="color:${noAns ? '#8a3a32' : '#1e4d42'}">${noAns}</b><small>من غير إجابة</small></div>
  </div>
  <div class="frow" style="margin-bottom:9px">
    <div class="fld"><label>الصف لكل الأسئلة</label>
      <select id="p-grade-all">${GRADES.map(g => `<option value="${g.id}" ${UI.pasteMeta.grade === g.id ? 'selected' : ''}>${g.ar}</option>`).join('')}</select>
    </div>
    <div class="fld"><label>الوحدة لكل الأسئلة</label><input id="p-unit-all" value="${esc(UI.pasteMeta.unit || '')}"></div>
  </div>
  <div class="fld" style="margin-bottom:9px"><label>الدرس لكل الأسئلة</label><input id="p-lesson-all" value="${esc(UI.pasteMeta.lesson || '')}"></div>
  <div class="sechead"><h2>راجع قبل الحفظ</h2>
    <button class="mini-btn" data-act="resetparsed" style="margin-inline-start:auto">لصق/ملف جديد</button>
  </div>
  <div id="rlist">
    ${UI.parsed.map((p, i) => rvCard(p, i)).join('')}
  </div>
  <button class="btn btn-block bigbtn" data-act="saveparsed" style="margin-top:6px">احفظ ${UI.parsed.length} سؤال في البنك</button>
  <div class="savenote">الحفظ بيضيفهم للبنك مرة واحدة</div>`;
}

function rvCard(p, i) {
  const t = T(p.type);
  const rows = Math.min(12, Math.max(3, Math.ceil((p.text || '').length / 60) + (p.text || '').split('\n').length));
  return `
  <div class="rv ${!p.text ? 'bad' : ''}" data-i="${i}">
    <div class="rvtop">
      <span class="rvnum">${i + 1}</span>
      <select class="rv-type" data-i="${i}">
        ${TYPES.map(x => `<option value="${x.id}" ${p.type === x.id ? 'selected' : ''}>${x.ar}</option>`).join('')}
      </select>
      <span class="rvacts">
        <button class="mini-btn" data-act="mergenext" data-i="${i}" title="دمج مع اللي بعده">دمج ↓</button>
        <button class="mini-btn" data-act="splitq" data-i="${i}" title="قسّم عند الأسطر الفاضية">قسّم</button>
        <button class="mini-btn del" data-act="delparsed" data-i="${i}">حذف</button>
      </span>
    </div>
    <textarea class="rv-text" data-i="${i}" rows="${rows}">${esc(p.text)}</textarea>
    ${t.kind === 'mcq' ? `<div class="choices" style="margin-top:6px">
      ${[0, 1, 2, 3].map(k => `<div class="choice">
        <span class="lt">${'abcd'[k]}</span>
        <input class="rv-ch" data-i="${i}" data-k="${k}" value="${esc((p.choices || [])[k] || '')}" placeholder="اختيار ${'abcd'[k]}">
      </div>`).join('')}
    </div>` : ''}
    <div class="rowline">
      <input class="rv-unit" data-i="${i}" value="${esc(p.unit || '')}" placeholder="الوحدة" style="max-width:110px">
      <input class="rv-lesson" data-i="${i}" value="${esc(p.lesson || '')}" placeholder="الدرس">
    </div>
    <div class="rowline">
      <input class="rv-ans" data-i="${i}" value="${esc(p.answer || '')}" placeholder="الإجابة الصح / مفتاح التصحيح" style="direction:ltr;text-align:left">
      <input class="rv-marks" data-i="${i}" type="number" min="0.5" step="0.5" value="${p.marks || 1}" style="width:64px;flex:0 0 auto;text-align:center" title="الدرجة">
    </div>
  </div>`;
}

routes.after_paste = () => {
  wireImport();
  const save = $('#p-grade'); if (save) save.addEventListener('change', () => { UI.pasteMeta.grade = save.value; });
  const un = $('#p-unit'); if (un) un.addEventListener('input', () => { UI.pasteMeta.unit = un.value; });
  const ls = $('#p-lesson'); if (ls) ls.addEventListener('input', () => { UI.pasteMeta.lesson = ls.value; });
  const ty = $('#p-type'); if (ty) ty.addEventListener('change', () => { UI.pasteMeta.type = ty.value; });

  const ga = $('#p-grade-all');
  if (ga) ga.addEventListener('change', () => {
    UI.pasteMeta.grade = ga.value; UI.parsed.forEach(p => p.grade = ga.value); toast('الصف اتغيّر لكل الأسئلة');
  });
  const ua = $('#p-unit-all');
  if (ua) ua.addEventListener('input', () => { UI.pasteMeta.unit = ua.value; UI.parsed.forEach(p => p.unit = ua.value); });
  const la = $('#p-lesson-all');
  if (la) la.addEventListener('input', () => { UI.pasteMeta.lesson = la.value; UI.parsed.forEach(p => p.lesson = la.value); });

  // edits write straight back into UI.parsed
  $$('.rv-text').forEach(el => el.addEventListener('input', () => { UI.parsed[+el.dataset.i].text = el.value; }));
  $$('.rv-ch').forEach(el => el.addEventListener('input', () => {
    const p = UI.parsed[+el.dataset.i]; p.choices = p.choices || ['', '', '', '']; p.choices[+el.dataset.k] = el.value;
  }));
  $$('.rv-ans').forEach(el => el.addEventListener('input', () => { UI.parsed[+el.dataset.i].answer = el.value; }));
  $$('.rv-unit').forEach(el => el.addEventListener('input', () => { UI.parsed[+el.dataset.i].unit = el.value; }));
  $$('.rv-lesson').forEach(el => el.addEventListener('input', () => { UI.parsed[+el.dataset.i].lesson = el.value; }));
  $$('.rv-marks').forEach(el => el.addEventListener('input', () => { UI.parsed[+el.dataset.i].marks = parseFloat(el.value) || 1; }));
  $$('.rv-type').forEach(el => el.addEventListener('change', () => {
    const p = UI.parsed[+el.dataset.i];
    p.type = el.value;
    if (T(p.type).kind === 'mcq' && (!p.choices || !p.choices.length)) p.choices = ['', '', '', ''];
    if (T(p.type).kind === 'written') p.choices = [];
    p.marks = autoMarks(p);
    route();
  }));
};

/* ---------- التحليل ---------- */
const ARD = { '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4', '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9', '۰': '0', '۱': '1', '۲': '2', '۳': '3', '۴': '4', '۵': '5', '۶': '6', '۷': '7', '۸': '8', '۹': '9' };
function normPaste(s) {
  return String(s || '')
    .replace(/[\u0660-\u0669\u06F0-\u06F9]/g, c => ARD[c] || c)
    .replace(/\u00A0/g, ' ')
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]+$/gm, '')
    .replace(/\n{3,}/g, '\n\n');
}

const HEAD_RULES = [
  [/\b(re-?order|rearrange|put the words in order|unscramble)\b|إعادة\s*الترتيب|رتب/i, 'reorder'],
  [/\bpunctuat/i, 'punct'],
  [/\b(rewrite|re-?write|rephrase)\b|أعد\s*الصياغة|اعد\s*الصياغة|إعادة\s*الصياغة/i, 'rewrite'],
  [/\btranslat|ترجم|الترجمة/i, 'translate'],
  [/\bdialogue\b|\bconversation\b|الحوار|المحادثة/i, 'dialogue'],
  [/\b(read (the|and)|comprehension|passage)\b|القطعة|اقرأ|الفهم/i, 'passage'],
  [/\b(complete the text|correct form|word form|brackets|complete the sentences)\b|أكمل\s*النص|اكمل\s*النص|صيغة\s*الكلمة/i, 'complete'],
  [/\b(write a? ?(paragraph|composition|essay)|paragraph about|writing)\b|البراجراف|التعبير|موضوع\s*تعبير|اكتب\s*موضوع/i, 'essay'],
  [/\b(answer the|answer these|story|questions about the story)\b|القصة|أجب|اجب/i, 'story'],
  [/\bchoose\b|\bmultiple choice\b|اختر|اختار/i, 'mcq']
];
function headerType(line) {
  const s = line.trim();
  if (!s || s.length > 160) return null;
  if (/^\s*\d{1,3}\s*[\.\)]/.test(s)) return null;   // ده سؤال مش عنوان
  for (const [re, t] of HEAD_RULES) {
    if (re.test(s)) {
      if (t === 'mcq') return /grammar|قواعد/i.test(s) ? 'mcq_grammar' : 'mcq_vocab';
      return t;
    }
  }
  return null;
}

const NUM_RE = /^\s*(\d{1,3})\s*[\.\)\-–—]\s+/;
const CH_RE = /(?:^|[\s\t])\(?([a-dA-D])[\.\)]\s+/g;

function splitChoices(block) {
  // markers a) b) c) d) — سواء في سطر واحد أو كل واحد في سطر
  const marks = [];
  let m; CH_RE.lastIndex = 0;
  const flat = block.replace(/\n/g, ' ');
  while ((m = CH_RE.exec(flat)) !== null) {
    marks.push({ letter: m[1].toLowerCase(), start: m.index, end: m.index + m[0].length });
  }
  if (marks.length < 2) return null;
  // لازم يبدأ من a وبعدين b
  const first = marks[0];
  if (first.letter !== 'a') return null;
  const ordered = [first];
  for (let i = 1; i < marks.length; i++) {
    if (marks[i].letter === 'abcd'[ordered.length]) ordered.push(marks[i]);
    if (ordered.length === 4) break;
  }
  if (ordered.length < 2) return null;
  const stem = flat.slice(0, ordered[0].start).trim();
  const choices = ordered.map((mk, i) => {
    const end = i + 1 < ordered.length ? ordered[i + 1].start : flat.length;
    return flat.slice(mk.end, end).trim().replace(/\s+/g, ' ');
  });
  return { stem, choices };
}

function autoMarks(p) {
  const t = T(p.type);
  if (t.kind === 'mcq') return 1;
  if (p.type === 'passage') return 4;
  if (p.type === 'essay') return 4;
  const blanks = (p.text.match(/\(\s*\d{1,2}\s*\)/g) || []).length;
  if (p.type === 'complete' || p.type === 'dialogue') return Math.max(1, blanks || 3);
  return 1;
}

function parseBulk(raw, def) {
  const text = normPaste(raw);
  const lines = text.split('\n');
  const out = [];
  let curType = def.type || 'mcq_vocab';
  let sectionLines = [];       // محتوى القسم الحالي (للأنواع غير المقسمة)
  let blocks = [];             // بلوكات الأسئلة (للأنواع المقسمة)
  let cur = null;
  let sectionInstruction = '';

  const flushCur = () => { if (cur) { blocks.push(cur); cur = null; } };
  const flushSection = () => {
    flushCur();
    const t = T(curType);
    const body = sectionLines.join('\n').trim();
    if (body) {
      if (t.kind === 'written' && ['complete', 'passage', 'dialogue', 'essay'].includes(curType)) {
        // القسم كله سؤال واحد
        out.push(makeParsed({ type: curType, text: body }));
      } else if (blocks.length) {
        blocks.forEach(b => out.push(makeParsed({ type: curType, text: (sectionInstruction ? '' : '') + b.text })));
      } else {
        out.push(makeParsed({ type: curType, text: body }));
      }
    } else if (blocks.length) {
      blocks.forEach(b => out.push(makeParsed({ type: curType, text: b.text })));
    }
    blocks = []; sectionLines = []; sectionInstruction = '';
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const ht = headerType(line);
    if (ht) {
      flushSection();
      curType = ht;
      sectionInstruction = line.trim();
      continue;
    }
    const nm = line.match(NUM_RE);
    if (nm) {
      const t = T(curType);
      const nosplit = ['complete', 'passage', 'dialogue', 'essay'].includes(curType);
      if (nosplit) {
        sectionLines.push(line);
        continue;
      }
      flushCur();
      cur = { text: line.replace(NUM_RE, '').trim() };
      continue;
    }
    if (cur) cur.text += '\n' + line;
    else sectionLines.push(line);
  }
  flushSection();

  // فصل الاختيارات + الإجابة
  return out.map(p => {
    if (T(p.type).kind === 'mcq') {
      const sp = splitChoices(p.text);
      if (sp) { p.text = sp.stem; p.choices = sp.choices; }
      else p.choices = [];
    }
    // إجابة مكتوبة في النص
    const am = p.text.match(/(?:^|\n)\s*(?:answer|ans|key|الإجابة|الاجابة|مفتاح)\s*[:\-]\s*([^\n]+)/i);
    if (am) { p.answer = am[1].trim(); p.text = p.text.replace(am[0], '').trim(); }
    p.marks = autoMarks(p);
    p.open = T(p.type).kind === 'written';
    return p;
  }).filter(p => p.text && p.text.trim().length > 1);
}

function makeParsed(o) {
  return {
    id: uid('p_'),
    grade: UI.pasteMeta.grade || 'm1',
    unit: UI.pasteMeta.unit || '',
    lesson: UI.pasteMeta.lesson || '',
    type: o.type,
    text: (o.text || '').trim(),
    choices: o.choices || [],
    answer: o.answer || '',
    marks: o.marks || 1,
    open: T(o.type).kind === 'written'
  };
}

/* أفعال شاشة اللصق */
const ACT2 = {
  parse() {
    const raw = $('#p-text').value;
    if (!raw.trim()) { toast('الصق النص الأول'); return; }
    UI.pasteMeta.grade = $('#p-grade').value;
    UI.pasteMeta.unit = $('#p-unit').value.trim();
    UI.pasteMeta.type = $('#p-type').value;
    const res = parseBulk(raw, UI.pasteMeta);
    if (!res.length) { toast('مش لاقي أسئلة — شوف النوع الافتراضي'); return; }
    UI.parsed = res;
    toast('اتفصلوا ' + res.length + ' سؤال');
    route();
  },
  delparsed(d) { UI.parsed.splice(+d.i, 1); route(); },
  resetparsed() { UI.parsed = []; route(); },
  mergenext(d) {
    const i = +d.i; if (i >= UI.parsed.length - 1) return;
    const a = UI.parsed[i], b = UI.parsed[i + 1];
    a.text = (a.text + '\n' + b.text).trim();
    a.choices = (a.choices || []).concat(b.choices || []);
    if (!a.answer && b.answer) a.answer = b.answer;
    UI.parsed.splice(i + 1, 1); route();
  },
  splitq(d) {
    const i = +d.i, p = UI.parsed[i];
    const parts = p.text.split(/\n\s*\n/).map(s => s.trim()).filter(Boolean);
    if (parts.length < 2) { toast('مفيش أسطر فاضية تقسّمها'); return; }
    const newOnes = parts.map(t => Object.assign(clone(p), { id: uid('p_'), text: t, choices: [], answer: '' }));
    UI.parsed.splice(i, 1, ...newOnes); route();
  },
  saveparsed() {
    if (!UI.parsed.length) return;
    const g = $('#p-grade-all').value;
    const u = $('#p-unit-all').value.trim();
    UI.parsed.forEach(p => {
      DB.questions.push({
        id: uid('q_'), grade: g, school: UI.school || 'gov', unit: u || p.unit || '', lesson: p.lesson || '', type: p.type, text: p.text,
        choices: p.choices || [], answer: p.answer || '', open: !!p.open, marks: p.marks || 1,
        created: new Date().toISOString(), uses: []
      });
    });
    saveDB(true);
    const n = UI.parsed.length;
    UI.parsed = []; UI.grade = g;
    toast('اتحفظوا ' + n + ' سؤال');
    go('#bank');
  }
};
const _ACT_old = ACT;
ACT = function (act, d, el) {   // eslint-disable-line
  if (ACT2[act]) return ACT2[act](d, el);
  return _ACT_old(act, d, el);
};

/* ============================================================
   4) مولّد الامتحان
   ============================================================ */
routes.gen = () => {
  const g = UI.specGrade;
  const spec = specOf(g);
  const sc = UI.school || 'gov';
  const inG = x => x.grade === g && (!x.school || x.school === sc);
  const pool0 = DB.questions.filter(inG).concat((DB.words || []).filter(inG));
  const allUnits = [...new Set(pool0.map(q => q.unit).filter(Boolean))].sort();
  const allLessons = [...new Set(pool0.map(q => q.lesson).filter(Boolean))].sort();
  // لو الوحدة/الدرس اتشالوا من الصف، ننضّف الاختيار
  [...UI.selUnits].forEach(u => { if (!allUnits.includes(u)) UI.selUnits.delete(u); });
  [...UI.selLessons].forEach(l => { if (!allLessons.includes(l)) UI.selLessons.delete(l); });

  const inScope = q => q.grade === g
    && (!UI.selUnits.size || UI.selUnits.has(q.unit))
    && (!UI.selLessons.size || UI.selLessons.has(q.lesson));
  const pool = DB.questions.filter(inScope);
  const avail = id => pool.filter(q => q.type === id).length;
  const totalQ = spec.reduce((a, s) => a + (+s.n || 0), 0);
  const totalM = spec.reduce((a, s) => a + (+s.n || 0) * (+s.m || 0), 0);
  const missing = spec.filter(s => (+s.n || 0) > 0 && avail(s.t) < (+s.n || 0));
  const scopeTxt = (!UI.selUnits.size && !UI.selLessons.size) ? 'كل المنهج'
    : (UI.selUnits.size ? UI.selUnits.size + ' وحدة' : '') + (UI.selUnits.size && UI.selLessons.size ? ' · ' : '') + (UI.selLessons.size ? UI.selLessons.size + ' درس' : '');

  return `
  <div class="page-head">
    <div class="page-title">مولّد الامتحان</div>
    <div class="page-sub">اختار الصف والوحدات، ظبّط عدد الأسئلة، واطلع الورقة</div>
  </div>
  <div class="fld" style="margin-bottom:10px"><label>الصف</label>
    ${schoolChips()}
    <select id="g-grade">${GRADES.map(x => `<option value="${x.id}" ${g === x.id ? 'selected' : ''}>${x.ar}</option>`).join('')}</select>
  </div>

  ${allUnits.length ? `<div class="sechead"><h2>الوحدات</h2><span class="c">${pool.length} سؤال في النطاق</span></div>
  <div class="filters">
    <button class="chip" data-act="gunit" data-u="" aria-pressed="${!UI.selUnits.size}">كل المنهج</button>
    ${allUnits.map(u => `<button class="chip" data-act="gunit" data-u="${esc(u)}" aria-pressed="${UI.selUnits.has(u)}">${esc(u)}</button>`).join('')}
  </div>` : ''}

  ${allLessons.length ? `<div class="sechead"><h2>الدروس</h2><span class="c">${allLessons.length}</span></div>
  <div class="filters">
    <button class="chip" data-act="glesson" data-u="" aria-pressed="${!UI.selLessons.size}">كل الدروس</button>
    ${allLessons.map(u => `<button class="chip" data-act="glesson" data-u="${esc(u)}" aria-pressed="${UI.selLessons.has(u)}">${esc(u)}</button>`).join('')}
  </div>` : '<div class="noteline">ضيف «الدرس» للأسئلة عشان تقدر تسحب من درس معيّن.</div>'}

  <div class="sechead"><h2>مواصفات الورقة</h2><span class="c">${scopeTxt}</span></div>
  <div class="spec">
    <div class="sh"><div>القسم</div><div style="text-align:center">عدد</div><div style="text-align:center">درجة</div><div></div></div>
    ${spec.map((s, i) => {
      const t = T(s.t); const a = avail(s.t);
      return `<div class="sr" data-row="${i}">
        <div class="nm">${t.ar}<small>${t.en}</small></div>
        <input type="number" min="0" step="1" value="${s.n}" data-i="${i}" data-k="n">
        <input type="number" min="0.5" step="0.5" value="${s.m}" data-i="${i}" data-k="m">
        <div class="av ${a < (+s.n || 0) ? 'low' : ''}" data-av="${s.t}">${a}</div>
      </div>`;
    }).join('')}
  </div>
  <div class="frow" style="margin-bottom:12px">
    <div class="fld"><label>ضيف قسم للورقة</label>
      <select id="g-addtype">
        <option value="">— اختار نوع —</option>
        ${TYPES.filter(t => !spec.some(s => s.t === t.id)).map(t => `<option value="${t.id}">${t.ar}</option>`).join('')}
      </select>
    </div>
    <div class="fld"><label>عنوان الورقة (اختياري)</label>
      <input id="g-title" value="${esc(UI.paper && UI.paper.grade === g ? UI.paper.title : '')}" placeholder="English Exam — Term 1">
    </div>
  </div>
  <div class="frow" style="margin-bottom:12px">
    <div class="fld"><label>عدد الأسئلة المكتوبة (0 = حسب المواصفات)</label>
      <input id="g-written" type="number" min="0" max="40" value="${+UI.paperOpts.written || 0}">
    </div>
  </div>
  <div class="sechead"><h2>اتجاه الورقة</h2></div>
  <div class="filters">
    <button class="chip" data-act="porient" data-u="portrait" aria-pressed="${UI.paperOpts.orientation === 'portrait'}">طولي</button>
    <button class="chip" data-act="porient" data-u="landscape" aria-pressed="${UI.paperOpts.orientation === 'landscape'}">بالعرض</button>
  </div>
  <div class="sechead"><h2>محتوى الورقة</h2></div>
  <div class="filters">
    <button class="chip" data-act="pcontent" data-u="questions" aria-pressed="${UI.paperOpts.content === 'questions'}">أسئلة بس</button>
    <button class="chip" data-act="pcontent" data-u="dict" aria-pressed="${UI.paperOpts.content === 'dict'}">تسميع بس</button>
    <button class="chip" data-act="pcontent" data-u="both" aria-pressed="${UI.paperOpts.content === 'both'}">الاتنين مع بعض</button>
  </div>
  ${UI.paperOpts.content !== 'questions' ? `
  <div class="frow" style="margin-top:9px">
    <div class="fld"><label>عدد كلمات التسميع</label><input id="g-dictn" type="number" min="1" max="40" value="${UI.paperOpts.dictN}"></div>
    <div class="fld"><label>اتجاه التسميع</label>
      <select id="g-dictdir">
        <option value="ar2en" ${UI.paperOpts.dictDir === 'ar2en' ? 'selected' : ''}>عربي → إنجليزي</option>
        <option value="en2ar" ${UI.paperOpts.dictDir === 'en2ar' ? 'selected' : ''}>إنجليزي → عربي</option>
        <option value="mix" ${UI.paperOpts.dictDir === 'mix' ? 'selected' : ''}>مختلط</option>
      </select>
    </div>
  </div>
  ${UI.paperOpts.content === 'both' ? (UI.paperOpts.orientation === 'landscape'
      ? '<div class="warnline">بالعرض + الاتنين: عمود أسئلة وعمود تسميع جنب بعض.</div>'
      : '<div class="warnline">طولي + الاتنين: الأسئلة الأول، والتسميع في صفحة لوحده بعدها.</div>') : ''}
  ` : ''}
  <div class="spectotal"><span>الإجمالي</span><span id="gtot">${totalQ} سؤال · ${totalM} درجة</span></div>
  ${missing.length ? `<div class="warnline">ناقص أسئلة في: ${missing.map(s => T(s.t).ar + ' (' + avail(s.t) + '/' + s.n + ')').join(' · ')} — الورقة هتطلع بالمتاح.</div>` : ''}
  <button class="btn btn-block bigbtn" data-act="genpaper" style="margin-top:10px">ولّد الورقة</button>
  ${UI.paper ? '<button class="btn btn-ghost btn-block" data-act="goto" data-to="#paper" style="margin-top:8px">افتح آخر ورقة اتولّدت</button>' : ''}
  <div class="savenote">التوليد بيسحب أسئلة متوازنة على الوحدات، وبيفضّل اللي ماستُخدمش قبل كده</div>`;
};

routes.after_gen = () => {
  const gs = $('#g-grade');
  gs.addEventListener('change', () => {
    UI.specGrade = gs.value; UI.selUnits.clear(); UI.selLessons.clear(); route();
  });
  const upd = () => {
    const spec = specOf(UI.specGrade);
    const q = spec.reduce((a, s) => a + (+s.n || 0), 0);
    const m = spec.reduce((a, s) => a + (+s.n || 0) * (+s.m || 0), 0);
    $('#gtot').textContent = q + ' سؤال · ' + m + ' درجة';
  };
  $$('.spec input').forEach(inp => inp.addEventListener('input', () => {
    const spec = specOf(UI.specGrade);
    const row = spec[+inp.dataset.i];
    if (!row) return;
    row[inp.dataset.k] = inp.dataset.k === 'n' ? clampInt(inp.value, 0, 60) : Math.max(0.5, parseFloat(inp.value) || 1);
    saveDB(); upd();
  }));
  const at = $('#g-addtype');
  at.addEventListener('change', () => {
    if (!at.value) return;
    specOf(UI.specGrade).push({ t: at.value, n: 1, m: T(at.value).kind === 'mcq' ? 1 : 2 });
    saveDB(); route();
  });
  const dn = $('#g-dictn');
  if (dn) dn.addEventListener('input', () => { UI.paperOpts.dictN = clampInt(dn.value, 1, 40); });
  const dd = $('#g-dictdir');
  if (dd) dd.addEventListener('change', () => { UI.paperOpts.dictDir = dd.value; });
  const gw = $('#g-written');
  if (gw) gw.addEventListener('input', () => { UI.paperOpts.written = clampInt(gw.value, 0, 40); });
};

/* ---------- التوليد ---------- */
function lastUse(q) {
  const u = q.uses || [];
  if (!u.length) return 0;
  return new Date(u[u.length - 1].date || 0).getTime() || 0;
}
function pickBalanced(cands, n) {
  const byUnit = new Map();
  cands.forEach(q => { const k = q.unit || '—'; if (!byUnit.has(k)) byUnit.set(k, []); byUnit.get(k).push(q); });
  byUnit.forEach(arr => arr.sort((a, b) => lastUse(a) - lastUse(b) || Math.random() - 0.5));
  const units = [...byUnit.keys()];
  const picked = []; let round = 0;
  while (picked.length < n && round < 60) {
    let added = false;
    for (const u of units) {
      const arr = byUnit.get(u);
      if (arr.length > round) { picked.push(arr[round]); added = true; if (picked.length >= n) break; }
    }
    if (!added) break;
    round++;
  }
  return picked;
}

function unitLineOf() {
  const us = [...UI.selUnits], ls = [...UI.selLessons];
  if (!us.length) return '';
  const u = us.length === 1 ? us[0] : us.join(' · ');
  const l = ls.length ? (ls.length === 1 ? ls[0] : ls.join(',')) : '';
  return u + (l ? ' L (' + l + ')' : '');
}

function genPaper(grade, title) {
  const school0 = UI.school || 'gov';
  let spec = specOf(grade, school0).map(r => ({ t: r.t, n: +r.n || 0, m: +r.m || 1 }));
  // عدد الأسئلة المكتوبة اللي المستر بيحدده: بيوزّع على الأقسام المكتوبة بالنسبة
  const wantWritten = +(UI.paperOpts.written || 0);
  if (wantWritten > 0) {
    const written = spec.filter(r => T(r.t).kind !== 'mcq');
    const totalW = written.reduce((a, r) => a + r.n, 0);
    if (totalW > 0 && written.length) {
      const exact = written.map(r => r.n * wantWritten / totalW);
      const base = exact.map(v => Math.max(1, Math.floor(v)));
      let sum = base.reduce((a, b) => a + b, 0);
      const order = exact.map((v, i) => ({ i: i, frac: v - Math.floor(v) })).sort((x, y) => y.frac - x.frac);
      let k = 0;
      while (sum < wantWritten && k < order.length * 8) { base[order[k % order.length].i]++; sum++; k++; }
      while (sum > wantWritten) { const idx = base.indexOf(Math.max(...base)); if (base[idx] <= 1) break; base[idx]--; sum--; }
      written.forEach((r, i) => { r.n = base[i]; });
    }
  }
  const used = new Set();
  const sections = [];
  const warns = [];
  const school = UI.school || 'gov';
  const inScope = q => q.grade === grade && (!q.school || q.school === school)
    && (!UI.selUnits.size || UI.selUnits.has(q.unit))
    && (!UI.selLessons.size || UI.selLessons.has(q.lesson));
  spec.forEach(s => {
    const n = +s.n || 0; if (!n) return;
    const cands = DB.questions.filter(q => inScope(q) && q.type === s.t && !used.has(q.id));
    const picked = pickBalanced(cands, n);
    picked.forEach(q => used.add(q.id));
    if (picked.length < n) warns.push(T(s.t).ar + ': اتسحب ' + picked.length + ' من ' + n);
    if (picked.length) sections.push({ type: s.t, marks: +s.m || 1, items: picked });
  });
  const totalMarks = sections.reduce((a, s) => a + s.items.length * s.marks, 0);
  const id = uid('e_');
  const opts = UI.paperOpts;
  let dict = null;
  if (opts.content !== 'questions') {
    const wp = DB.words.filter(w => w.grade === grade && (!w.school || w.school === school)
      && (!UI.selUnits.size || UI.selUnits.has(w.unit))
      && (!UI.selLessons.size || UI.selLessons.has(w.lesson))).slice();
    shuffle(wp);
    const take = wp.slice(0, Math.min(opts.dictN || 10, wp.length));
    const dirMode = (opts.layout === 'sample') ? 'mix' : opts.dictDir;
    const parts = { en2ar: [], ar2en: [] };
    take.forEach((w, i) => {
      let dir = dirMode;
      if (dir === 'mix') dir = i % 2 ? 'en2ar' : 'ar2en';
      parts[dir].push(w);
    });
    if (take.length) dict = { parts: parts, total: take.length };
    else warns.push('مفيش كلمات تسميع في النطاق المختار');
  }
  const orientation = opts.orientation;
  return {
    id, grade, title: title || ('English Exam — ' + GAR(grade)),
    date: todayISO(), sections, totalMarks, warns, saved: false,
    content: opts.content, orientation: orientation, dict: dict, school: school0,
    layout: opts.layout || 'sample', unitLine: unitLineOf(),
    created: new Date().toISOString()
  };
}

/* ---------- عرض الورقة ---------- */
function wmTiles() {
  let s = '';
  for (let r = 0; r < 6; r++) for (let c = 0; c < 3; c++) {
    s += `<i style="top:${8 + r * 16}%;left:${-6 + c * 40}%">The Infinity Series</i>`;
  }
  return s;
}

const LINES_TYPES = ['story', 'rewrite', 'translate', 'essay', 'passage'];
function paperBlocks(paper) {
  const blocks = [];
  paper.sections.forEach(sec => {
    const t = T(sec.type);
    const en = t.en || t.ar;
    const last = blocks[blocks.length - 1];
    if (last && last.en === en && last.kind === t.kind) last.sections.push(sec);
    else blocks.push({ en: en, kind: t.kind, sections: [sec] });
  });
  blocks.forEach(b => {
    b.items = [];
    b.sections.forEach(s => s.items.forEach((q, i) => b.items.push({
      q: q, marks: s.qmarks ? (s.qmarks[i] || 1) : s.marks, type: s.type
    })));
    b.marks = b.items.reduce((a, it) => a + it.marks, 0);
  });
  return blocks;
}

function paperHTML(paper, mode) {
  if ((paper.layout || 'sample') === 'sample') return paperSampleHTML(paper, mode);
  const isKey = mode === 'key';
  let n = 0;
  const secs = paperBlocks(paper).map(b => {
    const qs = b.items.map((it, idx) => {
      n++;
      const q = it.q;
      if (isKey) {
        return `<div class="q"><span class="qn">${n}.</span><div class="qbody"><span class="qt ${isArabic(q.answer) ? 'ar' : ''}">${esc(q.answer || '—')}</span></div></div>`;
      }
      const choices = (q.choices && q.choices.length)
        ? `<div class="ch ${q.choices.length > 2 ? '' : 'one'}">${q.choices.map((c, i) => `<div><b>${'abcd'[i]})</b>${esc(c)}</div>`).join('')}</div>`
        : (LINES_TYPES.includes(it.type) ? Array.from({ length: Math.max(1, Math.min(4, Math.round(it.qmarks ? (it.qmarks[idx] || 1) : it.marks))) }).map(() => '<div class="lines"></div>').join('') : '');
      return `<div class="q"><span class="qn">${n}.</span><div class="qbody"><span class="qt ${isArabic(q.text) ? 'ar' : ''}">${esc(q.text)}</span>${choices}</div></div>`;
    }).join('');
    return `<div class="sec"><h3>${esc(b.en)}<span>${b.marks} marks</span></h3>${qs}</div>`;
  }).join('');

  const both = paper.content === 'both' && paper.dict;
  const dictOnly = paper.content === 'dict';
  const qBlock = secs;
  const dBlock = paper.dict ? dictBlockHTML(paper.dict, isKey) : '';
  const two = both && paper.orientation === 'landscape';
  const cls = 'paper' + (paper.orientation === 'landscape' ? ' landscape' : '') + (two ? ' two' : '');
  return `<div class="${cls}">
    <div class="wm">${wmTiles()}</div>
    <div class="ph">
      <div class="pl">The Infinity Series<br><span style="font-weight:600;color:#5c6157">English</span></div>
      <div class="pmark"><span class="inf">&#8734;</span><span class="ma">MA</span></div>
      <div class="pr">محمد عبد الهادي<br>${esc(GAR(paper.grade))}</div>
    </div>
    <h1 class="pt">${esc(paper.title || 'English Exam')}${isKey ? ' — Answer Key' : ''}</h1>
    <div class="psub">${esc(GAR(paper.grade))}${paper.school && paper.school !== 'gov' ? ' · ' + esc(SAR(paper.school)) : ''} · ${esc(fmtDate(paper.date))}</div>
    ${(isKey || paper.booklet) ? '' : `<div class="pmeta">
      <div><i>Name:</i> ………………………………………</div><div><i>Class:</i> ……………………</div>
      <div><i>Date:</i> ………………………………………</div><div><i>Total:</i> ${paper.totalMarks} marks</div>
    </div>`}
    ${two ? `<div class="cols"><div class="col">${dBlock}</div><div class="col">${qBlock}</div></div>`
      : (both ? (qBlock + '<div class="pagebreak"></div>' + dBlock) : (dictOnly ? dBlock : qBlock))}
    <div class="pfoot"><span>The Infinity Series · MA</span><span>${esc(GAR(paper.grade))}</span></div>
  </div>`;
}

/* ---------- ورقة بنموذج المستر: إطارين (تسميع شمال / أسئلة يمين) ---------- */
const GRADE_EN = { p1: 'Primary one', p2: 'Primary two', p3: 'Primary three', p4: 'Primary four', p5: 'Primary five', p6: 'Primary six',
  m1: 'Prep one', m2: 'Prep two', m3: 'Prep three', s1: 'Sec one', s2: 'Sec two', s3: 'Sec three' };
const GEN = id => GRADE_EN[id] || id;
function enDate(d) {
  const dt = d ? new Date(d) : new Date();
  if (isNaN(dt)) return '';
  const m = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  return dt.getDate() + ' ' + m[dt.getMonth()] + ' ' + dt.getFullYear();
}

function vocabPairs(dict) {
  const A = (dict && dict.parts && dict.parts.ar2en) || [];  // عربي معطى → الطالب يكتب الإنجليزي
  const B = (dict && dict.parts && dict.parts.en2ar) || [];  // إنجليزي معطى → الطالب يكتب العربي
  const n = Math.max(A.length, B.length);
  const rows = [];
  for (let i = 0; i < n; i++) rows.push({ en: B[i] || null, ar: A[i] || null });
  return rows;
}

function paperSampleHTML(paper, mode) {
  const isKey = mode === 'key';
  const rows = vocabPairs(paper.dict);
  const vocab = rows.map(r => `<tr>
      <td class="ve">${r.en ? esc(r.en.en) : ''}</td>
      <td class="vd">${isKey && r.en ? `<span class="ans">${esc(r.en.ar)}</span>` : '<span class="dots"></span>'}</td>
      <td class="vd">${isKey && r.ar ? `<span class="ans">${esc(r.ar.en)}</span>` : '<span class="dots"></span>'}</td>
      <td class="va">${r.ar ? esc(r.ar.ar) : ''}</td>
    </tr>`).join('');

  let bandNo = 2;
  const secs = paperBlocks(paper).map(b => {
    let n = 0;
    const maxCh = Math.max(0, ...b.items.map(it => (it.q.choices || []).length));
    let title = b.en;
    if (b.kind === 'mcq' && maxCh >= 5) title = 'Choose the TWO (2) correct answers from the FIVE (5) options:';
    else if (b.kind === 'mcq') title = 'Choose the correct answer from a, b, c or d:';
    const qs = b.items.map(it => {
      n++;
      const q = it.q;
      const choices = (q.choices && q.choices.length)
        ? `<div class="opts">${q.choices.map((c, i) => `<span><b>${'abcdef'[i]}.</b> ${esc(c)}</span>`).join('')}</div>`
        : (LINES_TYPES.includes(it.type)
          ? Array.from({ length: Math.max(1, Math.min(3, Math.round(it.marks))) }).map(() => '<div class="ln"></div>').join('')
          : '<div class="ln"></div>');
      let cleanQ = String(q.text || '').trim();
      const INSTR = [/^choose\s+the\s+correct\s+answer[^:]{0,40}:\s*/i, /^complete\s+the\s+text[^:]{0,80}:\s*/i,
        /^read\s+the\s+passage[^:]{0,40}:\s*/i, /^read\s+and\s+answer[^:]{0,40}:\s*/i,
        /^answer\s+the\s+following\s+questions[^:]{0,20}:\s*/i, /^rewrite[^:]{0,80}:\s*/i,
        /^complete\s+the\s+dialogue[^:]{0,40}:\s*/i, /^choose\s*:\s*/i];
      for (const re of INSTR) { const m = cleanQ.match(re); if (m) { cleanQ = cleanQ.slice(m[0].length).trim(); break; } }
      cleanQ = cleanQ.replace(/^\d{1,3}[.)]\s+/, '');
      if (!isKey) {
        const passM = cleanQ.match(/^([\s\S]*?)(?<![\w(])1[.)]\s+([\s\S]+)$/);
        if (passM && /(?<![\w(])2[.)]\s/.test(cleanQ) && (it.type === 'passage' || /passage|read and answer|read the following/i.test(cleanQ) || /(?<![\w(])3[.)]\s/.test(cleanQ))) {
          const passage = passM[1].trim();
          const rest = cleanQ.slice(passage.length);
          const parts = rest.split(/(?<![\w(])(?=\d{1,2}[.)]\s)/).filter(x => x.trim());
          const inner = `<div class="pbox">${esc(passage)}</div>` + parts.map((pt, i) =>
            `<div class="sub"><span class="n">${i + 1}-</span><div class="qb"><span class="t">${esc(pt.replace(/^\d{1,2}[.)]\s*/, ''))}</span><div class="ln"></div></div></div>`).join('');
          return `<div class="qq blk"><span class="n">${n}-</span><div class="qb">${inner}</div></div>`;
        }
        if (it.type === 'dialogue' || /^[A-Z][a-z]+:/.test(cleanQ)) {
          const dlines = cleanQ.split(/\s*(?=[A-Z][a-z]+:)/).filter(x => x.trim());
          if (dlines.length >= 3) {
            const inner = dlines.map(l => `<div class="dlg"><span class="t">${esc(l.trim())}</span><div class="ln"></div></div>`).join('');
            return `<div class="qq blk"><span class="n">${n}-</span><div class="qb">${inner}</div></div>`;
          }
        }
      }
      const body = isKey ? `<span class="t ans ${isArabic(q.answer) ? 'ar' : ''}">${esc(q.answer || '—')}</span>` : `<span class="t">${esc(cleanQ)}</span>${choices}`;
      return `<div class="qq"><span class="n">${n}-</span><div class="qb">${body}</div></div>`;
    }).join('');
    const ttl = `<div class="sband">${bandNo++}- ${esc(title)}</div>`;
    return ttl + qs;
  }).join('');

  const unitLine = paper.unitLine || '';
  return `<div class="paper sample landscape">
    <div class="mast">
      <div class="mast-l">
        <span class="mono">MA</span>
        <span class="mbrand"><b>The Infinity Series</b><i>Mr. Mohamed Abdulhady</i></span>
      </div>
      <div class="mast-c">
        <b>${esc(paper.title || 'English Exam')}</b>
        <i>${esc(GEN(paper.grade))}${paper.school && paper.school !== 'gov' ? ' · ' + esc(SAR(paper.school)) : ''} · ${esc(enDate(paper.date))}</i>
      </div>
      <div class="mast-r">
        <span class="chip">${esc(unitLine || 'First Term')}</span>
        <span class="chip">${paper.totalMarks} marks</span>
      </div>
    </div>
    <div class="frames">
      <div class="frame left">
        <div class="sband">1- Check your vocab</div>
        <table class="vtab"><tbody>${vocab || '<tr><td class="ve">—</td><td class="vd"></td><td class="vd"></td><td class="va">—</td></tr>'}</tbody></table>
        <div class="signbox">
          <div>اسم الطالب: ......................................................</div>
          <div>توقيع ولى الامر: ......................................................</div>
        </div>
        <div class="spill"></div>
      </div>
      <div class="frame right">
        <div class="qstream">${secs}</div>
      </div>
    </div>
    <div class="foot">
      <span class="fl">The Infinity Series · MA</span>
      <span class="fc">Mr. Muhammad Abdulhady · ${esc((DB.settings && DB.settings.phone) || '01275273058')}</span>
      <span class="fr">English · ${esc(GEN(paper.grade))}</span>
    </div>
  </div>`;
}

function setPageOrient(o) {
  let el = document.getElementById('pageorient');
  if (!el) { el = document.createElement('style'); el.id = 'pageorient'; document.head.appendChild(el); }
  el.textContent = '@page{size:A4 ' + (o === 'landscape' ? 'landscape' : 'portrait') + ';margin:8mm}';
}

routes.paper = () => {
  const p = UI.paper;
  if (!p) return `<div class="empty">مفيش ورقة — روح للمولّد</div>`;
  return `
  <div class="page-head noprint">
    <div class="page-title">الورقة</div>
    <div class="page-sub">${esc(p.title)} · ${esc(GAR(p.grade))} · ${p.totalMarks} درجة${p.saved ? ' · محفوظة في السجل' : ''}</div>
  </div>
  <div class="rowbtns noprint" style="margin-bottom:10px">
    <button class="btn sm" data-act="printpaper">طباعة / PDF</button>
    <button class="btn btn-ghost sm" data-act="wordpaper">تنزيل Word</button>
    <button class="btn btn-ghost sm" data-act="goto" data-to="#key">مفتاح الإجابة</button>
    <button class="btn btn-ghost sm" data-act="goto" data-to="#gen">المولّد</button>
    <button class="btn btn-ghost sm" data-act="goto" data-to="#student">نسخة للطلاب</button>
  </div>
  ${p.warns && p.warns.length ? `<div class="warnline noprint">${p.warns.join(' · ')}</div>` : ''}
  <div class="paperwrap">${paperHTML(p, 'paper')}</div>
  <div class="rowbtns noprint">
    <button class="btn btn-block" data-act="savepaper">${p.saved ? 'محفوظة ✓ — سجّل استخدام الأسئلة تاني' : 'احفظ في السجل وسجّل استخدام الأسئلة'}</button>
  </div>
  <div class="savenote noprint">لو مش عايز تسجل الاستخدام، اطبع أو نزّل Word على طول</div>`;
};

function flowSample() {
  const paper = document.querySelector('.paper.sample');
  if (!paper) return;
  const left = paper.querySelector('.frame.left');
  const spill = left && left.querySelector('.spill');
  const stream = paper.querySelector('.frame.right .qstream');
  const sign = left && left.querySelector('.signbox');
  if (!spill || !stream || !sign) return;
  if (spill.childElementCount) return;
  const band = stream.firstElementChild;
  if (!band || !band.classList.contains('sband')) return;
  const firstQ = band.nextElementSibling;
  if (!firstQ || !firstQ.classList.contains('qq')) return;
  const lb = left.getBoundingClientRect(), st = spill.getBoundingClientRect().top;
  const avail = lb.bottom - st - 22;
  const need = band.getBoundingClientRect().height + firstQ.getBoundingClientRect().height + 10;
  if (!(avail > 110 && need <= avail)) return;
  const limit = lb.bottom - 22;
  spill.appendChild(band); spill.appendChild(firstQ);
  for (let i = 0; i < 4; i++) {
    const next = stream.firstElementChild;
    if (!next || !next.classList.contains('qq')) break;
    const h = next.getBoundingClientRect().height + 4;
    const bottom = spill.getBoundingClientRect().bottom + h;
    if (bottom > limit) break;
    spill.appendChild(next);
  }
}
routes.after_paper = () => { if (UI.paper) { setPageOrient(UI.paper.orientation); requestAnimationFrame(flowSample); } };
routes.after_key = () => { if (UI.paper) setPageOrient(UI.paper.orientation); };

routes.key = () => {
  const p = UI.paper;
  if (!p) return `<div class="empty">مفيش ورقة</div>`;
  return `
  <div class="page-head noprint">
    <div class="page-title">مفتاح الإجابة</div>
    <div class="page-sub">${esc(p.title)} · ${esc(GAR(p.grade))}</div>
  </div>
  <div class="rowbtns noprint" style="margin-bottom:10px">
    <button class="btn sm" data-act="printkey">طباعة / PDF</button>
    <button class="btn btn-ghost sm" data-act="wordkey">تنزيل Word</button>
    <button class="btn btn-ghost sm" data-act="goto" data-to="#paper">الورقة</button>
  </div>
  <div class="paperwrap">${paperHTML(p, 'key')}</div>`;
};

/* ---------- تنزيل ---------- */
function download(blob, name) {
  const a = document.createElement('a');
  const url = URL.createObjectURL(blob);
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 1500);
}
const safeName = s => String(s || 'exam').replace(/[\\/:*?"<>|]+/g, '-').slice(0, 60);

/* ============================================================
   5) المزيد: نسخة احتياطية + سجل + إحصاءات
   ============================================================ */
routes.booklet = () => {
  const B = UI.bk;
  const pool = DB.questions.filter(q => q.grade === B.grade);
  const units = [...new Set(pool.map(q => q.unit).filter(Boolean))].sort();
  const lessons = [...new Set(pool.map(q => q.lesson).filter(Boolean))].sort();
  [...B.units].forEach(u => { if (!units.includes(u)) B.units.delete(u); });
  [...B.lessons].forEach(l => { if (!lessons.includes(l)) B.lessons.delete(l); });
  const inScope = q => q.grade === B.grade
    && (!B.units.size || B.units.has(q.unit))
    && (!B.lessons.size || B.lessons.has(q.lesson));
  const scope = DB.questions.filter(inScope);
  const present = TYPES.filter(t => scope.some(q => q.type === t.id));
  const chosen = B.types.size ? present.filter(t => B.types.has(t.id)) : present;
  const count = scope.filter(q => chosen.some(t => t.id === q.type)).length;
  return `
  <div class="page-head">
    <div class="page-title">ملزمة من البنك</div>
    <div class="page-sub">اختار وحدة أو درس، واطلع كل أسئلته في ملف واحد</div>
  </div>
  <div class="fld" style="margin-bottom:10px"><label>الصف</label>
    <select id="b-grade">${GRADES.map(g => `<option value="${g.id}" ${B.grade === g.id ? 'selected' : ''}>${g.ar}</option>`).join('')}</select>
  </div>
  ${units.length ? `<div class="sechead"><h2>الوحدات</h2></div>
  <div class="filters">
    <button class="chip" data-act="bunit" data-u="" aria-pressed="${!B.units.size}">كل المنهج</button>
    ${units.map(u => `<button class="chip" data-act="bunit" data-u="${esc(u)}" aria-pressed="${B.units.has(u)}">${esc(u)}</button>`).join('')}
  </div>` : '<div class="noteline">مفيش أسئلة في الصف ده لسه.</div>'}
  ${lessons.length ? `<div class="sechead"><h2>الدروس</h2></div>
  <div class="filters">
    <button class="chip" data-act="blesson" data-u="" aria-pressed="${!B.lessons.size}">كل الدروس</button>
    ${lessons.map(u => `<button class="chip" data-act="blesson" data-u="${esc(u)}" aria-pressed="${B.lessons.has(u)}">${esc(u)}</button>`).join('')}
  </div>` : ''}
  ${present.length ? `<div class="sechead"><h2>أنواع الأسئلة</h2><span class="c">${B.types.size ? B.types.size + ' مختار' : 'الكل'}</span></div>
  <div class="filters">
    <button class="chip" data-act="btype" data-u="" aria-pressed="${!B.types.size}">كل الأنواع</button>
    ${present.map(t => `<button class="chip" data-act="btype" data-u="${t.id}" aria-pressed="${B.types.has(t.id)}">${t.ar}</button>`).join('')}
  </div>` : ''}
  <div class="fld" style="margin:12px 0"><label>عنوان الملزمة (اختياري)</label>
    <input id="b-title" value="${esc(B.title)}" placeholder="Questions Booklet — Unit 3">
  </div>
  <label class="switch" style="margin-bottom:12px"><input type="checkbox" id="b-key" ${B.withKey ? 'checked' : ''}> ضيف مفتاح الإجابة في آخر الملزمة</label>
  <div class="spectotal"><span>الملزمة</span><span>${count} سؤال</span></div>
  <button class="btn btn-block bigbtn" data-act="genbooklet" style="margin-top:10px">ولّد الملزمة</button>
  ${UI.booklet ? '<button class="btn btn-ghost btn-block" data-act="goto" data-to="#bookletpaper" style="margin-top:8px">افتح آخر ملزمة</button>' : ''}
  <div class="savenote">بتطلع بترتيب الورقة (نفس ترتيب أقسام الامتحان) وبهوية ليلة الامتحان</div>`;
};

routes.after_booklet = () => {
  const g = $('#b-grade'); if (g) g.addEventListener('change', () => { UI.bk.grade = g.value; UI.bk.units.clear(); UI.bk.lessons.clear(); UI.bk.types.clear(); route(); });
  const t = $('#b-title'); if (t) t.addEventListener('input', () => { UI.bk.title = t.value; });
  const k = $('#b-key'); if (k) k.addEventListener('change', () => { UI.bk.withKey = k.checked; });
};

function genBooklet() {
  const B = UI.bk;
  const inScope = q => q.grade === B.grade
    && (!B.units.size || B.units.has(q.unit))
    && (!B.lessons.size || B.lessons.has(q.lesson))
    && (!B.types.size || B.types.has(q.type));
  const list = DB.questions.filter(inScope);
  const sections = [];
  TYPES.forEach(t => {
    const items = list.filter(q => q.type === t.id)
      .sort((a, b) => String(a.unit || '').localeCompare(String(b.unit || '')) || String(a.lesson || '').localeCompare(String(b.lesson || '')));
    if (!items.length) return;
    sections.push({ type: t.id, marks: 1, items: items, qmarks: items.map(q => q.marks || 1) });
  });
  if (!sections.length) return null;
  const totalMarks = sections.reduce((a, s) => a + s.qmarks.reduce((x, y) => x + y, 0), 0);
  const scopeName = [...B.units, ...B.lessons].join(' · ') || 'كل المنهج';
  return {
    id: uid('b_'), grade: B.grade,
    title: B.title.trim() || ('Questions Booklet — ' + GAR(B.grade) + ' — ' + scopeName),
    date: todayISO(), sections, totalMarks,
    content: 'questions', orientation: 'portrait', booklet: true, withKey: B.withKey,
    saved: false, created: new Date().toISOString()
  };
}

routes.bookletpaper = () => {
  const b = UI.booklet;
  if (!b) return '<div class="empty">مفيش ملزمة — روح للمولّد</div>';
  return `
  <div class="page-head noprint"><div class="page-title">الملزمة</div>
    <div class="page-sub">${esc(b.title)} · ${b.sections.reduce((a, s) => a + s.items.length, 0)} سؤال</div></div>
  <div class="rowbtns noprint" style="margin-bottom:10px">
    <button class="btn sm" data-act="printbooklet">طباعة / PDF</button>
    <button class="btn btn-ghost sm" data-act="wordbooklet">تنزيل Word</button>
    <button class="btn btn-ghost sm" data-act="goto" data-to="#booklet">المولّد</button>
  </div>
  <div class="paperwrap">${paperHTML(b, 'paper')}${b.withKey ? `<div class="pagebreak"></div>${paperHTML(b, 'key')}` : ''}</div>
  ${b.withKey ? `<div class="noprint noteline" style="margin-top:8px">مفتاح الإجابة جاي في آخر نفس الملف بعد الأسئلة (صفحة لوحده).</div>` : ''}`;
};

routes.after_bookletpaper = () => { if (UI.booklet) setPageOrient('portrait'); };

routes.more = () => {
  const byGrade = GRADES.map(g => ({ g, n: DB.questions.filter(q => q.grade === g.id).length })).filter(x => x.n);
  const exams = DB.exams.slice().reverse();
  return `
  <div class="page-head">
    <div class="page-title">المزيد</div>
    <div class="page-sub">${DB.questions.length} سؤال · ${DB.exams.length} امتحان</div>
  </div>

  <div class="sechead"><h2>أدوات</h2></div>
  <div class="card tight">
    <div class="rowbtns">
      <button class="btn sm" data-act="goto" data-to="#booklet">ملزمة من البنك</button>
      <button class="btn btn-ghost sm" data-act="goto" data-to="#dupes">تنضيف المكرر</button>
      <button class="btn btn-ghost sm" data-act="goto" data-to="#coverage">مؤشر التغطية</button>
      <button class="btn btn-ghost sm" data-act="goto" data-to="#student">نسخة للطلاب</button>
    </div>
  </div>

  <div class="sechead"><h2>المزامنة بين الأجهزة</h2></div>
  <div class="card tight">
    <div class="rowbtns">
      <button class="btn sm" data-act="goto" data-to="#sync">إعداد المزامنة</button>
    </div>
    <div class="hint" style="margin-top:7px">${(DB.settings && DB.settings.lastSyncAt) ? 'آخر مزامنة: ' + esc(fmtDate(new Date(DB.settings.lastSyncAt))) : 'مش مفعّلة — فعّلها عشان شغلك يبقى على الموبايل واللابتوب.'}</div>
  </div>

  <div class="sechead"><h2>ملزمة من البنك</h2></div>
  <div class="card tight">
    <div class="rowbtns">
      <button class="btn sm" data-act="goto" data-to="#booklet">ولّد ملزمة (وحدة/درس)</button>
    </div>
  </div>

  <div class="sechead"><h2>تسميع الكلمات</h2></div>
  <div class="card tight">
    <div class="rowbtns">
      <button class="btn sm" data-act="goto" data-to="#words">قايمة الكلمات (${(DB.words || []).length})</button>
      <button class="btn btn-ghost sm" data-act="goto" data-to="#dict">ورقة تسميع</button>
    </div>
  </div>

  <div class="sechead"><h2>نسخة احتياطية</h2></div>
  <div class="card tight">
    <div class="rowbtns">
      <button class="btn sm" data-act="exportjson">نزّل نسخة JSON</button>
      <button class="btn btn-ghost sm" data-act="importjson">استورد نسخة</button>
    </div>
    <div class="hint" style="margin-top:8px">النسخة فيها كل الأسئلة والمواصفات وسجل الامتحانات. البيانات على الجهاز ده بس — اعمل نسخة لو هتغيّر الموبايل أو تمسح المتصفح.</div>
    <input type="file" id="impfile" accept=".json,application/json" hidden>
  </div>

  <div class="sechead"><h2>الأسئلة لكل صف</h2></div>
  <div class="card tight">
    ${byGrade.length ? byGrade.map(x => `<div class="kv"><span class="lbl">${x.g.ar}</span><b>${x.n}</b></div>`).join('') : '<div class="empty">لسه مفيش أسئلة</div>'}
  </div>

  <div class="sechead"><h2>سجل الامتحانات</h2><span class="c">${exams.length}</span></div>
  ${exams.length ? exams.slice(0, 30).map(e => `
    <div class="card tight">
      <div class="kv"><b>${esc(e.title)}</b><span class="lbl">${esc(GAR(e.grade))}</span></div>
      <div class="kv"><span class="lbl">${esc(fmtDate(e.date))}</span><span class="lbl">${e.count} سؤال · ${e.totalMarks} درجة</span></div>
    </div>`).join('') : '<div class="card tight"><div class="empty">لسه مفيش امتحانات محفوظة</div></div>'}

  <div class="hr"></div>
  <div class="rowbtns">
    <button class="btn btn-ghost sm" data-act="clearall">مسح كل البيانات</button>
  </div>
  <div class="savenote">Question Bank · The Infinity Series — نسخة 1</div>`;
};

routes.after_more = () => {
  const f = $('#impfile');
  if (f) f.addEventListener('change', () => {
    const file = f.files[0]; if (!file) return;
    const r = new FileReader();
    r.onload = () => {
      try {
        const d = JSON.parse(r.result);
        if (!d || !Array.isArray(d.questions)) throw new Error('bad');
        if (!confirm('استيراد ' + d.questions.length + ' سؤال؟ ده هيضيفهم على اللي موجود.')) return;
        const ids = new Set(DB.questions.map(q => q.id));
        d.questions.forEach(q => { if (!ids.has(q.id)) DB.questions.push(q); });
        if (d.specs) Object.keys(d.specs).forEach(k => { if (!DB.specs[k]) DB.specs[k] = d.specs[k]; });
        if (Array.isArray(d.words)) { DB.words = (DB.words || []).concat(d.words); }
        if (Array.isArray(d.exams)) DB.exams = DB.exams.concat(d.exams);
        saveDB(true); toast('اتستورد ' + d.questions.length + ' سؤال'); route();
      } catch (e) { toast('الملف مش نسخة صحيحة'); }
    };
    r.readAsText(file);
  });
};

/* ---------- أفعال إضافية ---------- */
const ACT3 = {
  bunit(d) { const u = d.u || ''; if (!u) UI.bk.units.clear(); else if (UI.bk.units.has(u)) UI.bk.units.delete(u); else UI.bk.units.add(u); route(); },
  blesson(d) { const u = d.u || ''; if (!u) UI.bk.lessons.clear(); else if (UI.bk.lessons.has(u)) UI.bk.lessons.delete(u); else UI.bk.lessons.add(u); route(); },
  btype(d) { const u = d.u || ''; if (!u) UI.bk.types.clear(); else if (UI.bk.types.has(u)) UI.bk.types.delete(u); else UI.bk.types.add(u); route(); },
  genbooklet() {
    const b = genBooklet();
    if (!b) { toast('مفيش أسئلة في النطاق ده'); return; }
    UI.booklet = b; go('#bookletpaper');
  },
  printbooklet() { window.print(); },
  wordbooklet() {
    const b = UI.booklet; if (!b) return;
    download(buildExamDocx(b, 'paper'), safeName('booklet-' + b.grade + '-' + b.date) + '.docx');
    toast('اتنزلت الملزمة Word');
  },
  setschool(d) { UI.school = d.u; if (typeof WUI !== 'undefined') WUI.school = d.u; UI.selUnits.clear(); UI.selLessons.clear(); route(); },
  porient(d) { UI.paperOpts.orientation = d.u; route(); },
  pcontent(d) { UI.paperOpts.content = d.u; route(); },
  gunit(d) {
    const u = d.u || '';
    if (!u) UI.selUnits.clear();
    else if (UI.selUnits.has(u)) UI.selUnits.delete(u); else UI.selUnits.add(u);
    route();
  },
  glesson(d) {
    const u = d.u || '';
    if (!u) UI.selLessons.clear();
    else if (UI.selLessons.has(u)) UI.selLessons.delete(u); else UI.selLessons.add(u);
    route();
  },
  genpaper() {
    const title = ($('#g-title') && $('#g-title').value.trim()) || '';
    const p = genPaper(UI.specGrade, title);
    if (!p.sections.length) { toast('مفيش أسئلة كفاية في الصف ده'); return; }
    UI.paper = p;
    go('#paper');
  },
  printpaper() { window.print(); },
  printkey() { window.print(); },
  wordpaper() {
    const p = UI.paper; if (!p) return;
    download(buildExamDocx(p, 'paper'), safeName('exam-' + p.grade + '-' + p.date) + '.docx');
    toast('اتنزّل ملف Word');
  },
  wordkey() {
    const p = UI.paper; if (!p) return;
    download(buildExamDocx(p, 'key'), safeName('key-' + p.grade + '-' + p.date) + '.docx');
    toast('اتنزل مفتاح الإجابة Word');
  },
  savepaper() {
    const p = UI.paper; if (!p) return;
    const now = new Date().toISOString();
    DB.exams.push({
      id: p.id, title: p.title, grade: p.grade, date: p.date, created: p.created,
      totalMarks: p.totalMarks, count: p.sections.reduce((a, s) => a + s.items.length, 0),
      items: p.sections.map(s => ({ type: s.type, marks: s.marks, ids: s.items.map(q => q.id) }))
    });
    p.sections.forEach(s => s.items.forEach(q => {
      const real = DB.questions.find(x => x.id === q.id);
      if (real) { real.uses = real.uses || []; real.uses.push({ examId: p.id, date: now, title: p.title }); }
    }));
    p.saved = true;
    saveDB(true); toast('اتحفظ في السجل'); route();
  },
  exportjson() {
    const data = JSON.stringify(DB, null, 1);
    download(new Blob([data], { type: 'application/json' }), 'question-bank-backup-' + todayISO() + '.json');
    toast('اتنزلت النسخة');
  },
  importjson() { $('#impfile').click(); }
};

const _ACT_prev = ACT;
ACT = function (act, d, el) {
  if (ACT3[act]) return ACT3[act](d, el);
  return _ACT_prev(act, d, el);
};

/* ============================================================
   boot
   ============================================================ */
document.addEventListener('DOMContentLoaded', () => {
  $('#btn-quick').addEventListener('click', () => go('#add'));
  route();
  try { if (typeof autoSyncOnBoot === 'function') autoSyncOnBoot(); } catch (e) {}
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
});

/* build 20261231-1047 */


/* ============================================================
   استيراد من ملف Word (.docx) أو PDF — كله على الجهاز
   ============================================================ */

/* ---------- فك ضغط ZIP (docx) ---------- */
function unzipEntries(u8) {
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  let eocd = -1;
  for (let i = u8.length - 22; i >= Math.max(0, u8.length - 66000); i--) {
    if (u8[i] === 0x50 && u8[i + 1] === 0x4b && u8[i + 2] === 0x05 && u8[i + 3] === 0x06) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('الملف مش ZIP صالح');
  const count = dv.getUint16(eocd + 10, true);
  const cdOff = dv.getUint32(eocd + 16, true);
  let p = cdOff;
  const out = {};
  for (let i = 0; i < count; i++) {
    if (dv.getUint32(p, true) !== 0x02014b50) break;
    const method = dv.getUint16(p + 10, true);
    const csize = dv.getUint32(p + 20, true);
    const nlen = dv.getUint16(p + 28, true);
    const elen = dv.getUint16(p + 30, true);
    const clen = dv.getUint16(p + 32, true);
    const lho = dv.getUint32(p + 42, true);
    const name = new TextDecoder().decode(u8.subarray(p + 46, p + 46 + nlen));
    const lnlen = dv.getUint16(lho + 26, true);
    const lelen = dv.getUint16(lho + 28, true);
    const start = lho + 30 + lnlen + lelen;
    out[name] = { method: method, data: u8.subarray(start, start + csize) };
    p += 46 + nlen + elen + clen;
  }
  return out;
}

async function entryText(entry) {
  if (!entry) return '';
  if (entry.method === 0) return new TextDecoder('utf-8').decode(entry.data);
  if (typeof DecompressionStream === 'undefined') throw new Error('متصفحك قديم — حدّث Chrome');
  const stream = new Blob([entry.data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return await new Response(stream).text();
}

/* ---------- docx → نص ---------- */
function docxXmlToText(xml) {
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  let out = '';
  const walk = node => {
    const kids = node.childNodes;
    for (let i = 0; i < kids.length; i++) {
      const n = kids[i];
      if (n.nodeType !== 1) continue;
      const tag = n.nodeName.replace(/^.*:/, '');
      if (tag === 't') { out += n.textContent; continue; }
      if (tag === 'tab') { out += '\t'; continue; }
      if (tag === 'br' || tag === 'cr') { out += '\n'; continue; }
      walk(n);
      if (tag === 'p') out += '\n';
      else if (tag === 'tc') out += '\t';
      else if (tag === 'tr') out += '\n';
    }
  };
  walk(doc.documentElement);
  return out.replace(/\u00A0/g, ' ').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}

async function extractDocx(file) {
  const buf = new Uint8Array(await file.arrayBuffer());
  const entries = unzipEntries(buf);
  const main = entries['word/document.xml'];
  if (!main) throw new Error('الملف مش Word (.docx)');
  return docxXmlToText(await entryText(main));
}

/* ---------- PDF → نص ---------- */
const PDF_WORKER_CDN = 'https://unpkg.com/pdfjs-dist@3.11.174/legacy/build/pdf.worker.min.js';
async function pdfWorkerSrc() {
  if (window.__pdfWorkerUrl) return window.__pdfWorkerUrl;
  try {
    const r = await fetch(PDF_WORKER_CDN, { cache: 'force-cache' });
    if (!r.ok) throw new Error('fetch failed');
    const code = await r.text();
    window.__pdfWorkerUrl = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }));
  } catch (e) {
    window.__pdfWorkerUrl = PDF_WORKER_CDN;
  }
  return window.__pdfWorkerUrl;
}

async function extractPdf(file) {
  if (typeof pdfjsLib === 'undefined') throw new Error('قارئ PDF مش محمّل — اتأكد من النت');
  pdfjsLib.GlobalWorkerOptions.workerSrc = await pdfWorkerSrc();
  const data = new Uint8Array(await file.arrayBuffer());
  const doc = await pdfjsLib.getDocument({ data: data, isEvalSupported: false, useSystemFonts: true }).promise;
  const pages = [];
  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p);
    const tc = await page.getTextContent();
    const items = tc.items
      .filter(i => typeof i.str === 'string' && i.str.length)
      .map(i => ({ s: i.str, x: i.transform[4], y: i.transform[5], w: i.width || 0 }));
    if (!items.length) continue;
    items.sort((a, b) => (Math.abs(b.y - a.y) > 3 ? b.y - a.y : a.x - b.x));
    let line = '', lastY = null, lastX = null, lastW = 0, text = '';
    items.forEach(it => {
      if (lastY === null) { line = it.s; }
      else if (Math.abs(it.y - lastY) > 3) { text += line.trim() + '\n'; line = it.s; }
      else {
        const gap = it.x - (lastX + lastW);
        line += (gap > 12 ? '   ' : (line.endsWith(' ') || it.s.startsWith(' ') ? '' : ' ')) + it.s;
      }
      lastY = it.y; lastX = it.x; lastW = it.w;
    });
    text += line.trim();
    pages.push(text.replace(/[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n'));
  }
  return pages.join('\n\n').trim();
}

/* ---------- الواجهة ---------- */
async function importFile(file) {
  const name = (file.name || '').toLowerCase();
  const box = $('#p-text');
  const status = $('#p-file-status');
  const setStatus = (t, bad) => { if (status) { status.textContent = t; status.style.color = bad ? '#8a3a32' : '#1e4d42'; } };
  try {
    setStatus('بيستخرج النص…');
    let text = '';
    if (name.endsWith('.docx')) text = await extractDocx(file);
    else if (name.endsWith('.pdf')) text = await extractPdf(file);
    else if (name.endsWith('.txt')) text = await file.text();
    else throw new Error('امتداد مش مدعوم — .docx أو .pdf أو .txt');
    if (!text || text.replace(/\s/g, '').length < 20) {
      setStatus('مفيش نص في الملف — لو PDF صور، استخدم لصق النص', true);
      return;
    }
    box.value = text;
    box.dispatchEvent(new Event('input', { bubbles: true }));
    setStatus('اتقرأ ' + text.split('\n').length + ' سطر — راجعه وادوس فصل الأسئلة');
    toast('اتقرأ الملف — دوس فصل الأسئلة');
  } catch (e) {
    setStatus('مش قادر أقرا الملف: ' + (e && e.message ? e.message : 'خطأ'), true);
  }
}

function wireImport() {
  const inp = $('#p-file');
  if (!inp) return;
  inp.addEventListener('change', () => {
    const f = inp.files && inp.files[0];
    if (f) importFile(f);
    inp.value = '';
  });
  const btn = $('#p-file-btn');
  if (btn) btn.addEventListener('click', () => inp.click());
}


/* ============================================================
   مولّد Word (.docx) من غير أي مكتبة خارجية
   ZIP (store) + WordprocessingML — الملف بيفتح في Word نضيف
   ============================================================ */

/* ---------- CRC32 ---------- */
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(u8) {
  let c = 0xFFFFFFFF;
  for (let i = 0; i < u8.length; i++) c = CRC_TABLE[(c ^ u8[i]) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}
const enc = s => new TextEncoder().encode(s);

/* ---------- ZIP (store, no compression) ---------- */
function zipStore(files) {
  const chunks = [];
  const central = [];
  let offset = 0;
  const now = new Date();
  const dosTime = ((now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() / 2)) & 0xFFFF;
  const dosDate = (((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate()) & 0xFFFF;

  files.forEach(f => {
    const nameBytes = enc(f.name);
    const data = f.data instanceof Uint8Array ? f.data : enc(String(f.data));
    const crc = crc32(data);

    const lh = new Uint8Array(30 + nameBytes.length);
    const dv = new DataView(lh.buffer);
    dv.setUint32(0, 0x04034b50, true);
    dv.setUint16(4, 20, true);
    dv.setUint16(6, 0x0800, true);   // UTF-8 names
    dv.setUint16(8, 0, true);        // stored
    dv.setUint16(10, dosTime, true);
    dv.setUint16(12, dosDate, true);
    dv.setUint32(14, crc, true);
    dv.setUint32(18, data.length, true);
    dv.setUint32(22, data.length, true);
    dv.setUint16(26, nameBytes.length, true);
    dv.setUint16(28, 0, true);
    lh.set(nameBytes, 30);

    chunks.push(lh, data);

    const cd = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(cd.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, dosTime, true);
    cv.setUint16(14, dosDate, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, data.length, true);
    cv.setUint32(24, data.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint32(42, offset, true);
    cd.set(nameBytes, 46);
    central.push(cd);

    offset += lh.length + data.length;
  });

  const cdSize = central.reduce((a, b) => a + b.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, cdSize, true);
  ev.setUint32(16, offset, true);

  const all = chunks.concat(central, [eocd]);
  const total = all.reduce((a, b) => a + b.length, 0);
  const out = new Uint8Array(total);
  let p = 0;
  all.forEach(a => { out.set(a, p); p += a.length; });
  return out;
}

/* ---------- WordML helpers ---------- */
const X = s => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&apos;')
  .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '');

const FONT = 'Arial';

function rpr(o) {
  o = o || {};
  let s = '<w:rPr>';
  s += `<w:rFonts w:ascii="${FONT}" w:hAnsi="${FONT}" w:cs="${FONT}"/>`;
  if (o.bold) s += '<w:b/><w:bCs/>';
  if (o.italic) s += '<w:i/>';
  if (o.size) s += `<w:sz w:val="${o.size}"/><w:szCs w:val="${o.size}"/>`;
  if (o.color) s += `<w:color w:val="${o.color}"/>`;
  if (o.rtl) s += '<w:rtl/>';
  s += '</w:rPr>';
  return s;
}
function run(text, o) {
  o = o || {};
  const parts = String(text).split('\n');
  return parts.map((p, i) =>
    `<w:r>${rpr(o)}${i ? '<w:br/>' : ''}<w:t xml:space="preserve">${X(p)}</w:t></w:r>`
  ).join('');
}
function para(text, o) {
  o = o || {};
  let pPr = '<w:pPr>';
  if (o.rtl) pPr += '<w:bidi/>';
  if (o.align) pPr += `<w:jc w:val="${o.align}"/>`;
  if (o.before != null || o.after != null) pPr += `<w:spacing w:before="${o.before || 0}" w:after="${o.after || 0}" w:line="${o.line || 276}" w:lineRule="auto"/>`;
  if (o.shade) pPr += `<w:shd w:val="clear" w:color="auto" w:fill="${o.shade}"/>`;
  if (o.border) pPr += '<w:pBdr><w:bottom w:val="single" w:sz="6" w:space="1" w:color="1E4D42"/></w:pBdr>';
  if (o.indent) pPr += `<w:ind w:right="${o.indent}"/>`;
  if (o.tabs) pPr += o.tabs;
  pPr += '</w:pPr>';
  const runs = Array.isArray(text) ? text.map(r => run(r.t, r)).join('') : run(text, o);
  return `<w:p>${pPr}${runs}</w:p>`;
}
function table(rows, widths, o) {
  o = o || {};
  const grid = widths.map(w => `<w:gridCol w:w="${w}"/>`).join('');
  const body = rows.map(r => `<w:tr>${r.map((c, i) => `<w:tc><w:tcPr><w:tcW w:w="${widths[i]}" w:type="dxa"/>
    ${o.borders === false ? '<w:tcBorders><w:top w:val="nil"/><w:bottom w:val="nil"/><w:left w:val="nil"/><w:right w:val="nil"/></w:tcBorders>' : ''}
    </w:tcPr>${para(c, { size: o.size || 21, rtl: isArabic(c) })}</w:tc>`).join('')}</w:tr>`).join('');
  return `<w:tbl><w:tblPr><w:tblW w:w="0" w:type="auto"/>
    ${o.borders === false ? '<w:tblBorders><w:top w:val="nil"/><w:left w:val="nil"/><w:bottom w:val="nil"/><w:right w:val="nil"/><w:insideH w:val="nil"/><w:insideV w:val="nil"/></w:tblBorders>' : '<w:tblBorders><w:top w:val="single" w:sz="4" w:color="B9C8BF"/><w:left w:val="single" w:sz="4" w:color="B9C8BF"/><w:bottom w:val="single" w:sz="4" w:color="B9C8BF"/><w:right w:val="single" w:sz="4" w:color="B9C8BF"/><w:insideH w:val="single" w:sz="4" w:color="D6E2DB"/><w:insideV w:val="single" w:sz="4" w:color="D6E2DB"/></w:tblBorders>'}
    </w:tblPr><w:tblGrid>${grid}</w:tblGrid>${body}</w:tbl>`;
}
function pageBreak() { return '<w:p><w:r><w:br w:type="page"/></w:r></w:p>'; }

/* ---------- الملف نفسه ---------- */
const CONTENT_TYPES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
<Default Extension="xml" ContentType="application/xml"/>
<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
<Override PartName="/word/header1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/>
<Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/>
<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>
<Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>
</Types>`;

const RELS = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>
<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/>
</Relationships>`;

const DOC_RELS = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="header1.xml"/>
<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/>
</Relationships>`;

const STYLES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
<w:docDefaults><w:rPrDefault><w:rPr>
<w:rFonts w:ascii="${FONT}" w:hAnsi="${FONT}" w:cs="${FONT}"/>
<w:sz w:val="22"/><w:szCs w:val="22"/>
</w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="40" w:line="264" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>
<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>
</w:styles>`;

function headerXml(paper) {
  const t = paper.title || ('English Exam — ' + GAR(paper.grade));
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:hdr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
${para([{ t: 'The Infinity Series  ·  MA  ·  Mr. Mohamed Abdulhady', bold: true, size: 18, color: '1E4D42' }], { align: 'center', after: 0 })}
${para([{ t: t, size: 17, color: '5C6157' }], { align: 'center', after: 0, border: true })}
</w:hdr>`;
}
function footerXml(paper) {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:ftr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<w:p><w:pPr><w:jc w:val="center"/></w:pPr>
<w:r><w:rPr><w:rFonts w:ascii="${FONT}" w:hAnsi="${FONT}" w:cs="${FONT}"/><w:sz w:val="16"/><w:color w:val="5C6157"/></w:rPr><w:t xml:space="preserve">The Infinity Series — page </w:t></w:r>
<w:fldSimple w:instr=" PAGE "><w:r><w:rPr><w:rFonts w:ascii="${FONT}" w:hAnsi="${FONT}"/><w:sz w:val="16"/></w:rPr><w:t>1</w:t></w:r></w:fldSimple>
</w:p></w:ftr>`;
}

function coreXml(paper) {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
<dc:title>${X(paper.title || '')}</dc:title><dc:creator>Mr. Mohamed Abdulhady</dc:creator>
<cp:lastModifiedBy>Mr. Mohamed Abdulhady</cp:lastModifiedBy>
<dcterms:created xsi:type="dcterms:W3CDTF">${new Date().toISOString()}</dcterms:created>
</w:cp:coreProperties>`.replace('</w:cp:coreProperties>', '</cp:coreProperties>');
}
const APP_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>Infinity Question Bank</Application></Properties>`;

/* المحتوى: ورقة الامتحان أو مفتاح الإجابة */
function twoCol(left, right) {
  const w = 5300;
  const cell = c => `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/><w:tcMar><w:right w:w="220" w:type="dxa"/><w:left w:w="220" w:type="dxa"/></w:tcMar></w:tcPr>${c || para('')}</w:tc>`;
  return `<w:tbl><w:tblPr><w:tblW w:w="0" w:type="auto"/><w:tblLayout w:type="fixed"/>
    <w:tblBorders><w:top w:val="nil"/><w:left w:val="nil"/><w:bottom w:val="nil"/><w:right w:val="nil"/><w:insideH w:val="nil"/><w:insideV w:val="single" w:sz="4" w:color="CFDCD4"/></w:tblBorders>
    </w:tblPr><w:tblGrid><w:gridCol w:w="${w}"/><w:gridCol w:w="${w}"/></w:tblGrid>
    <w:tr>${cell(left)}${cell(right)}</w:tr></w:tbl>`;
}

function bodyXml(paper, mode) {
  const out = [];
  const dout = [];
  const isKey = mode === 'key';
  out.push(para([{ t: (paper.title || 'English Exam'), bold: true, size: 30, color: '16382F' }], { align: 'center', after: 40, rtl: false }));
  out.push(para([{ t: GAR(paper.grade) + '  ·  ' + (paper.date || todayISO()) + '  ·  ' + (isKey ? 'Answer Key' : 'Total: ' + paper.totalMarks + ' marks'), size: 18, color: '5C6157' }], { align: 'center', after: 120, rtl: true }));

  if (!isKey && !paper.booklet) {
    out.push(table([['Name: …………………………………', 'Class: ………………', 'Mark: ………… / ' + paper.totalMarks]], [4200, 2600, 2200], { size: 19 }));
    out.push(para('', { after: 40 }));
  }

  let n = 0;
  paperBlocks(paper).forEach(b => {
    out.push(para([{ t: (b.en || '') + '   (' + b.marks + ' marks)', bold: true, size: 24, color: '16382F' }],
      { shade: 'EEF3EF', after: 60, before: 140 }));
    b.items.forEach((it, idx) => {
      const q = it.q;
      it._i = idx;
      n++;
      if (isKey) {
        out.push(para([{ t: n + '. ', bold: true, size: 21 }, { t: String(q.answer || '—'), size: 21 }],
          { rtl: isArabic(q.answer), after: 40 }));
      } else {
        out.push(para([{ t: n + '. ', bold: true, size: 21, color: '8A3A32' }, { t: (q.text || '').replace(/\n+/g, '  '), size: 21 }],
          { rtl: isArabic(q.text), after: 40 }));
        if (q.choices && q.choices.length) {
          const cells = [];
          for (let i = 0; i < q.choices.length; i += 2) {
            const row = [];
            for (let k = i; k < i + 2; k++) row.push(k < q.choices.length ? ('abcd'[k] + ') ' + q.choices[k]) : '');
            cells.push(row);
          }
          out.push(table(cells, [4600, 4600], { borders: false, size: 20 }));
        } else if (LINES_TYPES.includes(it.type)) {
          const lines = Math.max(1, Math.min(4, Math.round(it.qmarks ? (it.qmarks[it._i] || 1) : it.marks)));
          for (let i = 0; i < lines; i++) out.push(para('……………………………………………………………………………………………………………', { size: 20, color: '9AA093', after: 60 }));
        }
        out.push(para('', { after: 20 }));
      }
    });
  });

  // مفتاح الإجابة في آخر الملزمة
  if (paper.withKey && !isKey) {
    out.push(pageBreak());
    out.push(para([{ t: 'Answer Key', bold: true, size: 30, color: '16382F' }], { align: 'center', after: 80 }));
    let kn = 0;
    paperBlocks(paper).forEach(b => {
      const t = T(b.sections[0].type);
      out.push(para([{ t: (b.en || t.ar), bold: true, size: 22, color: '16382F' }], { shade: 'EEF3EF', after: 50, before: 110 }));
      b.items.forEach(it => {
        kn++;
        out.push(para([{ t: kn + '. ', bold: true, size: 20 }, { t: String(it.q.answer || '—'), size: 20 }], { rtl: isArabic(it.q.answer), after: 40 }));
      });
    });
  }

  // بلوك التسميع
  if (paper.dict) {
    const dparts = [['ar2en', 'Write the English word', 'ar'], ['en2ar', 'Write the Arabic meaning', 'en']];
    let dn = 0;
    dparts.forEach(([k, title, label]) => {
      const arr = (paper.dict.parts || {})[k] || [];
      if (!arr.length) return;
      dout.push(para([{ t: title + '   (' + arr.length + ' words)', bold: true, size: 22, color: '16382F' }],
        { shade: 'EEF3EF', after: 50, before: 110 }));
      arr.forEach(w => {
        dn++;
        const prompt = label === 'ar' ? w.ar : w.en;
        const ans = isKey ? (label === 'ar' ? w.en : w.ar) : '…………………………………………………………';
        dout.push(para([{ t: dn + '. ', bold: true, size: 20, color: '8A3A32' }, { t: prompt + '   ' , size: 20, rtl: label === 'ar' }, { t: '  ' + ans, size: 20 }], { rtl: label === 'ar', after: 60 }));
      });
    });
  }
  const land = paper.orientation === 'landscape';
  const body = paper.content === 'both'
    ? twoCol(out.join(''), dout.join(''))
    : (paper.content === 'dict' ? dout.join('') : out.join('') + dout.join(''));
  const sect = `<w:sectPr><w:headerReference w:type="default" r:id="rId2"/><w:footerReference w:type="default" r:id="rId3"/>
    <w:pgSz w:w="${land ? 16838 : 11906}" w:h="${land ? 11906 : 16838}"${land ? ' w:orient="landscape"' : ''}/><w:pgMar w:top="850" w:right="800" w:bottom="850" w:left="800" w:header="450" w:footer="400" w:gutter="0"/></w:sectPr>`;
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<w:body>${body}${sect}</w:body></w:document>`;
}

function buildExamDocx(paper, mode) {
  const files = [
    { name: '[Content_Types].xml', data: CONTENT_TYPES },
    { name: '_rels/.rels', data: RELS },
    { name: 'word/document.xml', data: bodyXml(paper, mode) },
    { name: 'word/styles.xml', data: STYLES },
    { name: 'word/header1.xml', data: headerXml(paper) },
    { name: 'word/footer1.xml', data: footerXml(paper) },
    { name: 'word/_rels/document.xml.rels', data: DOC_RELS },
    { name: 'docProps/core.xml', data: coreXml(paper) },
    { name: 'docProps/app.xml', data: APP_XML }
  ];
  const zip = zipStore(files);
  return new Blob([zip], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
}


/* ============================================================
   تسميع الكلمات — جدول كلمات منفصل + مولّد ورقة تسميع
   ============================================================ */
const WLS = 'qbank.v1';   // نفس قاعدة البيانات (DB.words)

if (!DB.words) { DB.words = []; }
const WUI = { grade: 'm1', school: 'gov', dir: 'ar2en', count: 10, q: '', selUnits: new Set(), selLessons: new Set(), paper: null };

/* ---------- شاشة الكلمات ---------- */
routes.words = () => {
  const words = DB.words.slice().reverse().filter(w => {
    if (WUI.grade && w.grade !== WUI.grade) return false;
    if (WUI.q) {
      const s = (w.en + ' ' + w.ar + ' ' + (w.unit || '') + ' ' + (w.lesson || '')).toLowerCase();
      if (!s.includes(WUI.q.toLowerCase())) return false;
    }
    return true;
  });
  const all = DB.words.filter(w => w.grade === WUI.grade).length;
  return `
  <div class="page-head">
    <div class="page-title">تسميع الكلمات</div>
    <div class="page-sub">${all} كلمة في ${esc(GAR(WUI.grade))} · ${DB.words.length} في كل الصفوف</div>
  </div>
  <div class="frow" style="margin-bottom:9px">
    <div class="fld"><label>الصف</label>
      <select id="w-grade">${GRADES.map(g => `<option value="${g.id}" ${WUI.grade === g.id ? 'selected' : ''}>${g.ar}</option>`).join('')}</select>
    </div>
    <div class="fld"><label>بحث</label><input id="w-q" value="${esc(WUI.q)}" placeholder="كلمة…"></div>
  </div>
  <div class="card tight" style="margin-bottom:10px">
    <div class="rowbtns">
      <button class="btn sm" data-act="wadd">ضيف كلمة</button>
      <button class="btn btn-ghost sm" data-act="wpaste">لصق قايمة كلمات</button>
      <button class="btn btn-ghost sm" data-act="goto" data-to="#dict">ولّد ورقة تسميع</button>
    </div>
  </div>
  ${words.length ? `<div class="spec" style="display:block">
    <div class="sh" style="grid-template-columns:1fr 1fr 70px"><div>English</div><div>العربي</div><div>الدرس</div></div>
    ${words.slice(0, 200).map(w => `<div class="sr" style="grid-template-columns:1fr 1fr 70px">
      <div class="nm" style="direction:ltr">${esc(w.en)}</div>
      <div class="nm" style="direction:rtl">${esc(w.ar)}</div>
      <div class="av" style="text-align:center">${esc(w.lesson || w.unit || '—')}</div>
    </div>`).join('')}
  </div>` : '<div class="card tight"><div class="empty">مفيش كلمات في الصف ده</div></div>'}
  <div class="savenote">الكلمات متخزنة على الجهاز مع باقي البنك، وليها نفس التصنيف (صف/وحدة/درس)</div>`;
};

routes.after_words = () => {
  const g = $('#w-grade'); if (g) g.addEventListener('change', () => { WUI.grade = g.value; route(); });
  const q = $('#w-q'); if (q) q.addEventListener('input', () => { WUI.q = q.value; route(); const n = $('#w-q'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } });
};

/* ---------- مولّد التسميع ---------- */
function dictPool() {
  return DB.words.filter(w => w.grade === WUI.grade
    && (!WUI.selUnits.size || WUI.selUnits.has(w.unit))
    && (!WUI.selLessons.size || WUI.selLessons.has(w.lesson)));
}

routes.dict = () => {
  const pool = dictPool();
  const units = [...new Set(DB.words.filter(w => w.grade === WUI.grade).map(w => w.unit).filter(Boolean))].sort();
  const lessons = [...new Set(DB.words.filter(w => w.grade === WUI.grade).map(w => w.lesson).filter(Boolean))].sort();
  [...WUI.selUnits].forEach(u => { if (!units.includes(u)) WUI.selUnits.delete(u); });
  [...WUI.selLessons].forEach(l => { if (!lessons.includes(l)) WUI.selLessons.delete(l); });
  const dirs = [['ar2en', 'عربي → إنجليزي'], ['en2ar', 'إنجليزي → عربي'], ['mix', 'مختلط']];
  return `
  <div class="page-head">
    <div class="page-title">ورقة تسميع</div>
    <div class="page-sub">${pool.length} كلمة في النطاق المختار</div>
  </div>
  <div class="fld" style="margin-bottom:10px"><label>الصف</label>
    <select id="d-grade">${GRADES.map(g => `<option value="${g.id}" ${WUI.grade === g.id ? 'selected' : ''}>${g.ar}</option>`).join('')}</select>
  </div>
  ${units.length ? `<div class="sechead"><h2>الوحدات</h2></div>
  <div class="filters">
    <button class="chip" data-act="wunit" data-u="" aria-pressed="${!WUI.selUnits.size}">كل المنهج</button>
    ${units.map(u => `<button class="chip" data-act="wunit" data-u="${esc(u)}" aria-pressed="${WUI.selUnits.has(u)}">${esc(u)}</button>`).join('')}
  </div>` : ''}
  ${lessons.length ? `<div class="sechead"><h2>الدروس</h2></div>
  <div class="filters">
    <button class="chip" data-act="wlesson" data-u="" aria-pressed="${!WUI.selLessons.size}">كل الدروس</button>
    ${lessons.map(u => `<button class="chip" data-act="wlesson" data-u="${esc(u)}" aria-pressed="${WUI.selLessons.has(u)}">${esc(u)}</button>`).join('')}
  </div>` : ''}
  <div class="sechead"><h2>الاتجاه</h2></div>
  <div class="filters">
    ${dirs.map(d => `<button class="chip" data-act="wdir" data-u="${d[0]}" aria-pressed="${WUI.dir === d[0]}">${d[1]}</button>`).join('')}
  </div>
  <div class="fld" style="margin:12px 0"><label>عدد الكلمات</label>
    <input id="d-count" type="number" min="1" max="60" value="${WUI.count}">
  </div>
  <button class="btn btn-block bigbtn" data-act="gdict">ولّد ورقة التسميع</button>
  ${pool.length < WUI.count ? `<div class="warnline">عندك ${pool.length} كلمة بس في النطاق ده — الورقة هتطلع بالمتاح.</div>` : ''}
  <div class="savenote">الورقة بتطلع بعمودين: الكلمة والفراغ، ومعاها ورقة إجابات</div>`;
};

routes.after_dict = () => {
  const g = $('#d-grade'); if (g) g.addEventListener('change', () => { WUI.grade = g.value; WUI.selUnits.clear(); WUI.selLessons.clear(); route(); });
  const c = $('#d-count'); if (c) c.addEventListener('input', () => { WUI.count = clampInt(c.value, 1, 60); });
};

function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[a[i], a[j]] = [a[j], a[i]]; } return a; }

function genDict() {
  const pool = dictPool().slice();
  if (!pool.length) return null;
  shuffle(pool);
  const n = Math.min(WUI.count, pool.length);
  let picked = pool.slice(0, n);
  // توازن على الدروس لو «كل المنهج»
  const parts = { en2ar: [], ar2en: [] };
  picked.forEach((w, i) => {
    let d = WUI.dir;
    if (d === 'mix') d = i % 2 ? 'en2ar' : 'ar2en';
    parts[d].push(w);
  });
  return {
    id: uid('d_'), grade: WUI.grade, date: todayISO(),
    dir: WUI.dir, parts: parts, total: picked.length,
    title: 'Vocabulary Dictation'
  };
}

function dictPaperHTML(p, mode) {
  const isKey = mode === 'key';
  const rows = [];
  let n = 0;
  const part = (arr, title, promptLabel) => {
    if (!arr.length) return '';
    const body = arr.map(w => {
      n++;
      const prompt = promptLabel === 'ar' ? w.ar : w.en;
      const pc = promptLabel === 'ar' ? 'ar' : 'en';
      const ac = promptLabel === 'ar' ? 'en' : 'ar';
      return `<tr><td class="dn">${n}</td><td class="${pc}">${esc(prompt)}</td><td class="dblank ${ac}">${isKey ? esc(promptLabel === 'ar' ? w.en : w.ar) : ''}</td></tr>`;
    }).join('');
    return `<div class="sec"><h3>${esc(title)}<span>${arr.length} words</span></h3>
      <table class="dtable"><thead><tr><th>#</th><th class="${promptLabel === 'ar' ? 'ar' : 'en'}">${promptLabel === 'ar' ? 'الكلمة بالعربي' : 'Word'}</th><th class="${promptLabel === 'ar' ? 'en' : 'ar'}">${promptLabel === 'ar' ? 'Write it in English' : 'اكتب المعنى بالعربي'}</th></tr></thead>
      <tbody>${body}</tbody></table></div>`;
  };
  return `<div class="paper">
    <div class="wm">${wmTiles()}</div>
    <div class="ph">
      <div class="pl">The Infinity Series<br><span style="font-weight:600;color:#5c6157">English</span></div>
      <div class="pmark"><span class="inf">&#8734;</span><span class="ma">MA</span></div>
      <div class="pr">محمد عبد الهادي<br>${esc(GAR(p.grade))}</div>
    </div>
    <h1 class="pt">${esc(p.title)}${isKey ? ' — Answers' : ''}</h1>
    <div class="psub">${esc(GAR(p.grade))} · ${esc(fmtDate(p.date))}</div>
    ${isKey ? '' : `<div class="pmeta">
      <div><i>Name:</i> ………………………………………</div><div><i>Class:</i> ……………………</div>
      <div><i>Date:</i> ………………………………………</div><div><i>Total:</i> ${p.total} words</div>
    </div>`}
    ${part(p.parts.ar2en, 'Write the English word', 'ar')}
    ${part(p.parts.en2ar, 'Write the Arabic meaning', 'en')}
    <div class="pfoot"><span>The Infinity Series · MA</span><span>${esc(GAR(p.grade))}</span></div>
  </div>`;
}

routes.dictpaper = () => {
  const p = WUI.paper;
  if (!p) return '<div class="empty">مفيش ورقة تسميع — روح للمولّد</div>';
  return `
  <div class="page-head noprint"><div class="page-title">ورقة التسميع</div>
    <div class="page-sub">${esc(GAR(p.grade))} · ${p.total} كلمة</div></div>
  <div class="rowbtns noprint" style="margin-bottom:10px">
    <button class="btn sm" data-act="printdict">طباعة / PDF</button>
    <button class="btn btn-ghost sm" data-act="goto" data-to="#dictkey">ورقة الإجابات</button>
    <button class="btn btn-ghost sm" data-act="goto" data-to="#dict">المولّد</button>
  </div>
  <div class="paperwrap">${dictPaperHTML(p, 'paper')}</div>`;
};

routes.dictkey = () => {
  const p = WUI.paper;
  if (!p) return '<div class="empty">مفيش ورقة</div>';
  return `
  <div class="page-head noprint"><div class="page-title">ورقة الإجابات</div>
    <div class="page-sub">${esc(GAR(p.grade))} · ${p.total} كلمة</div></div>
  <div class="rowbtns noprint" style="margin-bottom:10px">
    <button class="btn sm" data-act="printdict">طباعة / PDF</button>
    <button class="btn btn-ghost sm" data-act="goto" data-to="#dictpaper">ورقة التسميع</button>
  </div>
  <div class="paperwrap">${dictPaperHTML(p, 'key')}</div>`;
};

/* بلوك التسميع جوه ورقة الامتحان (الاتنين مع بعض) */
function dictBlockHTML(dict, isKey) {
  let n = 0;
  const part = (arr, title, promptLabel) => {
    if (!arr.length) return '';
    const body = arr.map(w => {
      n++;
      const prompt = promptLabel === 'ar' ? w.ar : w.en;
      const pc = promptLabel === 'ar' ? 'ar' : 'en';
      const ac = promptLabel === 'ar' ? 'en' : 'ar';
      return `<tr><td class="dn">${n}</td><td class="${pc}">${esc(prompt)}</td><td class="dblank ${ac}">${isKey ? esc(promptLabel === 'ar' ? w.en : w.ar) : ''}</td></tr>`;
    }).join('');
    return `<div class="sec"><h3>${esc(title)}<span>${arr.length} words</span></h3>
      <table class="dtable"><thead><tr><th>#</th><th class="${promptLabel === 'ar' ? 'ar' : 'en'}">${promptLabel === 'ar' ? 'الكلمة بالعربي' : 'Word'}</th><th class="${promptLabel === 'ar' ? 'en' : 'ar'}">${promptLabel === 'ar' ? 'Write it in English' : 'اكتب المعنى بالعربي'}</th></tr></thead>
      <tbody>${body}</tbody></table></div>`;
  };
  return part(dict.parts.ar2en, 'Write the English word', 'ar')
    + part(dict.parts.en2ar, 'Write the Arabic meaning', 'en');
}

/* ---------- أفعال الكلمات ---------- */
const VACT = {
  wunit(d) { const u = d.u || ''; if (!u) WUI.selUnits.clear(); else if (WUI.selUnits.has(u)) WUI.selUnits.delete(u); else WUI.selUnits.add(u); route(); },
  wlesson(d) { const u = d.u || ''; if (!u) WUI.selLessons.clear(); else if (WUI.selLessons.has(u)) WUI.selLessons.delete(u); else WUI.selLessons.add(u); route(); },
  wdir(d) { WUI.dir = d.u; route(); },
  gdict() {
    const p = genDict();
    if (!p) { toast('مفيش كلمات — ضيف كلمات الأول'); return; }
    WUI.paper = p; go('#dictpaper');
  },
  printdict() { window.print(); },
  wadd() {
    openSheet(`<div class="sheet-grab"></div><h3>كلمة جديدة</h3>
      <div class="fld"><label>English</label><input id="wn-en" placeholder="apple"></div>
      <div class="fld"><label>العربي</label><input id="wn-ar" placeholder="تفاحة"></div>
      <div class="frow">
        <div class="fld"><label>الوحدة</label><input id="wn-unit" placeholder="Unit 1"></div>
        <div class="fld"><label>الدرس</label><input id="wn-lesson" placeholder="Lesson 1"></div>
      </div>
      <div class="sheet-actions">
        <button class="btn btn-ghost" data-close="1">إلغاء</button>
        <button class="btn" data-act="wsave">حفظ</button>
      </div>`);
  },
  wsave() {
    const en = $('#wn-en').value.trim(), ar = $('#wn-ar').value.trim();
    if (!en) { toast('اكتب الكلمة'); return; }
    DB.words.push({ id: uid('w_'), grade: WUI.grade, school: WUI.school || 'gov', unit: $('#wn-unit').value.trim(), lesson: $('#wn-lesson').value.trim(), en, ar, created: new Date().toISOString() });
    saveDB(true); closeSheet(); route(); toast('اتحفظت');
  },
  wpaste() {
    openSheet(`<div class="sheet-grab"></div><h3>لصق قايمة كلمات</h3>
      <div class="sheet-hint">سطر لكل كلمة: <b>apple = تفاحة</b> أو <b>apple - تفاحة</b> أو مفصولة بـ Tab.</div>
      <textarea id="wp-text" class="pastebox" style="min-height:150px" placeholder="apple = تفاحة
book = كتاب"></textarea>
      <div class="frow" style="margin-top:8px">
        <div class="fld"><label>الوحدة</label><input id="wp-unit" placeholder="Unit 1"></div>
        <div class="fld"><label>الدرس</label><input id="wp-lesson" placeholder="Lesson 1"></div>
      </div>
      <div class="sheet-actions">
        <button class="btn btn-ghost" data-close="1">إلغاء</button>
        <button class="btn" data-act="wpsave">حفظ الكل</button>
      </div>`);
  },
  wpsave() {
    const raw = $('#wp-text').value || '';
    const unit = $('#wp-unit').value.trim(), lesson = $('#wp-lesson').value.trim();
    const rows = raw.split('\n').map(l => l.trim()).filter(Boolean);
    let n = 0;
    rows.forEach(line => {
      const parts = line.split(/\t|=|–|—|\s+-\s+|\s*:\s*/).map(s => s.trim()).filter(Boolean);
      if (parts.length < 2) return;
      DB.words.push({ id: uid('w_'), grade: WUI.grade, school: WUI.school || 'gov', unit, lesson, en: parts[0], ar: parts.slice(1).join(' '), created: new Date().toISOString() });
      n++;
    });
    saveDB(true); closeSheet(); route();
    toast(n ? 'اتحفظوا ' + n + ' كلمة' : 'مفيش سطور مفهومة');
  }
};

const _ACT_v = ACT;
ACT = function (act, d, el) {
  if (VACT[act]) return VACT[act](d, el);
  return _ACT_v(act, d, el);
};


/* ============================================================
   تنضيف المكرر — يلاقي الأسئلة المتشابهة ويشيل اللي مش عايزه
   ============================================================ */
function normQ(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/[\u064B-\u0652\u0640]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
function tokensOf(s) { return new Set(normQ(s).split(' ').filter(w => w.length > 1)); }
function containSim(a, b) {
  // نسبة كلمات الأصغر الموجودة في الأكبر (تحمّل الزيادة والنقص البسيط)
  const A = tokensOf(a), B = tokensOf(b);
  if (!A.size || !B.size) return 0;
  let inter = 0;
  A.forEach(w => { if (B.has(w)) inter++; });
  return inter / Math.min(A.size, B.size);
}

function findDupeGroups(gradeFilter) {
  const out = [];
  const byKey = new Map();
  DB.questions.forEach(q => {
    if (gradeFilter && q.grade !== gradeFilter) return;
    const k = q.grade + '|' + q.type;
    if (!byKey.has(k)) byKey.set(k, []);
    byKey.get(k).push(q);
  });
  byKey.forEach(list => {
    const n = list.length;
    if (n < 2) return;
    const parent = Array.from({ length: n }, (_, i) => i);
    const find = i => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; };
    const uni = (a, b) => { const ra = find(a), rb = find(b); if (ra !== rb) parent[rb] = ra; };
    const toks = list.map(q => normQ(q.text));
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        if (toks[i] === toks[j]) { uni(i, j); continue; }
        const shortA = toks[i].length, shortB = toks[j].length;
        if (Math.min(shortA, shortB) / Math.max(shortA, shortB) < 0.5) continue; // فرق طول كبير
        if (containSim(list[i].text, list[j].text) >= 0.8) uni(i, j);
      }
    }
    const groups = new Map();
    for (let i = 0; i < n; i++) {
      const r = find(i);
      if (!groups.has(r)) groups.set(r, []);
      groups.get(r).push(list[i]);
    }
    groups.forEach(g => { if (g.length > 1) out.push(g); });
  });
  return out.sort((a, b) => b.length - a.length);
}

const DUI = { grade: '', groups: null, sel: new Set(), scanned: false };

routes.dupes = () => {
  if (!DUI.scanned) { DUI.groups = findDupeGroups(DUI.grade); DUI.scanned = true; DUI.sel = defaultDupeSel(DUI.groups); }
  const groups = DUI.groups || [];
  const totalDupes = groups.reduce((a, g) => a + g.length - 1, 0);
  return `
  <div class="page-head">
    <div class="page-title">تنضيف المكرر</div>
    <div class="page-sub">${groups.length ? groups.length + ' مجموعة متشابهة · ' + totalDupes + ' سؤال زيادة' : 'مفيش تكرار واضح'}</div>
  </div>
  <div class="frow" style="margin-bottom:9px">
    <div class="fld"><label>الصف</label>
      <select id="u-grade">
        <option value="">كل الصفوف</option>
        ${GRADES.map(g => `<option value="${g.id}" ${DUI.grade === g.id ? 'selected' : ''}>${g.ar}</option>`).join('')}
      </select>
    </div>
    <div class="fld"><label>&nbsp;</label>
      <button class="btn btn-ghost" data-act="rescan">افحص تاني</button>
    </div>
  </div>
  ${groups.length ? `
  <div class="rowbtns" style="margin-bottom:10px">
    <button class="btn sm" data-act="dupedel">احذف المختار (${DUI.sel.size})</button>
    <button class="btn btn-ghost sm" data-act="dupeselall">اختار كل الزيادة</button>
    <button class="btn btn-ghost sm" data-act="dupeselnone">شيل الاختيار</button>
  </div>
  ${groups.map((g, gi) => `
    <div class="rv">
      <div class="rvtop"><span class="rvnum">${gi + 1}</span>
        <span class="tiny" style="font-weight:700">${esc(T(g[0].type).ar)} · ${esc(GAR(g[0].grade))} · ${g.length} نسخ</span>
      </div>
      ${g.map(q => `<label class="duperow">
        <input type="checkbox" class="dupchk" data-id="${q.id}" ${DUI.sel.has(q.id) ? 'checked' : ''}>
        <span class="duptxt ${isArabic(q.text) ? 'ar' : ''}">${esc(q.text.slice(0, 220))}</span>
        <span class="dupmeta">${esc(q.unit || '—')}${q.lesson ? ' · ' + esc(q.lesson) : ''} · ${(q.uses || []).length ? 'استُخدم ' + q.uses.length : 'جديد'}</span>
      </label>`).join('')}
    </div>`).join('')}
  ` : `<div class="card tight"><div class="empty">مفيش أسئلة متشابهة في النطاق ده — تمام.</div></div>`}
  <div class="savenote">الحذف نهائي من البنك (الأسئلة اللي استُخدمت في امتحانات قديمة مش بتتأثر)</div>`;
};

function defaultDupeSel(groups) {
  const sel = new Set();
  (groups || []).forEach(g => {
    const sorted = g.slice().sort((a, b) => (b.uses || []).length - (a.uses || []).length
      || new Date(a.created || 0) - new Date(b.created || 0));
    sorted.slice(1).forEach(q => sel.add(q.id));
  });
  return sel;
}

routes.after_dupes = () => {
  const g = $('#u-grade');
  if (g) g.addEventListener('change', () => { DUI.grade = g.value; DUI.scanned = false; DUI.sel = new Set(); route(); });
  $$('.dupchk').forEach(chk => chk.addEventListener('change', () => {
    if (chk.checked) DUI.sel.add(chk.dataset.id); else DUI.sel.delete(chk.dataset.id);
    const b = document.querySelector('[data-act="dupedel"]');
    if (b) b.textContent = 'احذف المختار (' + DUI.sel.size + ')';
  }));
};

const DACT = {
  rescan() { DUI.scanned = false; DUI.sel = new Set(); route(); },
  dupeselall() { DUI.sel = defaultDupeSel(DUI.groups); route(); },
  dupeselnone() { DUI.sel = new Set(); route(); },
  dupedel() {
    const n = DUI.sel.size;
    if (!n) { toast('مفيش حاجة مختارة'); return; }
    openSheet(`<div class="sheet-grab"></div><h3>حذف ${n} سؤال؟</h3>
      <div class="sheet-hint">هيتشالوا من البنك نهائي. الأسئلة اللي استُخدمت في امتحانات قديمة مش بتتأثر.</div>
      <div class="sheet-actions"><button class="btn btn-ghost" data-close="1">إلغاء</button>
      <button class="btn" style="background:#8a3a32;border-color:#8a3a32" data-act="dupedel2">احذف</button></div>`);
  },
  dupedel2() {
    const n = DUI.sel.size;
    DB.questions = DB.questions.filter(q => !DUI.sel.has(q.id));
    saveDB(true); DUI.sel = new Set(); DUI.scanned = false;
    closeSheet(); toast('اتحذفوا ' + n + ' سؤال'); route();
  }
};

const _ACT_d = ACT;
ACT = function (act, d, el) {
  if (DACT[act]) return DACT[act](d, el);
  return _ACT_d(act, d, el);
};


/* ============================================================
   مؤشر التغطية — أي درس فيه أسئلة قليلة
   ============================================================ */
const CUI = { grade: 'm1', min: 3 };

function coverageRows(grade) {
  const qs = DB.questions.filter(q => q.grade === grade);
  const ws = (DB.words || []).filter(w => w.grade === grade);
  const map = new Map();
  const keyOf = (u, l) => (u || '—') + '\u0001' + (l || '—');
  const touch = (u, l) => {
    const k = keyOf(u, l);
    if (!map.has(k)) map.set(k, { unit: u || '—', lesson: l || '—', q: 0, w: 0, types: {} });
    return map.get(k);
  };
  qs.forEach(q => { const r = touch(q.unit, q.lesson); r.q++; r.types[q.type] = (r.types[q.type] || 0) + 1; });
  ws.forEach(w => { const r = touch(w.unit, w.lesson); r.w++; });
  const rows = [...map.values()].sort((a, b) =>
    String(a.unit).localeCompare(String(b.unit)) || String(a.lesson).localeCompare(String(b.lesson)));
  rows.forEach(r => {
    r.state = r.q === 0 ? 'empty' : (r.q < CUI.min ? 'thin' : (r.q < CUI.min * 2 ? 'ok' : 'good'));
  });
  return rows;
}

routes.coverage = () => {
  const rows = coverageRows(CUI.grade);
  const totalQ = rows.reduce((a, r) => a + r.q, 0);
  const thin = rows.filter(r => r.state === 'thin' || r.state === 'empty');
  const label = { empty: 'مفيش أسئلة', thin: 'قليل', ok: 'مقبول', good: 'كويس' };
  return `
  <div class="page-head">
    <div class="page-title">مؤشر التغطية</div>
    <div class="page-sub">${rows.length} درس · ${totalQ} سؤال · ${thin.length} محتاج شغل</div>
  </div>
  <div class="frow" style="margin-bottom:10px">
    <div class="fld"><label>الصف</label>
      <select id="c-grade">${GRADES.map(g => `<option value="${g.id}" ${CUI.grade === g.id ? 'selected' : ''}>${g.ar}</option>`).join('')}</select>
    </div>
    <div class="fld"><label>حد «قليل»</label>
      <input id="c-min" type="number" min="1" max="20" value="${CUI.min}">
    </div>
  </div>
  ${rows.length ? `
  <div class="pstat">
    <div class="p"><b>${totalQ}</b><small>سؤال</small></div>
    <div class="p"><b>${rows.filter(r => r.state === 'good').length}</b><small>درس كويس</small></div>
    <div class="p"><b style="color:#8a6420">${rows.filter(r => r.state === 'thin' || r.state === 'ok').length}</b><small>محتاج زيادة</small></div>
    <div class="p"><b style="color:#8a3a32">${rows.filter(r => r.state === 'empty').length}</b><small>فاضي</small></div>
  </div>
  <div class="spec" style="display:block">
    <div class="sh" style="grid-template-columns:1fr 52px 52px 70px"><div>الوحدة / الدرس</div><div style="text-align:center">أسئلة</div><div style="text-align:center">كلمات</div><div style="text-align:center">الحالة</div></div>
    ${rows.map(r => `<div class="sr" style="grid-template-columns:1fr 52px 52px 70px">
      <div class="nm">${esc(r.lesson)}<small>${esc(r.unit)}${Object.keys(r.types).length ? ' · ' + Object.keys(r.types).map(t => T(t).ar.split(' ')[0]).slice(0, 3).join('، ') : ''}</small></div>
      <div class="av" style="text-align:center;font-weight:800;color:${r.state === 'empty' ? '#8a3a32' : (r.state === 'thin' ? '#8a6420' : '#1e4d42')}">${r.q}</div>
      <div class="av" style="text-align:center">${r.w}</div>
      <div class="av" style="text-align:center"><span class="pill ${r.state === 'good' ? 'ok' : (r.state === 'ok' ? 'gold' : 'red')}">${label[r.state]}</span></div>
    </div>`).join('')}
  </div>
  ${thin.length ? `<div class="warnline">أضعف الدروس: ${thin.slice(0, 5).map(r => esc(r.unit) + ' · ' + esc(r.lesson) + ' (' + r.q + ')').join(' — ')}</div>` : ''}
  <button class="btn btn-ghost btn-block" data-act="goto" data-to="#booklet" style="margin-top:10px">اعمل ملزمة لدرس ناقص</button>
  ` : '<div class="card tight"><div class="empty">مفيش أسئلة في الصف ده لسه</div></div>'}
  <div class="savenote">العدّاد بيعتمد على الوحدة والدرس اللي مسجلين على كل سؤال وكلمة</div>`;
};

routes.after_coverage = () => {
  const g = $('#c-grade');
  if (g) g.addEventListener('change', () => { CUI.grade = g.value; route(); });
  const m = $('#c-min');
  if (m) m.addEventListener('input', () => { CUI.min = clampInt(m.value, 1, 20); route(); });
};

const CACT = {};
const _ACT_c = ACT;
ACT = function (act, d, el) {
  if (CACT[act]) return CACT[act](d, el);
  return _ACT_c(act, d, el);
};


/* ============================================================
   نسخة الطلاب — ورقة إلكترونية بتصحّح نفسها (ملف HTML مستقل)
   ============================================================ */
function studentData(paper) {
  const items = [];
  let n = 0;
  paperBlocks(paper).forEach(b => {
    b.items.forEach(it => {
      n++;
      items.push({
        n: n,
        type: it.type,
        kind: b.kind,
        text: it.q.text,
        choices: (it.q.choices || []),
        answer: String(it.q.answer || ''),
        open: !!it.q.open,
        marks: it.marks
      });
    });
  });
  return {
    title: paper.title || 'English Exam',
    grade: GAR(paper.grade),
    date: paper.date,
    total: paper.totalMarks,
    items: items
  };
}

function buildStudentHTML(paper) {
  const d = studentData(paper);
  const json = JSON.stringify(d).replace(/</g, '\\u003c');
  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#1e4d42">
<title>${d.title} — ${d.grade}</title>
<style>
*{box-sizing:border-box}
body{margin:0;background:#f6f4ef;color:#1c231f;font-family:'Cairo',-apple-system,'Segoe UI',Tahoma,Arial,sans-serif;font-size:15px;line-height:1.7}
.wrap{max-width:720px;margin:0 auto;padding:0 0 90px}
header{background:#1e4d42;color:#f2efe6;padding:14px 16px;display:flex;align-items:center;gap:12px;position:sticky;top:0;z-index:5}
.mono{width:38px;height:38px;border-radius:9px;background:#16382f;border:1px solid #a9843c;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1;flex:0 0 auto}
.mono .i{font-size:9px;color:#d9b978}.mono .m{font-size:11px;font-weight:800;color:#f4f0e4}
.ht{font-size:15px;font-weight:800;line-height:1.35}
.hs{font-size:11px;color:#c6d8cf}
main{padding:14px}
.card{background:#fff;border:1px solid #e6e1d6;border-radius:12px;padding:13px;margin-bottom:10px}
.q{border-bottom:1px solid #efece3;padding:9px 0}
.q:last-child{border-bottom:0}
.qn{color:#8a3a32;font-weight:800;margin-inline-end:5px}
.qt{direction:ltr;text-align:left;unicode-bidi:plaintext;white-space:pre-wrap;display:block}
.qt.ar{direction:rtl;text-align:right}
.ch{display:grid;grid-template-columns:1fr 1fr;gap:6px 10px;margin-top:7px;direction:ltr}
.ch label{display:flex;gap:6px;align-items:flex-start;background:#faf9f4;border:1px solid #e6e1d6;border-radius:8px;padding:7px 9px;font-size:14px;cursor:pointer}
.ch label.sel{border-color:#1e4d42;background:#eef3ef}
.ch input{margin-top:3px;accent-color:#1e4d42}
textarea{width:100%;min-height:64px;border:1px solid #e6e1d6;border-radius:8px;padding:8px;font-family:inherit;font-size:14px;direction:ltr;text-align:left;margin-top:6px}
h3{font-size:13px;background:#eef3ef;border:1px solid #cfdcd4;border-right:4px solid #1e4d42;padding:6px 10px;border-radius:6px;margin:14px 0 8px;color:#16382f;display:flex;justify-content:space-between}
h3 span{font-size:11px;color:#5c6157}
input.name{width:100%;border:1px solid #e6e1d6;border-radius:9px;padding:10px;font-family:inherit;font-size:15px;margin-bottom:8px}
.bar{position:fixed;bottom:0;left:0;right:0;background:#fff;border-top:1px solid #e6e1d6;padding:10px 14px;display:flex;gap:8px;align-items:center}
button{flex:1;background:#1e4d42;color:#f7f4ea;border:1px solid #1e4d42;border-radius:10px;padding:12px;font-size:15px;font-weight:800;font-family:inherit}
button.ghost{background:#fff;color:#1e4d42;border-color:#e6e1d6;flex:0 0 auto;padding:12px 16px}
.res{display:none;background:#fff;border:2px solid #1e4d42;border-radius:12px;padding:14px;margin:12px 0}
.res.show{display:block}
.res b{color:#1e4d42;font-size:20px}
.ok{color:#1e4d42;font-weight:800}.bad{color:#8a3a32;font-weight:800}
.model{margin-top:5px;font-size:13px;background:#f6f8f6;border:1px dashed #cfdcd4;border-radius:8px;padding:7px 9px;color:#3c4a42}
.mk{font-size:11px;color:#71766b;margin-inline-start:6px}
</style>
</head>
<body>
<header>
  <div class="mono"><span class="i">&#8734;</span><span class="m">MA</span></div>
  <div><div class="ht" id="ttl"></div><div class="hs">The Infinity Series · محمد عبد الهادي</div></div>
</header>
<main class="wrap">
  <div class="card">
    <input class="name" id="sname" placeholder="اكتب اسمك الثلاثي">
    <div class="hs" id="meta"></div>
  </div>
  <div id="body"></div>
  <div class="res" id="res"></div>
</main>
<div class="bar">
  <button id="mark">صحّح ورقتك</button>
  <button class="ghost" id="again">من الأول</button>
</div>
<script>
const D = ${json};
const $ = s => document.querySelector(s);
$('#ttl').textContent = D.title;
$('#meta').textContent = D.grade + ' · ' + D.date + ' · ' + D.total + ' درجة';
let html = '', cur = null, n = 0;
const groups = {};
D.items.forEach(it => { (groups[it.type] = groups[it.type] || []).push(it); });
const NAMES = ${JSON.stringify(Object.fromEntries(TYPES.map(t => [t.id, t.en || t.ar])))};
const KIND = ${JSON.stringify(Object.fromEntries(TYPES.map(t => [t.id, t.kind])))};
Object.keys(groups).forEach(tp => {
  const arr = groups[tp];
  const mk = arr.reduce((a, i) => a + i.marks, 0);
  html += '<h3>' + NAMES[tp] + '<span>' + mk + ' marks</span></h3><div class="card">';
  arr.forEach(it => {
    html += '<div class="q"><span class="qn">' + it.n + '.</span><span class="qt' + (/[\\u0600-\\u06FF]/.test(it.text) ? ' ar' : '') + '">' + esc(it.text) + '</span>';
    if (it.choices && it.choices.length) {
      html += '<div class="ch">' + it.choices.map((c, i) => '<label data-q="' + it.n + '" data-i="' + i + '"><input type="radio" name="q' + it.n + '" value="' + i + '"><span>' + 'abcd'[i] + ') ' + esc(c) + '</span></label>').join('') + '</div>';
    } else {
      html += '<textarea data-a="' + it.n + '" placeholder="اكتب إجابتك"></textarea>';
    }
    html += '</div>';
  });
  html += '</div>';
});
$('#body').innerHTML = html;
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));}
document.querySelectorAll('.ch label').forEach(l => l.addEventListener('click', () => {
  document.querySelectorAll('.ch label[data-q="' + l.dataset.q + '"]').forEach(x => x.classList.remove('sel'));
  l.classList.add('sel');
}));
$('#mark').addEventListener('click', () => {
  const name = $('#sname').value.trim();
  if (!name) { $('#sname').focus(); $('#sname').style.borderColor = '#8a3a32'; return; }
  let mcqTotal = 0, mcqGot = 0, writtenTotal = 0;
  let rows = '';
  D.items.forEach(it => {
    if (it.choices && it.choices.length) {
      mcqTotal += it.marks;
      const picked = document.querySelector('input[name="q' + it.n + '"]:checked');
      const val = picked ? it.choices[+picked.value] : null;
      const ok = val != null && String(val).trim().toLowerCase() === String(it.answer).trim().toLowerCase();
      if (ok) mcqGot += it.marks;
      rows += '<div class="q"><span class="qn">' + it.n + '.</span>' + (ok ? '<span class="ok">صح</span>' : '<span class="bad">' + (val == null ? 'ماسبتش' : 'غلط') + '</span>') +
        '<span class="mk">' + (ok ? it.marks : 0) + '/' + it.marks + '</span>' +
        (ok ? '' : '<div class="model">الإجابة الصح: <b>' + esc(it.answer) + '</b></div>') + '</div>';
    } else {
      writtenTotal += it.marks;
      rows += '<div class="q"><span class="qn">' + it.n + '.</span><span class="mk">' + it.marks + ' درجة (تصحيح يدوي)</span>' +
        '<div class="model">الإجابة النموذجية: ' + esc(it.answer || '—') + '</div></div>';
    }
  });
  const box = $('#res');
  box.innerHTML = '<div style="font-size:15px;font-weight:800;margin-bottom:6px">' + esc(name) + '</div>' +
    '<div>الاختياري: <b>' + mcqGot + ' / ' + mcqTotal + '</b></div>' +
    '<div class="hs" style="margin:4px 0 10px">المكتوب (' + writtenTotal + ' درجة) بيتصحح يدوي — قارن إجابتك بالنموذج تحت.</div>' + rows;
  box.classList.add('show');
  box.scrollIntoView({ behavior: 'smooth' });
});
$('#again').addEventListener('click', () => location.reload());
</script>
</body>
</html>`;
}

/* ---------- الشاشة ---------- */
routes.student = () => {
  const p = UI.paper;
  return `
  <div class="page-head">
    <div class="page-title">نسخة للطلاب</div>
    <div class="page-sub">ورقة إلكترونية الطالب يفتحها على موبايله وتصحّح نفسها</div>
  </div>
  ${p ? `<div class="card tight">
    <div class="kv"><b>${esc(p.title)}</b><span class="lbl">${esc(GAR(p.grade))}</span></div>
    <div class="kv"><span class="lbl">${p.sections.reduce((a, s) => a + s.items.length, 0)} سؤال · ${p.totalMarks} درجة</span>
      <span class="lbl">${esc(fmtDate(p.date))}</span></div>
  </div>
  <button class="btn btn-block bigbtn" data-act="dlstudent">نزّل ورقة الطالب (ملف HTML)</button>
  <div class="noteline" style="margin-top:10px">ابعته للطلبة على واتساب أو تليجرام. بيفتح في أي متصفح من غير نت، الطالب بيكتب اسمه ويجاوب ويضغط «صحّح ورقتك» فيشوف درجة الاختياري والإجابة الصح لكل سؤال غلط، والإجابة النموذجية للمكتوب.</div>
  <div class="warnline">الملف فيه الإجابات جواه (عشان يصحّح لوحده) — يعني طالب فاهم في الكود يقدر يشوفها. مناسب للتدريب والمراجعة، مش لامتحان رسمي.</div>
  ` : `<div class="card tight"><div class="empty">روح لمولّد الامتحان وولّد ورقة الأول، وبعدين ارجع هنا.</div></div>
  <button class="btn btn-block" data-act="goto" data-to="#gen">المولّد</button>`}`;
};

const SACT = {
  dlstudent() {
    const p = UI.paper; if (!p) return;
    const html = buildStudentHTML(p);
    download(new Blob([html], { type: 'text/html;charset=utf-8' }), safeName('exam-' + p.grade + '-' + p.date) + '.html');
    toast('اتنزلت ورقة الطالب');
  }
};
const _ACT_s = ACT;
ACT = function (act, d, el) {
  if (SACT[act]) return SACT[act](d, el);
  return _ACT_s(act, d, el);
};


/* ============================================================
   المزامنة مع Google Drive (drive.file — الملف اللي التطبيق عمله بس)
   ============================================================ */
const SYNC = {
  cid: () => (DB.settings && DB.settings.oauthClientId) || DEFAULT_CLIENT_ID || '',
  token: null,
  expires: 0,
  email: '',
  busy: false,
  lastAt: () => (DB.settings && DB.settings.lastSyncAt) || 0,
  lastPushed: '',
  suppress: false,
  fileName: 'question-bank-backup.json'
};
const DEFAULT_CLIENT_ID = '774431902304-upnc2078el3feb1qtblin67ve8oh4624.apps.googleusercontent.com';
const SCOPE = 'https://www.googleapis.com/auth/drive.file';

function loadGIS() {
  return new Promise((res, rej) => {
    if (window.google && window.google.accounts && window.google.accounts.oauth2) return res();
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.onload = () => res();
    s.onerror = () => rej(new Error('مش قادر أحمّل مكتبة جوجل — اتأكد من النت'));
    document.head.appendChild(s);
  });
}

async function getToken(silent) {
  const cid = SYNC.cid();
  if (!cid) throw new Error('محتاج معرّف التطبيق (Client ID) الأول');
  if (SYNC.token && Date.now() < SYNC.expires - 60000) return SYNC.token;
  await loadGIS();
  return new Promise((res, rej) => {
    const tc = google.accounts.oauth2.initTokenClient({
      client_id: cid,
      scope: SCOPE,
      callback: resp => {
        if (resp && resp.access_token) {
          SYNC.token = resp.access_token;
          SYNC.expires = Date.now() + (parseInt(resp.expires_in || '3600', 10) * 1000);
          res(SYNC.token);
        } else {
          rej(new Error((resp && resp.error) || 'مفيش إذن'));
        }
      },
      error_callback: e => rej(new Error((e && e.type) || 'اتقفلت نافذة الإذن'))
    });
    tc.requestAccessToken({ prompt: silent ? '' : 'consent' });
  });
}

async function driveGet(token, id) {
  const r = await fetch('https://www.googleapis.com/drive/v3/files/' + id + '?fields=id,modifiedTime,size', {
    headers: { Authorization: 'Bearer ' + token }
  });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error('Drive: ' + r.status);
  return await r.json();
}

async function driveFind(token) {
  // المعرّف محفوظ عندنا: بنسأل عليه مباشرة (أسرع وأدق من البحث بالاسم)
  const saved = DB.settings && DB.settings.driveFileId;
  if (saved) {
    const f = await driveGet(token, saved);
    if (f) return f;
  }
  const q = encodeURIComponent(`name='${SYNC.fileName}'`);
  const r = await fetch('https://www.googleapis.com/drive/v3/files?q=' + q + '&fields=files(id,modifiedTime,size)&pageSize=20&_=' + Date.now(), {
    cache: 'no-store',
    headers: { Authorization: 'Bearer ' + token }
  });
  if (!r.ok) throw new Error('Drive: ' + r.status);
  const j = await r.json();
  const files = (j.files || []).filter(f => f && f.id)
    .sort((a, b) => String(b.modifiedTime || '').localeCompare(String(a.modifiedTime || '')));
  if (!files.length) return null;
  DB.settings = DB.settings || {};
  DB.settings.driveFileId = files[0].id;
  return files[0];
}

async function driveUpload(token, content) {
  const found = await driveFind(token);
  if (found) {
    const r = await fetch('https://www.googleapis.com/upload/drive/v3/files/' + found.id + '?uploadType=media', {
      method: 'PATCH',
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: content
    });
    if (!r.ok) throw new Error('رفع: ' + r.status);
    return found.id;
  }
  const meta = { name: SYNC.fileName, mimeType: 'application/json' };
  const fd = new FormData();
  fd.append('metadata', new Blob([JSON.stringify(meta)], { type: 'application/json' }));
  fd.append('file', new Blob([content], { type: 'application/json' }));
  const r = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id', {
    method: 'POST', headers: { Authorization: 'Bearer ' + token }, body: fd
  });
  if (!r.ok) throw new Error('إنشاء: ' + r.status);
  const j = await r.json();
  DB.settings = DB.settings || {};
  DB.settings.driveFileId = j.id;   // نفتكر الملف عشان المرة الجاية نعدّله هو نفسه
  saveDB(true);
  return j.id;
}

async function driveDownload(token) {
  const found = await driveFind(token);
  if (!found) return null;
  const r = await fetch('https://www.googleapis.com/drive/v3/files/' + found.id + '?alt=media', {
    headers: { Authorization: 'Bearer ' + token }
  });
  if (!r.ok) throw new Error('تنزيل: ' + r.status);
  return { data: await r.json(), modified: found.modifiedTime };
}

/* دمج نسختين: كل عنصر بالـ id، والأحدث يفوز */
function mergeDB(local, remote) {
  const out = clone(local);
  const byId = (a, b, key) => {
    const m = new Map();
    (a || []).forEach(x => m.set(x.id, x));
    (b || []).forEach(x => { if (!m.has(x.id)) m.set(x.id, x); });
    return [...m.values()];
  };
  out.questions = byId(local.questions, remote.questions);
  out.words = byId(local.words, remote.words);
  out.exams = byId(local.exams, remote.exams);
  out.specs = Object.assign({}, remote.specs || {}, local.specs || {});
  out.settings = Object.assign({}, remote.settings || {}, local.settings || {});
  return out;
}

async function syncNow(opts) {
  if (SYNC.busy) return { skipped: true };
  SYNC.busy = true;
  SYNC.suppress = true;
  try {
    const token = await getToken(!!(opts && opts.silent));
    const remote = await driveDownload(token);
    let merged = DB;
    if (remote && remote.data && Array.isArray(remote.data.questions)) {
      const rTime = new Date(remote.modified || 0).getTime();
      const localTime = SYNC.lastAt();
      if (rTime > localTime + 2000) {
        const before = DB.questions.length + (DB.words || []).length;
        merged = mergeDB(DB, remote.data);
        DB = merged;
        const added = (DB.questions.length + (DB.words || []).length) - before;
        if (added > 0 && opts && opts.notify) toast('اتزامن — نزل ' + added + ' عنصر جديد');
      }
    }
    DB.settings = DB.settings || {};
    DB.settings.lastSyncAt = Date.now();
    saveDB(true);
    const payload = JSON.stringify(DB);
    if (payload !== SYNC.lastPushed) {
      await driveUpload(token, payload);
      SYNC.lastPushed = payload;
    }
    return { ok: true };
  } finally {
    SYNC.busy = false;
    setTimeout(() => { SYNC.suppress = false; }, 800);
  }
}

let syncTimer = null;
function queueSync() {
  if (SYNC.suppress || SYNC.busy) return;
  if (!SYNC.cid() || !SYNC.token) return;
  clearTimeout(syncTimer);
  syncTimer = setTimeout(() => { syncNow({ silent: true }).catch(() => {}); }, 5000);
}

/* مزامنة صامتة أول ما يفتح، لو مربوط قبل كده */
function autoSyncOnBoot() {
  if (!SYNC.cid() || !SYNC.lastAt()) return;
  setTimeout(() => { syncNow({ silent: true }).catch(() => {}); }, 2500);
}

/* ---------- الشاشة ---------- */
routes.sync = () => {
  const cid = SYNC.cid();
  const last = SYNC.lastAt();
  return `
  <div class="page-head">
    <div class="page-title">المزامنة</div>
    <div class="page-sub">شغلك يتحفظ على Google Drive ويفتح على الموبايل واللابتوب</div>
  </div>
  ${!cid ? `
  <div class="card tight">
    <div class="warnline" style="margin:0 0 9px">لسه محتاج معرّف التطبيق (OAuth Client ID) من حساب جوجل بتاعك — خطوة واحدة بتتعمل مرة واحدة من الكمبيوتر.</div>
    <div class="fld"><label>OAuth Client ID</label>
      <input id="sy-cid" placeholder="xxxxxxxx.apps.googleusercontent.com" style="direction:ltr;text-align:left">
    </div>
    <button class="btn btn-block" data-act="sysavec">حفظ المعرّف</button>
  </div>` : `
  <div class="card tight">
    <div class="kv"><span class="lbl">الحالة</span><b>${SYNC.token ? 'متصل ✓' : (last ? 'متزامن قبل كده' : 'مش متصل')}</b></div>
    <div class="kv"><span class="lbl">آخر مزامنة</span><b>${last ? esc(fmtDate(new Date(last))) + ' ' + new Date(last).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }) : 'لسه'}</b></div>
    <div class="rowbtns" style="margin-top:9px">
      <button class="btn sm" data-act="syncnow">اربط / زامن دلوقتي</button>
      <button class="btn btn-ghost sm" data-act="syncoff">افصل</button>
    </div>
    <div class="hint" style="margin-top:8px">الإذن محدود: التطبيق بيشوف الملف اللي عمله هو بس (${esc(SYNC.fileName)})، ومش بيوصل لباقي الدرايف.</div>
  </div>`}
  <div class="noteline">المزامنة بتشتغل بعد أول ربط لوحدها: أي إضافة أو تعديل بيترفع، وأي تغيير من جهاز تاني بينزل عندك.</div>
  <div class="warnline">لو حصل تعارض، التطبيق بيدمج العناصر بالمعرّف — مفيش حاجة بتتمسح.</div>`;
};

routes.after_sync = () => {};

const YACT = {
  sysavec() {
    const v = ($('#sy-cid') && $('#sy-cid').value.trim()) || '';
    if (!/\.apps\.googleusercontent\.com$/.test(v)) { toast('المعرّف لازم ينتهي بـ .apps.googleusercontent.com'); return; }
    DB.settings = DB.settings || {};
    DB.settings.oauthClientId = v;
    saveDB(true); toast('اتحفظ — دوس «اربط»'); route();
  },
  syncnow() {
    toast('بفتح إذن جوجل…');
    syncNow({ notify: true }).then(() => { toast('اتزامن ✓'); route(); })
      .catch(e => { toast('المزامنة: ' + (e.message || 'فشلت')); route(); });
  },
  syncoff() {
    SYNC.token = null; SYNC.expires = 0;
    DB.settings = DB.settings || {};
    DB.settings.lastSyncAt = 0;
    saveDB(true); toast('اتفصلت'); route();
  }
};
const _ACT_y = ACT;
ACT = function (act, d, el) {
  if (YACT[act]) return YACT[act](d, el);
  return _ACT_y(act, d, el);
};

/* END 20261231-1100 */
