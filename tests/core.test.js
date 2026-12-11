import { test } from "node:test";
import assert from "node:assert/strict";
import "../js/core.js";
import "../js/letters.js";
import "../js/sample.js";
import { readFileSync } from "node:fs";

const G = globalThis.GiftLetter;

test("parseCSV handles quotes, commas, doubled quotes and CRLF", () => {
  const rows = G.parseCSV('a,b\r\n"x, y","say ""hi"""\r\n');
  assert.deepEqual(rows, [["a", "b"], ["x, y", 'say "hi"']]);
});

test("parseCSV strips a BOM and reads semicolon files", () => {
  const rows = G.parseCSV("﻿nombre;fecha\nAna;2026-01-02\n");
  assert.deepEqual(rows, [["nombre", "fecha"], ["Ana", "2026-01-02"]]);
});

test("parseCSV keeps a newline inside quotes and skips blank rows", () => {
  const rows = G.parseCSV('a,b\n"line1\nline2",x\n\n,\n');
  assert.equal(rows.length, 2);
  assert.equal(rows[1][0], "line1\nline2");
});

test("parseCents reads common money formats without float math", () => {
  assert.equal(G.parseCents("$1,234.50"), 123450);
  assert.equal(G.parseCents("250"), 25000);
  assert.equal(G.parseCents("250.00"), 25000);
  assert.equal(G.parseCents("19.99"), 1999);
  assert.equal(G.parseCents("0.10"), 10);
  assert.equal(G.parseCents("1.234,50"), 123450);
  assert.equal(G.parseCents("12,50"), 1250);
  assert.equal(G.parseCents("1,000"), 100000);
  assert.equal(G.parseCents("abc"), null);
  assert.equal(G.parseCents(""), null);
  assert.equal(G.parseCents("-5"), null);
});

test("parseDate accepts ISO and US dates and rejects impossible ones", () => {
  assert.deepEqual(G.parseDate("2026-03-14"), { y: 2026, m: 3, d: 14 });
  assert.deepEqual(G.parseDate("3/14/2026"), { y: 2026, m: 3, d: 14 });
  assert.deepEqual(G.parseDate("3/14/26"), { y: 2026, m: 3, d: 14 });
  assert.deepEqual(G.parseDate("31/12/2026"), { y: 2026, m: 12, d: 31 });
  assert.deepEqual(G.parseDate("4/5/2026"), { y: 2026, m: 4, d: 5 }); // ambiguous: month first
  assert.equal(G.parseDate("2026-02-30"), null);
  assert.equal(G.parseDate("13/45/2026"), null);
  assert.equal(G.parseDate("yesterday"), null);
  assert.deepEqual(G.parseDate("2024-02-29"), { y: 2024, m: 2, d: 29 });
  assert.equal(G.parseDate("2026-02-29"), null);
});

test("readGifts maps English and Spanish headers", () => {
  const r = G.readGifts("Nombre,Fecha,Monto\nAna Perez,2026-05-01,$40\n");
  assert.equal(r.missingColumns.length, 0);
  assert.equal(r.gifts.length, 1);
  assert.equal(r.gifts[0].cents, 4000);
});

test("readGifts reports missing required columns", () => {
  const r = G.readGifts("name,date\nAna,2026-01-01\n");
  assert.deepEqual(r.missingColumns, ["amount"]);
  assert.equal(r.gifts.length, 0);
});

test("readGifts leaves out bad rows and reports the spreadsheet line", () => {
  const r = G.readGifts("donor_name,date,amount\nGood,2026-01-01,10\n,2026-01-01,10\nBadDate,13/40/2026,10\nZero,2026-01-01,0\n");
  assert.equal(r.gifts.length, 1);
  assert.deepEqual(r.issues.map((i) => [i.line, i.code]), [[3, "no_name"], [4, "bad_date"], [5, "bad_amount"]]);
});

test("a noncash gift never carries a dollar value onto the letter", () => {
  const r = G.readGifts("donor_name,date,amount,type,description\nSam,2026-03-15,900,noncash,a used crib\n");
  assert.equal(r.gifts[0].cents, null);
  assert.equal(r.gifts[0].type, "noncash");
  assert.equal(r.issues[0].code, "noncash_value_ignored");
});

test("a noncash gift without a description is an error", () => {
  const r = G.readGifts("donor_name,date,amount,type,description\nSam,2026-03-15,,noncash,\n");
  assert.equal(r.gifts.length, 0);
  assert.equal(r.issues[0].code, "no_description");
});

test("goods or services need both a description and a value", () => {
  const a = G.readGifts("donor_name,date,amount,goods_description,goods_value\nA,2026-01-01,100,a dinner,\n");
  assert.equal(a.issues[0].code, "goods_no_estimate");
  const b = G.readGifts("donor_name,date,amount,goods_description,goods_value\nA,2026-01-01,100,,40\n");
  assert.equal(b.issues[0].code, "goods_no_description");
});

test("buildLetters groups one donor's gifts for the year and ignores other years", () => {
  const r = G.readGifts("donor_name,date,amount\nAna Perez,2026-02-01,100\nana  perez,2026-06-01,200\nAna Perez,2025-12-31,999\n");
  const letters = G.buildLetters(r.gifts, { year: 2026, mode: "annual" });
  assert.equal(letters.length, 1);
  assert.equal(letters[0].gifts.length, 2);
  assert.equal(letters[0].totalCashCents, 30000);
});

test("the $250 line: 249.99 does not require a letter, 250.00 does", () => {
  const r = G.readGifts("donor_name,date,amount\nUnder,2026-01-01,249.99\nOn,2026-01-01,250.00\n");
  const letters = G.buildLetters(r.gifts, { year: 2026, mode: "annual" });
  const byName = Object.fromEntries(letters.map((l) => [l.donor, l.required]));
  assert.deepEqual(byName, { On: true, Under: false });
});

test("small gifts are not added together to reach $250", () => {
  const r = G.readGifts("donor_name,date,amount\nAna,2026-01-01,100\nAna,2026-02-01,100\nAna,2026-03-01,100\n");
  const [letter] = G.buildLetters(r.gifts, { year: 2026, mode: "annual" });
  assert.equal(letter.totalCashCents, 30000);
  assert.equal(letter.required, false);
});

test("includeSmall false drops donors with only small gifts", () => {
  const r = G.readGifts("donor_name,date,amount\nAna,2026-01-01,20\nBo,2026-01-01,300\n");
  const letters = G.buildLetters(r.gifts, { year: 2026, mode: "annual", includeSmall: false });
  assert.deepEqual(letters.map((l) => l.donor), ["Bo"]);
});

test("each mode makes one letter per gift", () => {
  const r = G.readGifts("donor_name,date,amount\nAna,2026-01-01,100\nAna,2026-02-01,300\n");
  assert.equal(G.buildLetters(r.gifts, { year: 2026, mode: "each" }).length, 2);
});

test("deductible amount and the over-$75 disclosure flag", () => {
  const r = G.readGifts(
    "donor_name,date,amount,goods_description,goods_value\nA,2026-01-01,100,a ticket,40\nB,2026-01-01,75,a mug,10\nC,2026-01-01,80,a dinner,100\n"
  );
  const g = Object.fromEntries(G.buildLetters(r.gifts, { year: 2026 }).map((l) => [l.donor, l.gifts[0]]));
  assert.equal(g.A.deductibleCents, 6000);
  assert.equal(g.A.needsDisclosure, true);
  assert.equal(g.B.needsDisclosure, false); // $75 is not "in excess of $75"
  assert.equal(g.C.deductibleCents, 0);
});

test("a same-name donor with two addresses gets a warning", () => {
  const r = G.readGifts('donor_name,address,date,amount\nJo Lee,"1 A St",2026-01-01,10\nJo Lee,"2 B St",2026-02-01,10\n');
  assert.ok(r.issues.some((i) => i.code === "same_name_two_addresses"));
});

test("toCSV quotes fields and defuses spreadsheet formulas", () => {
  assert.equal(G.toCSV([["a", "b,c", '=SUM(A1)', 'x"y']]), 'a,"b,c",\'=SUM(A1),"x""y"\r\n');
});

test("the log has a blank sent_on column and marks optional letters", () => {
  const r = G.readGifts("donor_name,date,amount\nAna,2026-01-01,20\nBo,2026-01-01,300\n");
  const rows = G.letterLogRows(G.buildLetters(r.gifts, { year: 2026 }), "en");
  assert.equal(rows[0][7], "sent_on");
  assert.equal(rows[1][5], "no, thank-you only");
  assert.equal(rows[2][5], "yes");
  assert.equal(rows[2][7], "");
});

test("sample data file matches the sample embedded in the page script", () => {
  const file = readFileSync(new URL("../sample/sample-gifts.csv", import.meta.url), "utf8");
  assert.equal(file.replace(/\r\n/g, "\n"), G.SAMPLE_CSV);
});

test("sample data produces letters and exactly two flagged rows", () => {
  const r = G.readGifts(G.SAMPLE_CSV);
  assert.equal(r.issues.filter((i) => i.level === "error").length, 2);
  const letters = G.buildLetters(r.gifts, { year: 2026, mode: "annual" });
  assert.equal(letters.length, 6);
});
