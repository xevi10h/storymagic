// Runnable check for the Christmas / Reyes season date logic (no deps):
//   node --experimental-strip-types src/lib/shipping.check.mjs
import assert from "node:assert/strict";
import {
  daysBetween,
  formatDeadlines,
  giftSeason,
  nextPhysicalCutoff,
  openGuaranteeCutoffs,
  parseDateOverride,
  seasonBanner,
  spainToday,
} from "./shipping.ts";

// Cut-offs: 24 Dec − 8 days − 6 buffer = 10 Dec (2026: closed early on 7 Dec by CUTOFF_OVERRIDES); 5 Jan − 14 = 22 Dec.

// ── Out of season (late September): countdown to Christmas, no banner ───────
assert.equal(giftSeason("2026-09-29").christmasYear, 2026);
assert.equal(seasonBanner("2026-09-29"), null);
assert.equal(seasonBanner("2026-10-31"), null);
assert.deepEqual(nextPhysicalCutoff("2026-09-29"), { occasion: "christmas", lastOrderDate: "2026-12-07", daysLeft: 69 });

// ── Mid-November: banner on, nearest cut-off = Christmas ─────────────────────
assert.deepEqual(seasonBanner("2026-11-01"), { kind: "physical", occasion: "christmas", lastOrderDate: "2026-12-07", daysLeft: 36 });
assert.deepEqual(seasonBanner("2026-11-15"), { kind: "physical", occasion: "christmas", lastOrderDate: "2026-12-07", daysLeft: 22 });
assert.deepEqual(formatDeadlines("2026-11-15", "hardcover", "christmas"), [
  { regions: ["peninsula", "baleares"], lastOrderDate: "2026-12-07", daysLeft: 22, open: true },
]);
assert.deepEqual(formatDeadlines("2026-11-15", "softcover", "reyes"), [
  { regions: ["peninsula", "baleares"], lastOrderDate: "2026-12-22", daysLeft: 37, open: true },
]);

// ── The day of a cut-off is still open (0 days left) ─────────────────────────
assert.deepEqual(seasonBanner("2026-12-07"), { kind: "physical", occasion: "christmas", lastOrderDate: "2026-12-07", daysLeft: 0 });
assert.equal(formatDeadlines("2026-12-07", "hardcover", "christmas")[0].open, true);
// 2026 override: on 8 Dec Christmas is closed and the banner already shows Reyes
assert.equal(formatDeadlines("2026-12-08", "softcover", "christmas")[0].open, false);
assert.deepEqual(seasonBanner("2026-12-08"), { kind: "physical", occasion: "reyes", lastOrderDate: "2026-12-22", daysLeft: 14 });
// next day: Christmas closed, banner moves to Reyes
assert.equal(formatDeadlines("2026-12-11", "hardcover", "christmas")[0].open, false);
assert.deepEqual(seasonBanner("2026-12-11"), { kind: "physical", occasion: "reyes", lastOrderDate: "2026-12-22", daysLeft: 11 });
assert.deepEqual(seasonBanner("2026-12-22"), { kind: "physical", occasion: "reyes", lastOrderDate: "2026-12-22", daysLeft: 0 });

// ── After every printed cut-off, before 5 Jan: PDF only ─────────────────────
assert.equal(nextPhysicalCutoff("2026-12-23"), null);
assert.deepEqual(seasonBanner("2026-12-23"), { kind: "digital", occasion: "christmas" });
assert.deepEqual(seasonBanner("2026-12-24"), { kind: "digital", occasion: "christmas" });
assert.deepEqual(seasonBanner("2026-12-28"), { kind: "digital", occasion: "reyes" });
assert.equal(giftSeason("2027-01-02").christmasYear, 2026);
assert.deepEqual(seasonBanner("2027-01-05"), { kind: "digital", occasion: "reyes" });
assert.equal(formatDeadlines("2027-01-05", "softcover", "reyes")[0].daysLeft, -14);

// ── From 6 Jan: rollover to next season ──────────────────────────────────────
assert.equal(seasonBanner("2027-01-06"), null);
assert.deepEqual(giftSeason("2027-01-06").deliverBy, { christmas: "2027-12-24", reyes: "2028-01-05" });
assert.deepEqual(nextPhysicalCutoff("2027-01-06"), { occasion: "christmas", lastOrderDate: "2027-12-10", daysLeft: 338 });
assert.equal(formatDeadlines("2027-01-06", "hardcover", "reyes")[0].lastOrderDate, "2027-12-22");

// ── On-time guarantee: advertised from 1 Nov while a cut-off is open, never for a past date ──
assert.deepEqual(openGuaranteeCutoffs("2026-10-31"), {}, "not before November");
assert.deepEqual(openGuaranteeCutoffs("2026-11-01"), { christmas: "2026-12-07", reyes: "2026-12-22" });
assert.deepEqual(openGuaranteeCutoffs("2026-12-07"), { christmas: "2026-12-07", reyes: "2026-12-22" }, "the cut-off day itself counts");
assert.deepEqual(openGuaranteeCutoffs("2026-12-08"), { reyes: "2026-12-22" }, "2026 override closed Christmas");
assert.deepEqual(openGuaranteeCutoffs("2026-12-11"), { reyes: "2026-12-22" });
assert.deepEqual(openGuaranteeCutoffs("2026-12-22"), { reyes: "2026-12-22" });
assert.deepEqual(openGuaranteeCutoffs("2026-12-23"), {}, "after the Reyes cut-off: no promise");
assert.deepEqual(openGuaranteeCutoffs("2027-01-05"), {});
assert.deepEqual(openGuaranteeCutoffs("2027-03-01"), {}, "next season starts in November");

// ── Helpers ──────────────────────────────────────────────────────────────────
// 23:30 UTC on 10 Dec is already 11 Dec in Madrid (CET = UTC+1)
assert.equal(spainToday(new Date("2026-12-10T23:30:00Z")), "2026-12-11");
assert.equal(spainToday(new Date("2026-12-10T22:30:00Z")), "2026-12-10");
// summer time (CEST = UTC+2)
assert.equal(spainToday(new Date("2026-07-01T22:30:00Z")), "2026-07-02");
assert.equal(daysBetween("2026-12-31", "2027-01-01"), 1);
assert.equal(daysBetween("2026-03-28", "2026-03-30"), 2); // across DST change
assert.equal(parseDateOverride("2026-12-11"), "2026-12-11");
for (const bad of ["2026-02-30", "2026-13-01", "tomorrow", "", null, undefined]) assert.equal(parseDateOverride(bad), null);

console.log("shipping.check: all assertions passed");

// ── Paywall delivery window: 7-10 business days, weekends + national holidays skipped ──
{
  const { deliveryWindow, isBusinessDay, addBusinessDays } = await import("./shipping.ts");
  // Wed 30 Sep 2026 → +7 bd = Fri 9 Oct; +10 bd skips Mon 12 Oct (Hispanidad) → Thu 15 Oct.
  assert.deepEqual(deliveryWindow("2026-09-30", "hardcover"), { from: "2026-10-09", to: "2026-10-15" });
  // Ordered on a Saturday: counting starts on Monday.
  assert.equal(addBusinessDays("2026-10-03", 1), "2026-10-05");
  // Good Friday 2027 = 26 March; 8 Dec and 25 Dec are holidays.
  assert.equal(isBusinessDay("2027-03-26"), false);
  assert.equal(isBusinessDay("2026-12-08"), false);
  assert.equal(isBusinessDay("2026-12-09"), true);
  // Mid-December: 8 Dec, 25 Dec and 1 Jan fall inside the window.
  assert.deepEqual(deliveryWindow("2026-12-18", "softcover"), { from: "2026-12-30", to: "2027-01-05" });
}
console.log("shipping delivery window ✓");

// ── Reyes "Avísame" reminder: 5 days before the 22 Dec printed cut-off ──
{
  const { reyesReminderWindow } = await import("./shipping.ts");
  const w = { seasonStart: "2026-01-06", sendFrom: "2026-12-17", cutoff: "2026-12-22" };
  assert.deepEqual(reyesReminderWindow("2026-10-22"), w);
  assert.deepEqual(reyesReminderWindow("2026-12-22"), w);
  // Reyes eve still belongs to the running season; 6 Jan rolls over.
  assert.deepEqual(reyesReminderWindow("2027-01-05"), w);
  assert.deepEqual(reyesReminderWindow("2027-01-06"), { seasonStart: "2027-01-06", sendFrom: "2027-12-17", cutoff: "2027-12-22" });
}
console.log("reyes reminder window ✓");

// ── Order step "llega a tiempo" promise (per format, conservative region) ──
{
  const { arrivalPromise } = await import("./shipping.ts");
  assert.equal(arrivalPromise("2026-10-20", "hardcover"), null, "no promise before 1 Nov");
  assert.deepEqual(arrivalPromise("2026-11-09", "hardcover"), { kind: "on_time", occasion: "christmas", lastOrderDate: "2026-12-07", daysLeft: 28 });
  assert.deepEqual(arrivalPromise("2026-12-07", "softcover"), { kind: "on_time", occasion: "christmas", lastOrderDate: "2026-12-07", daysLeft: 0 });
  assert.deepEqual(arrivalPromise("2026-12-08", "hardcover"), { kind: "on_time", occasion: "reyes", lastOrderDate: "2026-12-22", daysLeft: 14 }, "2026 override");
  assert.deepEqual(arrivalPromise("2026-12-11", "softcover"), { kind: "on_time", occasion: "reyes", lastOrderDate: "2026-12-22", daysLeft: 11 });
  assert.deepEqual(arrivalPromise("2026-12-23", "hardcover"), { kind: "late", occasion: "christmas" }, "PDF still in time for Christmas");
  assert.deepEqual(arrivalPromise("2026-12-30", "hardcover"), { kind: "late", occasion: "reyes" });
  assert.equal(arrivalPromise("2027-01-06", "hardcover"), null, "season over on 6 Jan");
}
console.log("arrival promise ✓");
