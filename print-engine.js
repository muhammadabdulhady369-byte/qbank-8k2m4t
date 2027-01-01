/* ============================================================
   print-engine.js — محرك الطباعة الحقيقي لبنك الأسئلة
   ورقة A4 (210×297 / 297×210 مم) + pagination بالمليمتر:
   كل سؤال بلوك بيتقاس لوحده، بيتوزّع على صفحات A4، وممنوع
   أي سؤال يتقطع بين صفحتين. الهيدر والفوتر بيتكرروا على كل صفحة.
   نفس البلوكات المقاسة هي اللي بتطلع PDF — مفيش صورة مصغّرة.
   ============================================================ */
(function (global) {
  'use strict';
  if (global.PE) return;

  const MM_PX = 96 / 25.4;        // 1mm في CSS px
  const BORDER_MM = 2 / MM_PX;    // 2px border
  const PADX = 3, PADY = 2.5;     // padding الإطار بالمليمتر
  const CHROME = 2 * BORDER_MM + 2 * PADX;   // اللي بيتخصم من عرض الإطار

  /* ---------------- هندسة الصفحة (مليمتر) ---------------- */
  const ORI = {
    landscape: { w: 297, h: 210, mt: 9, mr: 9, mb: 7, ml: 9, gapHead: 3, gapFoot: 3, foot: 6, leftW: 112, colGap: 4 },
    portrait:  { w: 210, h: 297, mt: 9, mr: 9, mb: 7, ml: 9, gapHead: 3, gapFoot: 3, foot: 6, leftW: 0, colGap: 0 }
  };

  function geo(orient, headH) {
    const o = ORI[orient] || ORI.landscape;
    const innerW = o.w - o.ml - o.mr;
    const head = headH || 14;
    const bodyTop = o.mt + head + o.gapHead;
    const footTop = o.h - o.mb - o.foot;
    const bodyH = footTop - o.gapFoot - bodyTop;
    const two = orient === 'landscape';
    const leftW = two ? o.leftW : 0;
    const rightW = two ? innerW - leftW - o.colGap : innerW;
    return {
      orient: orient, w: o.w, h: o.h, mt: o.mt, ml: o.ml, mr: o.mr, mb: o.mb,
      innerW: innerW, head: head, headTop: o.mt, bodyTop: bodyTop, bodyH: bodyH,
      footTop: footTop, footH: o.foot, two: two,
      leftW: leftW, rightW: rightW, colGap: o.colGap,
      leftInner: leftW ? leftW - CHROME : 0,
      rightInner: rightW - CHROME,
      fullInner: innerW - CHROME
    };
  }

  /* ---------------- CSS ---------------- */
  const CSS = `
.pe{--pg:#1f7a44;--pgd:#14532d;--pr:#c0392b;--ink:#111;--soft:#444;
  font-family:'Cairo','Segoe UI',Tahoma,Arial,sans-serif;color:var(--ink);
  -webkit-text-size-adjust:100%;text-size-adjust:100%;
  font-variant-ligatures:none}
.pe *,.pe *::before,.pe *::after{box-sizing:border-box}

/* ---------- الصفحة ---------- */
.pe-page{position:relative;background:#fff;overflow:visible;direction:ltr;margin:0 auto;box-shadow:0 1px 6px rgba(0,0,0,.18)}
.pe-page[data-orient="landscape"]{width:297mm;height:210mm}
.pe-page[data-orient="portrait"]{width:210mm;height:297mm}

/* ---------- الهيدر ---------- */
.pe-mast{position:absolute;display:flex;align-items:center;justify-content:space-between;gap:4mm;
  border-bottom:3px double var(--pg);padding-bottom:1.4mm;overflow:hidden}
.pe-mast-l{display:flex;align-items:center;gap:2mm;min-width:0}
.pe-mono{width:8.6mm;height:8.6mm;border-radius:50%;background:var(--pg);color:#fff;display:flex;
  align-items:center;justify-content:center;font-weight:800;font-size:8.6pt;letter-spacing:.4px;flex:0 0 auto}
.pe-mb{display:flex;flex-direction:column;line-height:1.18;min-width:0}
.pe-mb b{font-size:9pt;color:var(--pg);white-space:nowrap}
.pe-mb i{font-style:normal;font-size:7.4pt;font-weight:800;color:var(--pr);white-space:nowrap}
.pe-mast-c{text-align:center;flex:1 1 auto;min-width:0}
.pe-mast-c b{display:block;font-size:11.5pt;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pe-mast-c i{display:block;font-style:normal;font-size:7.4pt;font-weight:700;color:var(--soft);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pe-mast-r{display:flex;gap:1.4mm;flex:0 0 auto}
.pe-chip{border:1px solid var(--pg);color:var(--pg);border-radius:999px;padding:0 2mm;font-size:7pt;font-weight:800;white-space:nowrap;line-height:1.6}

/* هيدر النموذج القديم (كلاسيك) */
.pe-head2{position:absolute;overflow:hidden}
.pe-h2top{display:flex;align-items:center;justify-content:space-between;gap:3mm}
.pe-h2l{font-weight:800;font-size:9pt;color:var(--pg);line-height:1.2}
.pe-h2l span{display:block;font-weight:600;color:var(--soft);font-size:7.6pt}
.pe-h2mark{width:8.6mm;height:8.6mm;border:1.5px solid #a9843c;border-radius:1.6mm;display:flex;flex-direction:column;
  align-items:center;justify-content:center;line-height:1;color:var(--pg)}
.pe-h2mark .inf{font-size:6.5pt;color:#b08a3c}
.pe-h2mark .ma{font-size:8pt;font-weight:800}
.pe-h2r{text-align:right;font-size:7.6pt;font-weight:800;color:var(--soft);line-height:1.4;direction:rtl}
.pe-h2t{text-align:center;font-size:12pt;font-weight:800;color:#16382f;margin:1mm 0 0}
.pe-h2s{text-align:center;font-size:7.6pt;color:var(--soft);margin-bottom:1mm}
.pe-h2meta{display:grid;grid-template-columns:1fr 1fr;gap:.4mm 6mm;font-size:8pt;margin-top:1mm}
.pe-h2meta i{font-style:normal;color:var(--soft)}

/* ---------- الجسم ---------- */
.pe-body{position:absolute;display:flex;align-items:stretch;gap:0}
.pe-frame{border:2px solid var(--pg);border-radius:1.4mm;padding:${PADY}mm ${PADX}mm;height:100%;
  overflow:visible;font-size:9pt;line-height:1.45;min-width:0}
.pe-frame-q{flex:1 1 auto}
.pe-frame-left{display:flex;flex-direction:column;flex:0 0 auto}

/* ---------- شريط القسم ---------- */
.pe-band{background:var(--pg);border:1px solid var(--pgd);color:#fff;border-radius:.8mm;font-weight:800;
  padding:.9mm 2.4mm;margin:0 0 2mm;font-size:9pt;line-height:1.4}
.pe-band-sep{margin-top:2.6mm}

/* ---------- جدول التسميع ---------- */
.pe-vtab{width:100%;border-collapse:collapse;margin:0 0 1.6mm;table-layout:fixed}
.pe-vtab td{border:1px solid var(--pg);padding:.8mm 1.3mm;vertical-align:middle;font-size:8pt;line-height:1.25;
  overflow-wrap:break-word;word-break:normal;height:6.2mm}
.pe-vtab .ve{font-weight:800;width:26%}
.pe-vtab .vd{width:25%}
.pe-vtab .va{font-weight:800;direction:rtl;text-align:right;width:24%}
.pe-vtab .dots{display:block;border-bottom:1px dotted #777;height:3mm}
.pe-vtab .ans{display:block;font-weight:700}

/* ---------- السؤال ---------- */
.pe-q{display:flex;gap:1.6mm;margin:0 0 1.6mm;break-inside:avoid;page-break-inside:avoid}
.pe-q .pe-n{flex:0 0 auto;font-weight:800;min-width:4.6mm}
.pe-q .pe-qb{flex:1 1 auto;min-width:0}
.pe-q .t{display:block;line-height:1.45;overflow-wrap:break-word}
.pe-q .t.ar{direction:rtl;text-align:right}
.pe-q .t.ans{font-weight:700;color:#14532d}
.pe-opts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.2mm 4mm;margin:.7mm 0 0;
  direction:ltr;font-size:8.2pt}
.pe-opts.one{grid-template-columns:1fr}
.pe-opts span{line-height:1.35;overflow-wrap:break-word;white-space:normal}
.pe-opts b{color:var(--pr);font-weight:800;margin-inline-end:.6mm}
.pe-ln{border-bottom:1px dotted #666;height:4.2mm;margin:1mm 0}
.pe-pbox{border:1px solid var(--pg);border-radius:1.2mm;padding:1.6mm 2.2mm;margin:0 0 2mm;
  background:#f6fbf7;line-height:1.5}
.pe-sub{display:flex;gap:1.6mm;margin:1.4mm 0}
.pe-sub .n{flex:0 0 auto;font-weight:800}
.pe-sub .qb{flex:1 1 auto;min-width:0}
.pe-dlg{margin:1.4mm 0;line-height:1.5}
.pe-sign{border:2px solid var(--pg);border-radius:2mm;padding:1.2mm 2.2mm;margin-top:auto;
  direction:rtl;text-align:right;font-weight:800;font-size:8.4pt;line-height:1.9}
.pe-note{color:var(--pr);font-weight:700;font-size:8.4pt;padding:.6mm 0;margin:0 0 1.6mm}

/* ---------- الفوتر ---------- */
.pe-foot{position:absolute;display:flex;justify-content:space-between;align-items:center;
  border-top:3px double var(--pg);padding-top:.7mm;font-weight:800;font-size:7.2pt;color:var(--pg);overflow:hidden}
.pe-foot .fc{color:#111}
.pe-foot span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}

/* ---------- المعاينة (على الشاشة) ---------- */
.pe-doc{display:flex;flex-direction:column;align-items:center;gap:10px;direction:ltr;text-align:left}
.pe-slot{overflow:hidden;flex:0 0 auto;direction:ltr;text-align:left}
.pe-slot>div{transform-origin:top left;direction:ltr}
.pe-measure{position:absolute;left:-20000px;top:0;height:auto;visibility:hidden;pointer-events:none}

/* ---------- الطباعة ---------- */
@media print{
  .pe-page{box-shadow:none!important;margin:0!important;break-inside:avoid;page-break-inside:avoid}
  .pe-doc{display:block!important;gap:0!important}
  .pe-slot{width:auto!important;height:auto!important;overflow:visible!important;
    break-after:page;page-break-after:always}
  .pe-doc>.pe-slot:last-child{break-after:auto!important;page-break-after:auto!important}
  .pe-slot>div{transform:none!important;width:auto!important;height:auto!important}
}
`;

  function injectCSS() {
    if (document.getElementById('pe-css')) return;
    const s = document.createElement('style');
    s.id = 'pe-css';
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  /* ---------------- قياس px→mm ---------------- */
  let PXMM = MM_PX;
  function calibrate(host) {
    const d = document.createElement('div');
    d.style.cssText = 'width:100mm;height:100mm;position:absolute;left:0;top:0;visibility:hidden';
    host.appendChild(d);
    const h = d.getBoundingClientRect().height;
    if (h > 0) PXMM = h / 100;
    d.remove();
  }

  /* ---------------- قياس البلوكات ---------------- */
  /* block: {k:'band'|'q'|'row'|'sign'|'note'|'block', html, cells, keepNext} */
  function measure(blocks, frameW, orient) {
    const out = new Array(blocks.length);
    const key = frameW.toFixed(2);
    const todo = [];
    blocks.forEach(function (b, i) {
      if (b._h && b._h[key] != null) { out[i] = b._h[key]; return; }
      todo.push(i);
    });
    if (!todo.length) return out;

    const host = document.createElement('div');
    host.className = 'pe pe-frame';
    host.setAttribute('data-orient', orient);
    host.style.cssText = 'position:absolute;left:-20000px;top:0;width:' + frameW + 'mm;height:auto;' +
      'visibility:hidden;pointer-events:none;overflow:visible;';
    document.body.appendChild(host);
    calibrate(host);

    const els = {};
    let table = null;
    todo.forEach(function (i) {
      const b = blocks[i];
      if (b.k === 'row') {
        if (!table) {
          table = document.createElement('table');
          table.className = 'pe-vtab';
          const tb = document.createElement('tbody');
          table.appendChild(tb);
          host.appendChild(table);
        }
        const tr = document.createElement('tr');
        tr.innerHTML = b.cells;
        table.tBodies[0].appendChild(tr);
        els[i] = tr;
      } else {
        const w = document.createElement('div');
        w.style.cssText = 'display:flow-root';
        w.innerHTML = b.html;
        host.appendChild(w);
        els[i] = w;
      }
    });

    todo.forEach(function (i) {
      const h = els[i].getBoundingClientRect().height / PXMM;
      out[i] = h;
      (blocks[i]._h = blocks[i]._h || {})[key] = h;
    });
    host.remove();
    return out;
  }

  /* ---------------- توزيع البلوكات على صفحات ---------------- */
  function pack(flow, hs, H) {
    const pages = [];
    let i = 0, k = 0;
    while (i < flow.length) {
      const Hk = typeof H === 'function' ? H(k) : H;
      const page = [];
      let used = 0;
      while (i < flow.length) {
        const b = flow[i];
        let need = hs[i];
        if (b.keepNext && i + 1 < flow.length) need += hs[i + 1];
        if (page.length && used + need > Hk) break;
        if (page.length && used + hs[i] > Hk) break;
        page.push(b);
        used += hs[i];
        i++;
      }
      if (!page.length) { page.push(flow[i]); i++; }
      pages.push(page);
      k++;
    }
    return pages;
  }

  const CONT_SEP = 3;   // مساحة إضافية لشريط «تابع» بالمليمتر

  function contBand(label) {
    return { k: 'band', html: '<div class="pe-band">' + label + ' (تابع)</div>' };
  }

  /* ---------------- بناء الصفحات ---------------- */
  function layout(doc) {
    const orient = doc.orient === 'portrait' ? 'portrait' : 'landscape';
    const g = geo(orient, doc.headH);
    const left = (doc.left || []).slice();
    let right = (doc.right || []).slice();

    let leftPages = [], rightPages = [];

    // ورقة تسميع بس: عمود واحد بعرض الصفحة
    if (!right.length && left.length) { right = left.slice(); left.length = 0; }

    if (g.two && left.length) {
      // احتياطي لمربع التوقيع في آخر صفحة من عمود التسميع
      const sign = left.filter(function (b) { return b.k === 'sign'; })[0];
      let hs = measure(left, g.leftInner, orient);
      let reserve = 0;
      if (sign) reserve = hs[left.indexOf(sign)] + 2;
      // شريط «تابع» لو كلمة التسميع كملت صفحة تانية
      const bandH = left.reduce(function (a, b, i) { return b.k === 'band' ? Math.max(a, hs[i]) : a; }, 0) + CONT_SEP;
      leftPages = pack(left, hs, function (k) {
        return Math.max(45, g.bodyH - reserve - (k > 0 ? bandH : 0));
      });
      // لو الاتنين على صفحة واحدة ومفيش داعي للاحتياطي، رجّع المساحة
      if (leftPages.length === 1) {
        const tot = hs.reduce(function (a, b) { return a + b; }, 0);
        if (tot <= g.bodyH) leftPages = [left];
      }
      // شريط تسميع «تابع» على الصفحات اللي بعد الأولى
      leftPages = leftPages.map(function (pg, k) {
        if (k > 0 && pg[0] && pg[0].k === 'row') {
          const lbl = (left.filter(function (b) { return b.k === 'band'; })[0] || {}).label || '1- Check your vocab';
          return [contBand(lbl)].concat(pg);
        }
        return pg;
      });
    } else if (!g.two && left.length) {
      // طولي: عمود واحد، التسميع فوق والأسئلة تحته
      right.unshift.apply(right, left);
    }

    if (right.length) {
      const cache = {};
      const at = function (w) {
        const k = w.toFixed(2);
        if (!cache[k]) cache[k] = measure(right, w, orient);
        return cache[k];
      };
      let i = 0, k = 0;
      while (i < right.length) {
        const two = g.two && k < leftPages.length;
        const hs = at(two ? g.rightInner : g.fullInner);
        const bandH = right.reduce(function (a, b, j) { return b.k === 'band' ? Math.max(a, hs[j]) : a; }, 0) + CONT_SEP;
        const H = g.bodyH - (k > 0 ? bandH : 0);
        const page = [];
        let used = 0;
        while (i < right.length) {
          const b = right[i];
          let need = hs[i];
          if (b.keepNext && i + 1 < right.length) need += hs[i + 1];
          if (page.length && used + need > H) break;
          if (page.length && used + hs[i] > H) break;
          page.push(b);
          used += hs[i];
          i++;
        }
        if (!page.length) { page.push(right[i]); i++; }
        // لو الصفحة بدأت في نص قسم، حط شريط «تابع»
        if (k > 0 && page[0] && page[0].k === 'q' && page[0].band) page.unshift(contBand(page[0].band));
        rightPages.push(page);
        k++;
      }
    }

    const n = Math.max(leftPages.length, rightPages.length, 1);
    const pages = [];
    for (let p = 0; p < n; p++) {
      pages.push({ left: leftPages[p] || null, right: rightPages[p] || null });
    }
    return { g: g, pages: pages, orient: orient };
  }

  function blocksHTML(blocks) {
    if (!blocks || !blocks.length) return '';
    let out = '', rows = [];
    const flush = function () {
      if (rows.length) { out += '<table class="pe-vtab"><tbody>' + rows.join('') + '</tbody></table>'; rows = []; }
    };
    blocks.forEach(function (b) {
      if (b.k === 'row') { rows.push('<tr>' + b.cells + '</tr>'); return; }
      flush();
      out += b.html;
    });
    flush();
    return out;
  }

  function pageHTML(g, page, doc, no, total) {
    const two = g.two && page.left;
    const leftHTML = two ? blocksHTML(page.left) : '';
    const rightHTML = blocksHTML(page.right);
    const body = two
      ? '<div class="pe-frame pe-frame-left" style="width:' + g.leftW + 'mm">' + leftHTML + '</div>' +
        '<div class="pe-frame pe-frame-q" style="width:' + g.rightW + 'mm;margin-left:' + g.colGap + 'mm">' + rightHTML + '</div>'
      : '<div class="pe-frame pe-frame-q" style="width:' + g.innerW + 'mm">' + rightHTML + '</div>';
    const pn = total > 1 ? (no + '/' + total) : '';
    const foot = String(doc.foot || '').replace(/\s*·\s*\{pn\}/, pn ? ' · ' + pn : '').replace('{pn}', pn);
    return '<div class="pe-page" data-orient="' + g.orient + '">' +
      '<div class="pe-mast" style="left:' + g.ml + 'mm;top:' + g.mt + 'mm;width:' + g.innerW + 'mm;height:' + g.head + 'mm">' +
      (doc.head || '') + '</div>' +
      '<div class="pe-body" style="left:' + g.ml + 'mm;top:' + g.bodyTop + 'mm;width:' + g.innerW + 'mm;height:' + g.bodyH + 'mm">' +
      body + '</div>' +
      '<div class="pe-foot" style="left:' + g.ml + 'mm;top:' + g.footTop + 'mm;width:' + g.innerW + 'mm;height:' + g.footH + 'mm">' +
      foot + '</div>' +
      '</div>';
  }

  /* ---------------- المقياس على الشاشة ---------------- */
  function fit(docEl) {
    const pages = Array.prototype.slice.call(docEl.querySelectorAll('.pe-page'));
    if (!pages.length) return;
    const first = pages[0];
    const pw = first.offsetWidth, ph = first.offsetHeight;
    if (!pw || !ph) return;
    const wrap = docEl.closest('.paperwrap') || docEl.parentElement || document.body;
    const avail = Math.max(200, (wrap.clientWidth || document.documentElement.clientWidth) - 22);
    const mode = docEl.getAttribute('data-zoom') || 'fit';
    let s = mode === 'fit' ? Math.min(1, avail / pw) : (mode === '2' ? 2 : 1);
    if (!isFinite(s) || s <= 0) s = 1;
    Array.prototype.forEach.call(docEl.querySelectorAll('.pe-slot'), function (slot) {
      slot.style.width = (pw * s) + 'px';
      slot.style.height = (ph * s) + 'px';
      const inner = slot.firstElementChild;
      if (inner) inner.style.transform = 'scale(' + s + ')';
    });
    docEl.setAttribute('data-scale', s.toFixed(4));
  }

  function fitAll() {
    Array.prototype.forEach.call(document.querySelectorAll('.pe-doc'), fit);
  }

  /* ---------------- التركيب في الصفحة ---------------- */
  function render(el, doc) {
    injectCSS();
    const L = layout(doc);
    let html = '';
    for (let i = 0; i < L.pages.length; i++) {
      html += '<div class="pe-slot"><div>' + pageHTML(L.g, L.pages[i], doc, i + 1, L.pages.length) + '</div></div>';
    }
    el.setAttribute('data-orient', L.orient);
    el.innerHTML = html;
    el.__pe = { doc: doc, geo: L.g, count: L.pages.length };
    fit(el);
    return L;
  }

  /* ---------------- PDF ---------------- */
  function loadScript(src) {
    return new Promise(function (res, rej) {
      const s = document.createElement('script');
      s.src = src;
      s.onload = function () { res(); };
      s.onerror = function () { rej(new Error('load ' + src)); };
      document.head.appendChild(s);
    });
  }

  async function ensureLibs() {
    if (!global.html2canvas) {
      try { await loadScript('vendor/html2canvas.min.js'); }
      catch (e) { await loadScript('https://unpkg.com/html2canvas@1.4.1/dist/html2canvas.min.js'); }
    }
    if (!global.jspdf || !global.jspdf.jsPDF) {
      try { await loadScript('vendor/jspdf.umd.min.js'); }
      catch (e) { await loadScript('https://unpkg.com/jspdf@2.5.1/dist/jspdf.umd.min.js'); }
    }
    if (!global.html2canvas || !global.jspdf) throw new Error('libs');
  }

  function raf() { return new Promise(function (r) { requestAnimationFrame(function () { setTimeout(r, 0); }); }); }

  async function buildPdf(el, onStep) {
    await ensureLibs();
    injectCSS();
    const pages = Array.prototype.slice.call(el.querySelectorAll('.pe-page'));
    if (!pages.length) throw new Error('no pages');
    const orient = el.getAttribute('data-orient') === 'portrait' ? 'portrait' : 'landscape';
    const g = geo(orient, 0);
    const jsPDF = global.jspdf.jsPDF;
    const pdf = new jsPDF({ orientation: orient, unit: 'mm', format: 'a4', compress: true });

    const host = document.createElement('div');
    host.className = 'pe';
    host.style.cssText = 'position:fixed;left:-30000px;top:0;background:#fff;z-index:-1;';
    document.body.appendChild(host);

    // دقة الرسم: ٢.٥× (≈٢٤٠ dpi) للورق القليل، ٢× للورق الكثير (ذاكرة الموبايل)
    const scale = pages.length > 5 ? 2 : 2.5;
    try {
      for (let i = 0; i < pages.length; i++) {
        if (onStep) onStep(i + 1, pages.length);
        host.innerHTML = '';
        const clone = pages[i].cloneNode(true);
        clone.style.transform = 'none';
        clone.style.margin = '0';
        clone.style.boxShadow = 'none';
        host.appendChild(clone);
        await raf();
        const canvas = await global.html2canvas(clone, {
          scale: scale, backgroundColor: '#ffffff', useCORS: true, logging: false,
          width: clone.offsetWidth, height: clone.offsetHeight, windowWidth: Math.max(1200, clone.offsetWidth)
        });
        if (i) pdf.addPage('a4', orient);
        pdf.addImage(canvas.toDataURL('image/jpeg', 0.93), 'JPEG', 0, 0, g.w, g.h, undefined, 'FAST');
        canvas.width = canvas.height = 0;
      }
    } finally {
      host.remove();
    }
    return pdf;
  }

  async function exportPdf(el, filename, onStep) {
    const pdf = await buildPdf(el, onStep);
    pdf.save(filename);
    return pdf;
  }

  global.PE = {
    geo: geo, layout: layout, render: render, fit: fit, fitAll: fitAll,
    buildPdf: buildPdf, exportPdf: exportPdf, injectCSS: injectCSS, measure: measure
  };
  if (typeof document !== 'undefined') {
    if (document.readyState !== 'loading') injectCSS();
    else document.addEventListener('DOMContentLoaded', injectCSS);
    window.addEventListener('resize', function () { fitAll(); });
    window.addEventListener('orientationchange', function () { setTimeout(fitAll, 200); });
  }
})(typeof window !== 'undefined' ? window : globalThis);
