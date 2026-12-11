// Core logic for giftletter: CSV in, checked gifts, grouped letters, CSV out.
// No DOM and no network here, so node --test can run it directly.
//
// Why this is not an `export` module: Chrome blocks ES module imports on
// file:// pages, and the whole point is that a volunteer can double-click
// index.html. So each file is a plain script that adds to globalThis.GiftLetter,
// and the tests import the files for that side effect.

(function () {
  "use strict";

  const NS = (globalThis.GiftLetter = globalThis.GiftLetter || {});

  // IRS Publication 1771 (Rev. 11-2023): a single gift of $250 or more needs a written acknowledgment.
  const ACK_THRESHOLD_CENTS = 25000;
  // Same publication: a payment over $75 that is partly a gift needs a written disclosure statement.
  const QUID_PRO_QUO_CENTS = 7500;

  // ---------- CSV reading ----------

  function detectDelimiter(text) {
    // Look at the first line outside quotes. Spanish-locale spreadsheets often save with semicolons.
    let inQuotes = false;
    const counts = { ",": 0, ";": 0, "\t": 0 };
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (c === '"') inQuotes = !inQuotes;
      else if (!inQuotes && (c === "\n" || c === "\r")) break;
      else if (!inQuotes && c in counts) counts[c]++;
    }
    let best = ",";
    for (const d of [";", "\t"]) if (counts[d] > counts[best]) best = d;
    return best;
  }

  function parseCSV(input) {
    let text = String(input == null ? "" : input);
    if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
    const delim = detectDelimiter(text);
    const rows = [];
    let row = [];
    let field = "";
    let inQuotes = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (inQuotes) {
        if (c === '"') {
          if (text[i + 1] === '"') {
            field += '"';
            i++;
          } else inQuotes = false;
        } else field += c;
      } else if (c === '"') {
        inQuotes = true;
      } else if (c === delim) {
        row.push(field);
        field = "";
      } else if (c === "\n" || c === "\r") {
        if (c === "\r" && text[i + 1] === "\n") i++;
        row.push(field);
        field = "";
        rows.push(row);
        row = [];
      } else field += c;
    }
    if (field !== "" || row.length) {
      row.push(field);
      rows.push(row);
    }
    // Drop rows that are completely empty.
    return rows.filter((r) => r.some((cell) => cell.trim() !== ""));
  }

  // Quote a field, and defuse cells that a spreadsheet would run as a formula.
  function csvCell(value) {
    let s = value == null ? "" : String(value);
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    if (/[",\n\r]/.test(s)) s = '"' + s.replace(/"/g, '""') + '"';
    return s;
  }

  function toCSV(rows) {
    return rows.map((r) => r.map(csvCell).join(",")).join("\r\n") + "\r\n";
  }

  // ---------- field parsing ----------

  function stripAccents(s) {
    return s.normalize("NFD").replace(/[̀-ͯ]/g, "");
  }

  function normalizeHeader(h) {
    return stripAccents(String(h).trim().toLowerCase()).replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
  }

  // English and Spanish header names we accept for each column.
  const HEADER_ALIASES = {
    donor_name: ["donor_name", "donor", "name", "full_name", "nombre", "donante", "nombre_del_donante"],
    address: ["address", "donor_address", "mailing_address", "direccion", "domicilio"],
    email: ["email", "e_mail", "donor_email", "correo", "correo_electronico"],
    date: ["date", "gift_date", "date_received", "fecha", "fecha_recibida"],
    amount: ["amount", "gift_amount", "gift", "monto", "importe", "cantidad"],
    type: ["type", "gift_type", "kind", "tipo"],
    description: ["description", "item", "item_description", "noncash_description", "descripcion", "articulo"],
    goods_description: ["goods_description", "goods_or_services", "benefit", "bienes_o_servicios", "beneficio"],
    goods_value: ["goods_value", "goods_estimate", "benefit_value", "valor_bienes", "valor_del_beneficio"],
    language: ["language", "lang", "idioma"],
  };

  function mapHeaders(headerRow) {
    const index = {};
    const seen = headerRow.map(normalizeHeader);
    for (const [field, aliases] of Object.entries(HEADER_ALIASES)) {
      const at = seen.findIndex((h) => aliases.includes(h));
      if (at !== -1) index[field] = at;
    }
    return index;
  }

  // "$1,234.50" -> 123450. Returns null if it is not a plain money amount.
  function parseCents(raw) {
    if (raw == null) return null;
    let s = String(raw).trim().replace(/^\$|\$$/g, "").replace(/\s/g, "").replace(/^usd/i, "");
    if (s === "") return null;
    if (!/^\d[\d.,]*$/.test(s)) return null;
    const lastDot = s.lastIndexOf(".");
    const lastComma = s.lastIndexOf(",");
    let decimalAt = -1;
    if (lastDot !== -1 && lastComma !== -1) decimalAt = Math.max(lastDot, lastComma);
    else if (lastDot !== -1 && s.length - lastDot - 1 !== 3) decimalAt = lastDot;
    else if (lastComma !== -1 && s.length - lastComma - 1 === 2) decimalAt = lastComma;
    let whole = s;
    let frac = "00";
    if (decimalAt !== -1) {
      whole = s.slice(0, decimalAt);
      frac = s.slice(decimalAt + 1);
      if (frac.length > 2 || !/^\d*$/.test(frac)) return null;
      frac = (frac + "00").slice(0, 2);
    }
    whole = whole.replace(/[.,]/g, "");
    if (!/^\d+$/.test(whole)) return null;
    return Number(whole) * 100 + Number(frac);
  }

  function daysInMonth(y, m) {
    return new Date(Date.UTC(y, m, 0)).getUTCDate();
  }

  // Accepts 2026-12-31, 12/31/2026, 12/31/26 and an unambiguous 31/12/2026. Returns {y, m, d} or null.
  function parseDate(raw) {
    if (raw == null) return null;
    const s = String(raw).trim();
    let y, m, d;
    let hit = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s);
    if (hit) {
      y = +hit[1];
      m = +hit[2];
      d = +hit[3];
    } else if ((hit = /^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/.exec(s))) {
      m = +hit[1];
      d = +hit[2];
      y = +hit[3];
      if (hit[3].length === 2) y += 2000;
      // 31/12/2026 can only be day first. When both parts are 12 or less we assume month first.
      if (m > 12 && d <= 12) [m, d] = [d, m];
    } else return null;
    if (m < 1 || m > 12 || d < 1 || d > daysInMonth(y, m)) return null;
    return { y, m, d };
  }

  function isoDate(dt) {
    const p = (n, w) => String(n).padStart(w, "0");
    return p(dt.y, 4) + "-" + p(dt.m, 2) + "-" + p(dt.d, 2);
  }

  function todayParts(now) {
    const n = now || new Date();
    return { y: n.getFullYear(), m: n.getMonth() + 1, d: n.getDate() };
  }

  const NONCASH_WORDS = ["noncash", "non_cash", "in_kind", "inkind", "property", "goods", "item", "en_especie", "especie", "no_efectivo"];

  function parseType(raw) {
    const s = normalizeHeader(raw || "");
    if (s === "") return "cash";
    return NONCASH_WORDS.includes(s) ? "noncash" : "cash";
  }

  function parseLanguage(raw) {
    const s = normalizeHeader(raw || "");
    if (s === "") return "";
    if (["en", "english", "ingles"].includes(s)) return "en";
    if (["es", "spanish", "espanol", "castellano"].includes(s)) return "es";
    if (["both", "bilingual", "en_es", "ambos", "bilingue"].includes(s)) return "both";
    return null;
  }

  function nameKey(name) {
    return stripAccents(String(name).toLowerCase()).replace(/[^a-z0-9]+/g, " ").trim();
  }

  // ---------- gifts ----------

  // Turn CSV text into checked gifts plus a list of problems.
  // A row with an error is left out of the letters. A warning keeps the row.
  function readGifts(text) {
    const issues = [];
    const gifts = [];
    const rows = parseCSV(text);
    if (rows.length === 0) {
      return { gifts, issues, missingColumns: ["donor_name", "date", "amount"], rowCount: 0 };
    }
    const col = mapHeaders(rows[0]);
    const missingColumns = ["donor_name", "date", "amount"].filter((f) => !(f in col));
    if (missingColumns.length) return { gifts, issues, missingColumns, rowCount: rows.length - 1 };

    const get = (r, f) => (f in col && r[col[f]] != null ? String(r[col[f]]).trim() : "");

    for (let i = 1; i < rows.length; i++) {
      const r = rows[i];
      const line = i + 1; // the line number a person sees in the spreadsheet
      const problems = [];
      const warn = (code, message) => issues.push({ line, level: "warning", code, message });
      const fail = (code, message) => problems.push({ line, level: "error", code, message });

      const donor = get(r, "donor_name");
      if (!donor) fail("no_name", "No donor name.");

      const date = parseDate(get(r, "date"));
      if (!date) fail("bad_date", 'Could not read the date "' + get(r, "date") + '". Use 2026-12-31 or 12/31/2026.');

      const type = parseType(get(r, "type"));
      let cents = parseCents(get(r, "amount"));
      const description = get(r, "description");
      const goodsDescription = get(r, "goods_description");
      const goodsRaw = get(r, "goods_value");
      let goodsCents = goodsRaw === "" ? 0 : parseCents(goodsRaw);
      const rawLang = get(r, "language");
      let language = parseLanguage(rawLang);

      if (type === "cash") {
        if (cents == null || cents <= 0) fail("bad_amount", 'Could not read a gift amount above zero from "' + get(r, "amount") + '".');
      } else {
        if (!description) fail("no_description", "A noncash gift needs a description of the item.");
        if (cents != null && cents > 0) {
          warn("noncash_value_ignored", "A noncash gift was given an amount. The letter will not print it, because the donor sets the value.");
        }
        cents = null;
      }

      if (goodsCents == null) {
        fail("bad_goods_value", 'Could not read the goods or services value "' + goodsRaw + '".');
        goodsCents = 0;
      }
      if (goodsDescription && goodsCents === 0 && goodsRaw !== "0" && goodsRaw !== "0.00") {
        fail("goods_no_estimate", "Goods or services were described but there is no value. The letter needs a good faith estimate.");
      }
      if (goodsCents > 0 && !goodsDescription) {
        fail("goods_no_description", "A goods or services value was given with no description.");
      }
      if (type === "cash" && cents != null && goodsCents > cents) {
        warn("goods_exceed_gift", "The goods or services are worth more than the payment, so nothing is deductible.");
      }

      if (language === null) {
        warn("bad_language", 'Language "' + rawLang + '" is not en, es or both. The default will be used.');
        language = "";
      }

      if (problems.length) {
        issues.push(...problems);
        continue;
      }
      gifts.push({
        line,
        donor,
        address: get(r, "address"),
        email: get(r, "email"),
        date,
        cents,
        type,
        description,
        goodsDescription,
        goodsCents,
        language,
      });
    }

    // Same name, different addresses: probably two people, possibly a typo.
    const addressesByName = new Map();
    for (const g of gifts) {
      const k = nameKey(g.donor);
      if (!addressesByName.has(k)) addressesByName.set(k, new Map());
      if (g.address) addressesByName.get(k).set(nameKey(g.address), g);
    }
    for (const [, byAddress] of addressesByName) {
      if (byAddress.size > 1) {
        const first = [...byAddress.values()][0];
        issues.push({
          line: first.line,
          level: "warning",
          code: "same_name_two_addresses",
          message: first.donor + " appears with more than one address. The gifts will go on one letter. Check that this is one person.",
        });
      }
    }

    issues.sort((a, b) => a.line - b.line);
    return { gifts, issues, missingColumns: [], rowCount: rows.length - 1 };
  }

  // ---------- letters ----------

  function dateKey(dt) {
    return dt.y * 10000 + dt.m * 100 + dt.d;
  }

  // Build the letters for one tax year.
  // opts: year, mode ("annual" or "each"), includeSmall (also thank donors whose gifts are under $250).
  function buildLetters(gifts, opts) {
    const year = opts.year;
    const mode = opts.mode === "each" ? "each" : "annual";
    const includeSmall = opts.includeSmall !== false;

    const inYear = gifts.filter((g) => g.date.y === year);
    const kept = includeSmall ? inYear : inYear.filter((g) => g.type === "noncash" || g.cents >= ACK_THRESHOLD_CENTS);
    kept.sort((a, b) => dateKey(a.date) - dateKey(b.date) || a.line - b.line);

    const withDerived = (g) => ({
      ...g,
      deductibleCents: g.type === "cash" ? Math.max(0, g.cents - g.goodsCents) : null,
      needsAck: g.type === "noncash" || g.cents >= ACK_THRESHOLD_CENTS,
      needsDisclosure: g.type === "cash" && g.goodsCents > 0 && g.cents > QUID_PRO_QUO_CENTS,
    });

    const groups = [];
    if (mode === "each") {
      for (const g of kept) groups.push([g]);
    } else {
      const byKey = new Map();
      for (const g of kept) {
        const k = nameKey(g.donor);
        if (!byKey.has(k)) {
          byKey.set(k, []);
          groups.push(byKey.get(k));
        }
        byKey.get(k).push(g);
      }
    }

    const letters = groups.map((list) => {
      const items = list.map(withDerived);
      const pick = (f) => items.map((g) => g[f]).find((v) => v) || "";
      const totalCashCents = items.reduce((sum, g) => sum + (g.type === "cash" ? g.cents : 0), 0);
      return {
        donor: items[0].donor,
        address: pick("address"),
        email: pick("email"),
        language: pick("language"),
        gifts: items,
        totalCashCents,
        required: items.some((g) => g.needsAck),
      };
    });
    letters.sort((a, b) => nameKey(a.donor).localeCompare(nameKey(b.donor)));
    return letters;
  }

  const LOG_HEADER = [
    "donor",
    "address",
    "email",
    "gifts_on_letter",
    "total_cash",
    "letter_required_by_irs",
    "letter_language",
    "sent_on",
  ];

  function centsToPlain(c) {
    return (c / 100).toFixed(2);
  }

  // A tracking sheet the organization keeps: who got a letter, and a blank column for when it went out.
  function letterLogRows(letters, defaultLanguage) {
    const rows = [LOG_HEADER];
    for (const l of letters) {
      rows.push([
        l.donor,
        l.address.replace(/\s*\n\s*/g, ", "),
        l.email,
        l.gifts.length,
        centsToPlain(l.totalCashCents),
        l.required ? "yes" : "no, thank-you only",
        l.language || defaultLanguage,
        "",
      ]);
    }
    return rows;
  }

  function issueRows(issues) {
    return [["line", "level", "message"], ...issues.map((i) => [i.line, i.level, i.message])];
  }

  const TEMPLATE_CSV =
    "donor_name,address,email,date,amount,type,description,goods_description,goods_value,language\r\n" +
    'Example Donor,"1 Main St, Anytown NY 10000",,2026-03-14,50,cash,,,,en\r\n';

  Object.assign(NS, {
    ACK_THRESHOLD_CENTS,
    QUID_PRO_QUO_CENTS,
    parseCSV,
    toCSV,
    csvCell,
    parseCents,
    parseDate,
    isoDate,
    todayParts,
    nameKey,
    readGifts,
    buildLetters,
    letterLogRows,
    issueRows,
    TEMPLATE_CSV,
  });
})();
