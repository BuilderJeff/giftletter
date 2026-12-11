// Letter wording and layout model. English and Spanish.
// The required statements follow IRS Publication 1771 (Rev. 11-2023), section
// "Contemporaneous Written Acknowledgment". Spanish is a plain translation made
// for this tool. The IRS publishes its sample wording in English only.

(function () {
  "use strict";

  const NS = (globalThis.GiftLetter = globalThis.GiftLetter || {});

  const MONTHS = {
    en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
    es: ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"],
  };

  function formatMoney(cents) {
    const whole = Math.floor(cents / 100);
    const frac = String(cents % 100).padStart(2, "0");
    return "$" + String(whole).replace(/\B(?=(\d{3})+(?!\d))/g, ",") + "." + frac;
  }

  function formatDate(dt, lang) {
    if (lang === "es") return dt.d + " de " + MONTHS.es[dt.m - 1] + " de " + dt.y;
    return MONTHS.en[dt.m - 1] + " " + dt.d + ", " + dt.y;
  }

  const T = {
    en: {
      dear: (n) => "Dear " + n + ",",
      introAnnual: (org, year) =>
        "Thank you for your generosity to " + org + " in " + year + ". This letter is your written acknowledgment of the contributions we received from you during " + year + ", for your tax records.",
      introEach: (org, date) =>
        "Thank you for your generosity to " + org + ". This letter is your written acknowledgment of the contribution we received from you on " + date + ", for your tax records.",
      status: (org, ein) =>
        org + " is a tax-exempt organization under section 501(c)(3) of the Internal Revenue Code" + (ein ? " (EIN " + ein + ")." : "."),
      colDate: "Date received",
      colGift: "Contribution",
      colStatement: "Goods or services",
      cash: (amt) => "Cash contribution of " + amt,
      noncash: (desc) => "Noncash contribution: " + desc,
      noGoods: "No goods or services were provided in exchange for this contribution.",
      goods: (desc, value) =>
        "In exchange for this contribution we provided " + desc + ", which we estimate in good faith to have a fair market value of " + value + ".",
      limit:
        "The amount of your contribution that is deductible for federal income tax purposes is limited to the excess of the money (and the fair market value of property other than money) you contributed over the value of the goods or services we provided.",
      deductible: (amt) => "The deductible amount of this cash contribution is " + amt + ".",
      noncashNote: "We do not state a value for noncash contributions. The donor is responsible for determining the value.",
      total: (year, amt) => "Total cash contributions received in " + year + ": " + amt + ".",
      keep: "Please keep this letter with your tax records.",
      closing: "With thanks,",
    },
    es: {
      dear: (n) => "Estimado/a " + n + ":",
      introAnnual: (org, year) =>
        "Gracias por su generosidad con " + org + " en " + year + ". Esta carta es su acuse de recibo por escrito de las contribuciones que recibimos de usted durante " + year + ", para sus registros de impuestos.",
      introEach: (org, date) =>
        "Gracias por su generosidad con " + org + ". Esta carta es su acuse de recibo por escrito de la contribución que recibimos de usted el " + date + ", para sus registros de impuestos.",
      status: (org, ein) =>
        org + " es una organización exenta de impuestos conforme a la sección 501(c)(3) del Código de Impuestos Internos (Internal Revenue Code)" + (ein ? " (EIN " + ein + ")." : "."),
      colDate: "Fecha de recibo",
      colGift: "Contribución",
      colStatement: "Bienes o servicios",
      cash: (amt) => "Contribución en efectivo de " + amt,
      noncash: (desc) => "Contribución no monetaria: " + desc,
      noGoods: "No se proporcionaron bienes ni servicios a cambio de esta contribución.",
      goods: (desc, value) =>
        "A cambio de esta contribución proporcionamos " + desc + ", cuyo valor justo de mercado estimamos de buena fe en " + value + ".",
      limit:
        "La parte de su contribución que es deducible para fines del impuesto federal sobre los ingresos se limita al exceso del dinero (y del valor justo de mercado de los bienes que no sean dinero) que usted contribuyó sobre el valor de los bienes o servicios que le proporcionamos.",
      deductible: (amt) => "La cantidad deducible de esta contribución en efectivo es " + amt + ".",
      noncashNote: "No indicamos un valor para las contribuciones no monetarias. El donante es responsable de determinar el valor.",
      total: (year, amt) => "Total de contribuciones en efectivo recibidas en " + year + ": " + amt + ".",
      keep: "Por favor conserve esta carta con sus registros de impuestos.",
      closing: "Con agradecimiento,",
    },
  };

  function lines(text) {
    return String(text || "")
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);
  }

  // Which language(s) a letter uses: the donor's own setting, else the default.
  function languagesFor(letter, defaultLanguage) {
    const pick = letter.language || defaultLanguage || "en";
    return pick === "both" ? ["en", "es"] : [pick];
  }

  // Build one language's version of a letter as plain data. The page turns it into elements.
  function buildLetterModel(letter, org, lang, letterDate, mode) {
    const t = T[lang];
    const rows = letter.gifts.map((g) => {
      const date = formatDate(g.date, lang);
      const gift = g.type === "cash" ? t.cash(formatMoney(g.cents)) : t.noncash(g.description);
      const statement = [];
      if (g.goodsCents > 0 || g.goodsDescription) {
        statement.push(t.goods(g.goodsDescription, formatMoney(g.goodsCents)));
        statement.push(t.limit);
        if (g.type === "cash") statement.push(t.deductible(formatMoney(g.deductibleCents)));
      } else {
        statement.push(t.noGoods);
      }
      return { date, gift, statement };
    });
    const hasNoncash = letter.gifts.some((g) => g.type === "noncash");
    const hasCash = letter.gifts.some((g) => g.type === "cash");
    const year = letter.gifts[0].date.y;
    return {
      lang,
      header: [org.name, ...lines(org.address)],
      dateLine: formatDate(letterDate, lang),
      recipient: [letter.donor, ...lines(letter.address)],
      salutation: t.dear(letter.donor),
      paragraphs: [
        mode === "each" ? t.introEach(org.name, rows[0].date) : t.introAnnual(org.name, year),
        t.status(org.name, org.ein),
      ],
      columns: [t.colDate, t.colGift, t.colStatement],
      rows,
      notes: [
        ...(hasNoncash ? [t.noncashNote] : []),
        ...(mode !== "each" && hasCash ? [t.total(year, formatMoney(letter.totalCashCents))] : []),
        t.keep,
      ],
      closing: t.closing,
      signer: [org.signer, org.title].filter(Boolean),
    };
  }

  function modelToText(m) {
    const out = [];
    out.push(...m.header, "", m.dateLine, "", ...m.recipient, "", m.salutation, "", ...m.paragraphs, "");
    for (const r of m.rows) {
      out.push(r.date + " - " + r.gift);
      for (const s of r.statement) out.push("    " + s);
    }
    out.push("", ...m.notes, "", m.closing, "", ...m.signer);
    return out.join("\n");
  }

  Object.assign(NS, { formatMoney, formatDate, languagesFor, buildLetterModel, modelToText });
})();
