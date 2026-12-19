// Screen language for the quoter (Velada, 19 dic 2026, Melanie). Spanish is the page's own text and the default.
// English swaps each text on screen for its line in i18n-en.js (VELADA_EN) and swaps it back for Spanish. It never
// touches field values, saved quotes, prices or the documents; the client proposal preview keeps the PDF's Spanish.
// Texts the list doesn't have stay in Spanish. The choice is kept per device (localStorage "cz_lang").
(function () {
  const EN = window.VELADA_EN || {};
  const KEY = "cz_lang";
  let lang = (() => { try { return localStorage.getItem(KEY) === "en" ? "en" : "es"; } catch (e) { return "es"; } })();

  // Numbers (prices, counts, times) are swapped for {n} to find the line, then put back in the same order.
  const NUM = /\$?\d[\d,]*(?:\.\d+)?/g;
  const MES = { ene: "Jan", feb: "Feb", mar: "Mar", abr: "Apr", may: "May", jun: "Jun", jul: "Jul", ago: "Aug", sep: "Sep", oct: "Oct", nov: "Nov", dic: "Dec" };
  const MESL = { enero: "January", febrero: "February", marzo: "March", abril: "April", mayo: "May", junio: "June", julio: "July", agosto: "August", septiembre: "September", octubre: "October", noviembre: "November", diciembre: "December" };
  const DIA = { Lun: "Mon", Mar: "Tue", "Mié": "Wed", Jue: "Thu", Vie: "Fri", "Sáb": "Sat", Dom: "Sun" };
  const DIAL = { lunes: "Monday", martes: "Tuesday", "miércoles": "Wednesday", jueves: "Thursday", viernes: "Friday", "sábado": "Saturday", domingo: "Sunday" };
  const mesRe = "(ene|feb|mar|abr|may|jun|jul|ago|sep|oct|nov|dic)";
  // Texts that carry a date or a person's name, which a fixed line can't hold.
  const RULES = [
    [new RegExp(`^(Lun|Mar|Mié|Jue|Vie|Sáb|Dom) (\\d+) ${mesRe}(?: (\\d{4}))?$`), (m, d, n, mo, y) => `${DIA[d]} ${MES[mo]} ${n}${y ? ", " + y : ""}`],
    [/^(lunes|martes|miércoles|jueves|viernes|sábado|domingo) (\d+) de ([a-z]+)(?: de (\d{4}))?$/i, (m, d, n, mo, y) => MESL[mo.toLowerCase()] ? `${DIAL[d.toLowerCase()]}, ${MESL[mo.toLowerCase()]} ${n}${y ? ", " + y : ""}` : null],
    [new RegExp(`^(\\d+) ${mesRe}$`), (m, n, mo) => `${MES[mo]} ${n}`],
    [new RegExp(`^editada (\\d+) ${mesRe} (.+)$`), (m, n, mo, t) => `edited ${MES[mo]} ${n} ${t}`],
    [/^prepara (.+)$/, (m, w) => `prepared by ${w}`],
    [/^Creada por (.+)$/, (m, w) => `Created by ${w}`],
    [/^lo pidió (.+)$/, (m, w) => `requested by ${w}`],
    [/^(.+) tiene abierta esta cotización en otro dispositivo\.$/, (m, w) => `${w} has this quote open on another device.`],
    [/^(.+) guardó cambios en esta cotización a las (.+)\.$/, (m, w, t) => `${w} saved changes to this quote at ${t}.`],
  ];

  function one(c) {
    const nums = [], key = c.replace(NUM, x => { nums.push(x); return "{n}"; });
    if (Object.prototype.hasOwnProperty.call(EN, key)) { let i = 0; return EN[key].replace(/\{n\}/g, () => nums[i++] ?? ""); }
    for (const [re, f] of RULES) { const m = c.match(re); if (m) { const r = f(...m); if (r != null) return r; } }
    return null;
  }
  // "Draft · Served dinner y Cóctel": pieces joined by " · " or " y " are looked up one by one; names stay as typed.
  function andParts(c) {
    if (!c.includes(" y ")) return null;
    const o = c.split(" y ").map(one);
    return o.every(x => x != null) ? o.join(" and ") : null;
  }
  function parts(c) {
    if (!c.includes(" · ")) return andParts(c);
    let hit = false;
    const o = c.split(" · ").map(p => { const t = one(p) ?? andParts(p); if (t != null) { hit = true; return t; } return p; });
    return hit ? o.join(" · ") : null;
  }
  function trLine(s) {
    const core = s.trim().replace(/\s+/g, " ");
    if (!core || !/[A-Za-zÁÉÍÓÚáéíóúñÑ]/.test(core)) return s;
    const out = one(core) ?? parts(core);
    return out == null ? s : s.match(/^\s*/)[0] + out + s.match(/\s*$/)[0];
  }
  const tr = s => String(s).includes("\n") ? String(s).split("\n").map(trLine).join("\n") : trLine(String(s));

  // Every text node and label attribute remembers its Spanish, so switching back restores it exactly.
  const SKIP = "script,style,textarea,[data-noi18n],[contenteditable]";
  const ATTRS = ["placeholder", "title", "aria-label", "data-c"];   // data-c: chip labels drawn by CSS on the computer
  const TXT = new WeakMap(), ATT = new WeakMap();
  function doText(n) {
    const p = n.parentElement; if (!p || p.closest(SKIP)) return;
    const rec = TXT.get(n), cur = n.data;
    let es;
    if (rec && cur === rec.en) es = rec.es; else if (rec && cur === rec.es) es = rec.es; else es = cur;   // the page may have rewritten it
    const en = lang === "en" ? tr(es) : null;
    TXT.set(n, { es, en });
    if (p.tagName === "OPTION") {
      // Many options have no value attribute, so their value IS their label. Pin the Spanish as the value, so prices,
      // saved quotes and lookups never see the English. Code that looks options up by label reads data-es.
      if (!p.hasAttribute("value") || p.dataset.i18nv === "1") { const sel = p.parentElement && p.parentElement.closest("select"), was = sel ? sel.selectedIndex : -1; p.setAttribute("value", es); p.dataset.i18nv = "1"; if (sel && sel.selectedIndex !== was) sel.selectedIndex = was; }
      p.dataset.es = es;
    }
    const want = lang === "en" ? en : es;
    if (cur !== want) n.data = want;
  }
  function doAttrs(el) {
    let m = ATT.get(el); if (!m) { m = {}; ATT.set(el, m); }
    for (const a of ATTRS) {
      if (!el.hasAttribute(a)) continue;
      const cur = el.getAttribute(a), rec = m[a];
      const es = rec && (cur === rec.en || cur === rec.es) ? rec.es : cur;
      const en = lang === "en" ? tr(es) : null;
      m[a] = { es, en };
      const want = lang === "en" ? en : es;
      if (cur !== want) el.setAttribute(a, want);
    }
  }
  function walk(n) {
    if (n.nodeType === 3) return doText(n);
    if (n.nodeType !== 1 || n.matches(SKIP)) return;
    doAttrs(n);
    for (let c = n.firstChild; c; c = c.nextSibling) walk(c);
  }

  new MutationObserver(ms => {
    for (const m of ms) {
      if (m.type === "characterData") doText(m.target);
      else if (m.type === "attributes") { if (m.target.closest && !m.target.closest(SKIP)) doAttrs(m.target); }
      else m.addedNodes.forEach(walk);
    }
  }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });

  // Pop-up questions and notices follow the screen language too.
  const C = window.confirm.bind(window), A = window.alert.bind(window), Pr = window.prompt.bind(window);
  window.confirm = m => C(lang === "en" ? tr(m) : m);
  window.alert = m => A(lang === "en" ? tr(m) : m);
  window.prompt = (m, d) => Pr(lang === "en" ? tr(m) : m, d);

  const TITLE = document.title;
  function apply() {
    document.documentElement.lang = lang;
    document.title = lang === "en" ? tr(TITLE) : TITLE;
    walk(document.body);
    const b = document.getElementById("lang_b");
    if (b) b.innerHTML = lang === "en" ? "<b>Language · Idioma</b><span>English · cambiar a español</span>" : "<b>Idioma · Language</b><span>Español · switch to English</span>";
  }
  window.VELADA_LANG = {
    get: () => lang,
    set(l) { lang = l === "en" ? "en" : "es"; try { localStorage.setItem(KEY, lang); } catch (e) {} apply(); },
    toggle() { this.set(lang === "en" ? "es" : "en"); },
    tr,
  };
  apply();
})();
