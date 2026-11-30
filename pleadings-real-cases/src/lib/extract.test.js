import test from "node:test";
import assert from "node:assert";

const { verify } = await import("./extract.ts");

const SRC = "IN THE SUPREME COURT OF INDIA\nCivil Appeal No. 12 of 2020\nThe appeal is dis-\nmissed. The Court held that 5 judges sat.";
const base = () => ({
  fields: {
    title: "A v. B",
    category: "Civil Law",
    year: 2020,
    judgment_date: "1 January 2020",
    citation: "Civil Appeal No. 12 of 2020",
    bench: "X J.",
    outcome: "Appeal dismissed",
    summary: "Short.",
    what_happened: "Text.",
    decision: "The appeal was dismissed.",
    why_it_matters: "Because 5 judges sat.",
    keywords: ["appeal"],
    deep: [],
  },
  evidence: {
    title: [{ quote: "Civil Appeal No. 12 of 2020" }],
    citation: [{ quote: "Civil Appeal No. 12 of 2020" }],
    bench: [{ quote: "THE SUPREME COURT OF INDIA" }],
    judgment_date: [{ quote: "supreme court" }],
    outcome: [{ quote: "The appeal is dismissed" }],
    summary: [{ quote: "The appeal is dismissed" }],
    what_happened: [{ quote: "IN THE SUPREME COURT" }],
    decision: [{ quote: "The appeal is dismissed." }],
    why_it_matters: [{ quote: "5 judges sat" }],
  },
});

test("accepts supported quotes (handles hyphenated line breaks)", () => {
  const r = verify(base(), SRC);
  assert.equal(r.report.issues.filter((i) => i.level !== "mismatch").length, 0);
});

test("rejects invented quote", () => {
  const b = base();
  b.evidence.decision = [{ quote: "The Court awarded damages of Rs 10 lakh" }];
  const r = verify(b, SRC);
  assert.ok(r.report.issues.some((i) => i.field === "decision" && i.level === "unverified_quote"));
  assert.ok(r.report.issues.some((i) => i.field === "decision" && i.level === "no_evidence"));
});

test("flags numbers not in source", () => {
  const b = base();
  b.fields.decision = "The court fined 99 people.";
  assert.ok(verify(b, SRC).report.issues.some((i) => i.level === "number_not_in_source"));
});

test("drops unsupported deep sections and flags missing fields", () => {
  const b = base();
  b.fields.deep = [{ heading: "Background", text: "Made up.", evidence: [{ quote: "nothing like this" }] }];
  b.fields.bench = null;
  const r = verify(b, SRC);
  assert.equal(r.data.x, undefined);
  assert.ok(r.report.issues.some((i) => i.level === "dropped"));
  assert.ok(r.report.issues.some((i) => i.field === "bench" && i.level === "missing"));
});
