import { test } from "node:test";
import assert from "node:assert/strict";
import "../js/core.js";
import "../js/letters.js";

const G = globalThis.GiftLetter;
const ORG = { name: "Test Rescue", address: "1 Road\nTown, NY 00000", ein: "11-1111111", signer: "A. Signer", title: "Treasurer" };
const DATE = { y: 2027, m: 1, d: 15 };

function model(csv, lang = "en", mode = "annual") {
  const r = G.readGifts(csv);
  const [letter] = G.buildLetters(r.gifts, { year: 2026, mode });
  return G.buildLetterModel(letter, ORG, lang, DATE, mode);
}

test("formatMoney groups thousands and keeps two decimals", () => {
  assert.equal(G.formatMoney(5), "$0.05");
  assert.equal(G.formatMoney(123456789), "$1,234,567.89");
  assert.equal(G.formatMoney(25000), "$250.00");
});

test("formatDate in both languages", () => {
  assert.equal(G.formatDate({ y: 2026, m: 3, d: 14 }, "en"), "March 14, 2026");
  assert.equal(G.formatDate({ y: 2026, m: 3, d: 14 }, "es"), "14 de marzo de 2026");
});

test("cash gift with no goods carries the no-goods statement (Pub 1771 item 4)", () => {
  const m = model("donor_name,date,amount\nAna,2026-12-12,300\n");
  assert.equal(m.rows[0].gift, "Cash contribution of $300.00");
  assert.deepEqual(m.rows[0].statement, ["No goods or services were provided in exchange for this contribution."]);
  assert.match(m.paragraphs[1], /501\(c\)\(3\)/);
  assert.match(m.paragraphs[1], /EIN 11-1111111/);
});

test("goods given: description, good faith estimate and limit sentence (Pub 1771 item 5)", () => {
  const m = model("donor_name,date,amount,goods_description,goods_value\nAna,2026-05-06,350,a cookbook,60\n");
  const text = m.rows[0].statement.join(" ");
  assert.match(text, /we provided a cookbook/);
  assert.match(text, /good faith/);
  assert.match(text, /\$60\.00/);
  assert.match(text, /limited to the excess/);
  assert.match(text, /\$290\.00/);
  assert.doesNotMatch(text, /No goods or services were provided/);
});

test("noncash gift is described but never valued", () => {
  const m = model("donor_name,date,amount,type,description\nSam,2026-03-15,900,noncash,a used oak crib\n");
  assert.equal(m.rows[0].gift, "Noncash contribution: a used oak crib");
  assert.ok(!JSON.stringify(m).includes("900"));
  assert.ok(m.notes.some((n) => /do not state a value/.test(n)));
});

test("annual letters carry a total, per-gift letters do not", () => {
  const csv = "donor_name,date,amount\nAna,2026-01-01,100\nAna,2026-02-01,200\n";
  assert.ok(model(csv).notes.some((n) => n === "Total cash contributions received in 2026: $300.00."));
  const each = G.buildLetters(G.readGifts(csv).gifts, { year: 2026, mode: "each" });
  const m = G.buildLetterModel(each[0], ORG, "en", DATE, "each");
  assert.ok(!m.notes.some((n) => /^Total/.test(n)));
  assert.match(m.paragraphs[0], /on January 1, 2026/);
});

test("Spanish letter uses Spanish wording and dates", () => {
  const m = model("donor_name,date,amount\nAna,2026-12-12,300\n", "es");
  assert.equal(m.rows[0].date, "12 de diciembre de 2026");
  assert.match(m.rows[0].statement[0], /No se proporcionaron bienes ni servicios/);
  assert.equal(m.closing, "Con agradecimiento,");
});

test("languagesFor: donor setting wins, 'both' gives two", () => {
  assert.deepEqual(G.languagesFor({ language: "es" }, "en"), ["es"]);
  assert.deepEqual(G.languagesFor({ language: "" }, "both"), ["en", "es"]);
  assert.deepEqual(G.languagesFor({ language: "" }, ""), ["en"]);
});

test("modelToText includes the signer and every statement", () => {
  const text = G.modelToText(model("donor_name,date,amount\nAna,2026-12-12,300\n"));
  assert.match(text, /Test Rescue/);
  assert.match(text, /A\. Signer/);
  assert.match(text, /No goods or services/);
});

test("no em dashes or exclamation marks in letter wording", () => {
  const all = ["en", "es"].map((l) => G.modelToText(model("donor_name,date,amount,goods_description,goods_value\nAna,2026-12-12,300,a mug,5\n", l))).join("\n");
  assert.ok(!all.includes("\u2014"));
  assert.ok(!all.includes("!"));
});
