// Page wiring. All the real logic lives in core.js and letters.js, which have tests.

(function () {
  "use strict";

  const G = globalThis.GiftLetter;
  const $ = (id) => document.getElementById(id);

  const ORG_KEY = "giftletter.org";
  const state = { gifts: [], issues: [], loaded: false, isSample: false, missing: [] };

  function el(tag, attrs, ...kids) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (k === "class") node.className = v;
      else node.setAttribute(k, v);
    }
    for (const kid of kids) node.append(kid);
    return node;
  }

  // ---------- reading the form ----------

  function readOrg() {
    return {
      name: $("org-name").value.trim(),
      ein: $("org-ein").value.trim(),
      address: $("org-address").value,
      signer: $("org-signer").value.trim(),
      title: $("org-title").value.trim(),
    };
  }

  function readOptions() {
    const year = parseInt($("opt-year").value, 10);
    const letterDate = G.parseDate($("opt-date").value) || G.todayParts();
    return {
      year: Number.isFinite(year) ? year : G.todayParts().y,
      letterDate,
      language: $("opt-lang").value,
      mode: $("opt-mode").value,
      includeSmall: $("opt-small").checked,
    };
  }

  function setStatus(text, bad) {
    const s = $("status");
    s.textContent = text;
    s.classList.toggle("bad", !!bad);
  }

  // ---------- remembering organization details (never gifts) ----------

  function saveOrg() {
    try {
      if ($("opt-remember").checked) localStorage.setItem(ORG_KEY, JSON.stringify(readOrg()));
      else localStorage.removeItem(ORG_KEY);
    } catch (e) {
      /* storage can be blocked, and the tool works without it */
    }
  }

  function loadOrg() {
    try {
      const raw = localStorage.getItem(ORG_KEY);
      if (!raw) return;
      const o = JSON.parse(raw);
      $("org-name").value = o.name || "";
      $("org-ein").value = o.ein || "";
      $("org-address").value = o.address || "";
      $("org-signer").value = o.signer || "";
      $("org-title").value = o.title || "";
      $("opt-remember").checked = true;
    } catch (e) {
      /* ignore a bad saved value */
    }
  }

  // ---------- drawing letters ----------

  function letterNode(letter, org, opts) {
    const wrap = el("article", { class: "letter" });
    if (state.isSample) wrap.append(el("span", { class: "sample-mark" }, "SAMPLE DATA"));
    const langs = G.languagesFor(letter, opts.language);
    langs.forEach((lang, i) => {
      if (i > 0) wrap.append(el("hr", { class: "lang-break" }));
      const m = G.buildLetterModel(letter, org, lang, opts.letterDate, opts.mode);
      const head = el("div", { class: "block" });
      m.header.forEach((line, n) => head.append(el("p", n === 0 ? { class: "org" } : {}, line)));
      const lines = (arr) => {
        const b = el("div", { class: "block" });
        arr.forEach((l) => b.append(el("p", {}, l)));
        return b;
      };
      const thead = el("tr", {}, ...m.columns.map((c) => el("th", { scope: "col" }, c)));
      const tbody = m.rows.map((r) =>
        el("tr", {}, el("td", {}, r.date), el("td", {}, r.gift), el("td", {}, ...r.statement.map((s) => el("p", {}, s))))
      );
      const part = el("div", { lang });
      part.append(
        head,
        lines([m.dateLine]),
        lines(m.recipient),
        el("p", {}, m.salutation),
        ...m.paragraphs.map((p) => el("p", {}, p)),
        el("table", {}, el("thead", {}, thead), el("tbody", {}, ...tbody)),
        ...m.notes.map((n) => el("p", {}, n)),
        el("p", {}, m.closing),
        (() => {
          const sig = el("div", { class: "sig" });
          sig.append(el("p", {}, " "));
          m.signer.forEach((s) => sig.append(el("p", {}, s)));
          return sig;
        })()
      );
      wrap.append(part);
    });
    return wrap;
  }

  function currentLetters() {
    const opts = readOptions();
    const letters = G.buildLetters(state.gifts, opts);
    const org = readOrg();
    if (!org.name) org.name = "[Organization name]";
    return { letters, org, opts };
  }

  function render() {
    const section = $("letters-section");
    const problems = $("problems");

    if (!state.loaded) {
      section.hidden = true;
      problems.hidden = true;
      return;
    }

    // problem table
    const body = $("problems-body");
    body.replaceChildren();
    for (const i of state.issues) {
      body.append(
        el("tr", {}, el("td", {}, String(i.line)), el("td", {}, el("span", { class: "tag-" + i.level }, i.level)), el("td", {}, i.message))
      );
    }
    problems.hidden = state.issues.length === 0;

    if (state.missing.length) {
      section.hidden = true;
      return;
    }

    const { letters, org, opts } = currentLetters();
    section.hidden = false;

    const required = letters.filter((l) => l.required).length;
    const parts = [letters.length + (letters.length === 1 ? " letter" : " letters") + " for " + opts.year + ".", required + " required by the IRS rule for gifts of $250 or more."];
    const disclosures = letters.reduce((n, l) => n + l.gifts.filter((g) => g.needsDisclosure).length, 0);
    if (disclosures) {
      parts.push(
        disclosures + (disclosures === 1 ? " gift was" : " gifts were") + " over $75 and came with goods or services. The IRS wants a written disclosure when you receive a payment like that, so send those letters when the gift arrives, one per gift."
      );
    }
    if (!readOrg().name) parts.push("Add your organization name above before you print.");
    if (state.gifts.length && letters.length === 0) parts.push("No gifts fall in " + opts.year + ". Check the tax year.");
    $("letters-summary").textContent = parts.join(" ");

    const listBody = $("letter-list-body");
    listBody.replaceChildren();
    for (const l of letters) {
      listBody.append(
        el(
          "tr",
          {},
          el("td", {}, l.donor),
          el("td", { class: "num-col" }, String(l.gifts.length)),
          el("td", { class: "num-col" }, l.totalCashCents > 0 ? G.formatMoney(l.totalCashCents) : "noncash only"),
          el("td", {}, el("span", { class: l.required ? "tag-yes" : "tag-no" }, l.required ? "yes" : "thank-you only"))
        )
      );
    }

    const preview = $("preview");
    preview.replaceChildren(...letters.map((l) => letterNode(l, org, opts)));
    for (const id of ["btn-print", "btn-text", "btn-log"]) $(id).disabled = letters.length === 0;
    $("btn-issues").disabled = state.issues.length === 0;
  }

  // ---------- loading gifts ----------

  function ingest(text, label) {
    const r = G.readGifts(text);
    state.loaded = true;
    state.gifts = r.gifts;
    state.issues = r.issues;
    state.missing = r.missingColumns;
    if (r.missingColumns.length) {
      setStatus("The file is missing these columns: " + r.missingColumns.join(", ") + ". Use Download CSV template to see the layout.", true);
    } else {
      const errors = r.issues.filter((i) => i.level === "error").length;
      const warns = r.issues.length - errors;
      let msg = "Read " + r.gifts.length + " of " + r.rowCount + " rows from " + label + ".";
      if (errors) msg += " " + errors + (errors === 1 ? " row was" : " rows were") + " left out because of errors.";
      if (warns) msg += " " + warns + (warns === 1 ? " warning." : " warnings.");
      setStatus(msg, errors > 0);
      // Point the tax year at the data when it clearly belongs to another year.
      const years = [...new Set(r.gifts.map((g) => g.date.y))].sort();
      const chosen = readOptions().year;
      if (years.length && !years.includes(chosen)) $("opt-year").value = String(years[years.length - 1]);
    }
    render();
  }

  async function decodeFile(file) {
    const buf = await file.arrayBuffer();
    let text = new TextDecoder("utf-8").decode(buf);
    // Excel on Windows often saves CSV as Windows-1252, which breaks accents when read as UTF-8.
    if (text.includes("�")) text = new TextDecoder("windows-1252").decode(buf);
    return text;
  }

  // ---------- downloads ----------

  function download(name, mime, content) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = el("a", { href: url, download: name });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  function csvDownload(name, rows) {
    download(name, "text/csv;charset=utf-8", "﻿" + G.toCSV(rows));
  }

  function lettersAsText() {
    const { letters, org, opts } = currentLetters();
    return letters
      .map((l) =>
        G.languagesFor(l, opts.language)
          .map((lang) => G.modelToText(G.buildLetterModel(l, org, lang, opts.letterDate, opts.mode)))
          .join("\n\n----------\n\n")
      )
      .join("\n\n==========\n\n");
  }

  // ---------- events ----------

  function init() {
    const now = G.todayParts();
    $("opt-year").value = String(now.m <= 4 ? now.y - 1 : now.y);
    $("opt-date").value = G.isoDate(now);
    loadOrg();

    $("file").addEventListener("change", async (e) => {
      const f = e.target.files[0];
      if (!f) return;
      state.isSample = false;
      ingest(await decodeFile(f), f.name);
      e.target.value = "";
    });

    $("btn-sample").addEventListener("click", () => {
      state.isSample = true;
      $("org-name").value = G.SAMPLE_ORG.name;
      $("org-ein").value = G.SAMPLE_ORG.ein;
      $("org-address").value = G.SAMPLE_ORG.address;
      $("org-signer").value = G.SAMPLE_ORG.signer;
      $("org-title").value = G.SAMPLE_ORG.title;
      $("opt-year").value = "2026";
      ingest(G.SAMPLE_CSV, "the sample data");
    });

    $("btn-template").addEventListener("click", () => download("giftletter-template.csv", "text/csv;charset=utf-8", G.TEMPLATE_CSV));

    $("btn-clear").addEventListener("click", () => {
      state.gifts = [];
      state.issues = [];
      state.loaded = false;
      state.isSample = false;
      state.missing = [];
      for (const id of ["org-name", "org-ein", "org-address", "org-signer", "org-title"]) $(id).value = "";
      $("opt-remember").checked = false;
      saveOrg();
      $("preview").replaceChildren();
      setStatus("Cleared. Nothing was saved.", false);
      render();
    });

    $("org-form").addEventListener("input", () => {
      saveOrg();
      if (state.loaded && !state.missing.length) render();
    });
    $("org-form").addEventListener("submit", (e) => e.preventDefault());

    $("btn-print").addEventListener("click", () => window.print());
    $("btn-text").addEventListener("click", () => download("letters.txt", "text/plain;charset=utf-8", "﻿" + lettersAsText()));
    $("btn-log").addEventListener("click", () => {
      const { letters, opts } = currentLetters();
      csvDownload("letter-tracking-" + opts.year + ".csv", G.letterLogRows(letters, opts.language));
    });
    $("btn-issues").addEventListener("click", () => csvDownload("problems.csv", G.issueRows(state.issues)));
  }

  init();
})();
