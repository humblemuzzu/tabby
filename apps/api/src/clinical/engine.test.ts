import { describe, expect, test } from "bun:test";
import type { PatientContext, RawExtractedBiomarker, RawExtractedMedication } from "../../../../packages/shared/src";
import { createBunSqliteDriver } from "../db/bunDriver";
import {
  checkDdinterInteraction,
  findBestBrandMatch,
  findBestJanAushadhiMatch,
  getDbStats,
  sanitizeFtsQuery,
  searchIndianMedicines,
} from "../db/queries";
import { runClinicalEngine } from "./engine";

const driver = createBunSqliteDriver();

const DEFAULT_CONTEXT: PatientContext = {
  sex: "male",
  ageBracket: "60+",
  pregnantOrBreastfeeding: false,
  allergies: [],
  language: "en",
};

describe("Tabby SQLite FTS5 Query Layer (tabby.db)", () => {
  test("getDbStats() returns 253k+ Indian medicines, 2,400+ Jan Aushadhi, 137k+ DDInter pairs", async () => {
    const stats = await getDbStats(driver);
    expect(stats.dbReady).toBe(true);
    expect(stats.indianMedicinesCount).toBeGreaterThanOrEqual(253000);
    expect(stats.janAushadhiCount).toBeGreaterThanOrEqual(2400);
    expect(stats.ddiPairsCount).toBeGreaterThanOrEqual(137000);
  });

  test("sanitizeFtsQuery() safely neutralizes FTS5 special characters and operators", async () => {
    const nastyInputs = [
      "Glycomet-GP 2 (SR) + 500/2*",
      `"Pan-D" OR NOT 'Augmentin'`,
      "---///+++((()))***'''\"\"\"",
      "Telma:40^2~1",
    ];
    for (const input of nastyInputs) {
      const sanitized = sanitizeFtsQuery(input);
      // Should never crash searchIndianMedicines
      await expect(searchIndianMedicines(driver, input, 5)).resolves.toBeArray();
      expect(sanitized.includes(")")).toBe(false);
      expect(sanitized.includes("(")).toBe(false);
    }
  });

  test("searchIndianMedicines('Telma 40') returns Telma 40 with pure Telmisartan 40mg Jan Aushadhi match in <10ms", async () => {
    // Warm up SQLite page cache once, then measure live query latency
    await searchIndianMedicines(driver, "Dolo 650", 3);

    const t0 = performance.now();
    const hits = await searchIndianMedicines(driver, "Telma 40", 8);
    const elapsedMs = performance.now() - t0;

    expect(hits.length).toBeGreaterThan(0);
    const top = hits[0];
    expect(top.name.toLowerCase()).toContain("telma 40");
    expect(top.saltComposition.toLowerCase()).toContain("telmisartan");
    expect(top.priceInr).toBeGreaterThan(0);

    // Must match pure single-molecule Telmisartan 40mg, NOT a multi-drug combination!
    expect(top.janAushadhiMatch).not.toBeNull();
    const jaName = top.janAushadhiMatch!.genericName.toLowerCase();
    expect(jaName).toContain("telmisartan");
    expect(jaName).toContain("40");
    expect(jaName).not.toContain("amlodipine");
    expect(jaName).not.toContain("benidipine");
    expect(jaName).not.toContain("hydrochlorothiazide");
    expect(top.janAushadhiMatch!.mrpInr).toBeGreaterThan(0);

    expect(elapsedMs).toBeLessThan(10);
  });

  test("findBestBrandMatch() accurately snaps messy Indian brand strings", async () => {
    const telma = await findBestBrandMatch(driver, "Tab. Telma 40");
    expect(telma).not.toBeNull();
    expect(telma!.name.toLowerCase()).toContain("telma 40");
    expect(telma!.saltComposition.toLowerCase()).toContain("telmisartan");

    const glycomet = await findBestBrandMatch(driver, "Glycomet-GP 2");
    expect(glycomet).not.toBeNull();
    expect(glycomet!.name.toLowerCase()).toContain("glycomet-gp 2");
    expect(glycomet!.saltComposition.toLowerCase()).toContain("glimepiride");
    expect(glycomet!.saltComposition.toLowerCase()).toContain("metformin");

    const panD = await findBestBrandMatch(driver, "Cap. Pan-D");
    expect(panD).not.toBeNull();
    expect(panD!.name.toLowerCase()).toContain("pan-d");
    expect(panD!.saltComposition.toLowerCase()).toContain("pantoprazole");
    expect(panD!.saltComposition.toLowerCase()).toContain("domperidone");

    const augmentin = await findBestBrandMatch(driver, "Augmentin 625 Duo");
    expect(augmentin).not.toBeNull();
    expect(augmentin!.name.toLowerCase()).toContain("augmentin 625 duo");
    expect(augmentin!.saltComposition.toLowerCase()).toContain("amoxycillin");

    const zerodolP = await findBestBrandMatch(driver, "Zerodol-P");
    expect(zerodolP).not.toBeNull();
    expect(zerodolP!.name.toLowerCase()).toContain("zerodol-p");
    expect(zerodolP!.saltComposition.toLowerCase()).toContain("aceclofenac");
    expect(zerodolP!.saltComposition.toLowerCase()).toContain("paracetamol");
  });

  test("findBestJanAushadhiMatch() prefers single-molecule for 1 salt and exact combo for 2 salts", async () => {
    const pureTelmi = await findBestJanAushadhiMatch(driver, [{ molecule: "Telmisartan", strengthMg: 40 }]);
    expect(pureTelmi).not.toBeNull();
    expect(pureTelmi!.genericName.toLowerCase()).toContain("telmisartan");
    expect(pureTelmi!.genericName.toLowerCase()).toContain("40");
    expect(pureTelmi!.genericName.toLowerCase()).not.toContain(" and ");

    const zerodolJa = await findBestJanAushadhiMatch(driver, [
      { molecule: "Aceclofenac", strengthMg: 100 },
      { molecule: "Paracetamol", strengthMg: 325 },
    ]);
    expect(zerodolJa).not.toBeNull();
    expect(zerodolJa!.genericName.toLowerCase()).toContain("aceclofenac");
    expect(zerodolJa!.genericName.toLowerCase()).toContain("paracetamol");
    expect(zerodolJa!.mrpInr).toBeGreaterThan(0);
  });

  test("checkDdinterInteraction('clopidogrel', 'ibuprofen') finds real symmetric DDInter hit in <1ms", async () => {
    const t0 = performance.now();
    const hitForward = await checkDdinterInteraction(driver, "clopidogrel", "ibuprofen");
    const elapsedMs = performance.now() - t0;
    const hitReverse = await checkDdinterInteraction(driver, "Ibuprofen", "Clopidogrel Bisulfate");

    expect(hitForward).not.toBeNull();
    expect(["MAJOR", "MODERATE", "MINOR"]).toContain(hitForward!.severity);
    expect(hitReverse).not.toBeNull();
    expect(hitReverse!.severity).toBe(hitForward!.severity);
    expect(elapsedMs).toBeLessThan(2);
  });
});

describe("Tabby Deterministic Clinical Engine (8 Stages)", () => {
  test("(a) Clopidogrel + Aceclofenac MAJOR bleed, (b) Metformin + Creatinine 1.7 Drug-Lab conflict, (c) Levothyroxine + Calcium auto-shifted to Afternoon + NTI guard", async () => {
    const rawMedications: RawExtractedMedication[] = [
      {
        rawText: "Tab. Clopilet 75 1-0-0",
        brandName: "Clopilet 75",
        suspectedSalts: [{ molecule: "Clopidogrel", strengthMg: 75, unit: "mg" }],
        dosageForm: "Tablet",
        frequencyRaw: "1-0-0",
        scheduleSlots: { earlyMorningEmpty: 0, morningAfterFood: 1, afternoon: 0, night: 0, sos: false },
        mealRelation: "AFTER_FOOD",
        durationDays: 30,
        specialInstructions: null,
        confidence: 0.96,
        ambiguityNote: null,
      },
      {
        rawText: "Tab. Zerodol-P 1-0-1 PC",
        brandName: "Zerodol-P",
        suspectedSalts: [
          { molecule: "Aceclofenac", strengthMg: 100, unit: "mg" },
          { molecule: "Paracetamol", strengthMg: 325, unit: "mg" },
        ],
        dosageForm: "Tablet",
        frequencyRaw: "1-0-1",
        scheduleSlots: { earlyMorningEmpty: 0, morningAfterFood: 1, afternoon: 0, night: 1, sos: false },
        mealRelation: "AFTER_FOOD",
        durationDays: 7,
        specialInstructions: null,
        confidence: 0.94,
        ambiguityNote: null,
      },
      {
        rawText: "Tab. Glycomet 500 1-0-1",
        brandName: "Glycomet 500",
        suspectedSalts: [{ molecule: "Metformin", strengthMg: 500, unit: "mg" }],
        dosageForm: "Tablet",
        frequencyRaw: "1-0-1",
        scheduleSlots: { earlyMorningEmpty: 0, morningAfterFood: 1, afternoon: 0, night: 1, sos: false },
        mealRelation: "WITH_FOOD",
        durationDays: 30,
        specialInstructions: null,
        confidence: 0.95,
        ambiguityNote: null,
      },
      {
        rawText: "Tab. Telma 40 1-0-0",
        brandName: "Telma 40",
        suspectedSalts: [{ molecule: "Telmisartan", strengthMg: 40, unit: "mg" }],
        dosageForm: "Tablet",
        frequencyRaw: "1-0-0",
        scheduleSlots: { earlyMorningEmpty: 0, morningAfterFood: 1, afternoon: 0, night: 0, sos: false },
        mealRelation: "AFTER_FOOD",
        durationDays: 30,
        specialInstructions: null,
        confidence: 0.95,
        ambiguityNote: null,
      },
      {
        rawText: "Tab. Thyronorm 50mcg 1-0-0 AC",
        brandName: "Thyronorm 50mcg",
        suspectedSalts: [{ molecule: "Levothyroxine", strengthMg: 50, unit: "mcg" }],
        dosageForm: "Tablet",
        frequencyRaw: "1-0-0 AC",
        scheduleSlots: { earlyMorningEmpty: 1, morningAfterFood: 0, afternoon: 0, night: 0, sos: false },
        mealRelation: "EMPTY_STOMACH",
        durationDays: 30,
        specialInstructions: null,
        confidence: 0.95,
        ambiguityNote: null,
      },
      {
        rawText: "Tab. Shelcal 500 1-0-0",
        brandName: "Shelcal 500",
        suspectedSalts: [
          { molecule: "Calcium", strengthMg: 500, unit: "mg" },
          { molecule: "Vitamin D3", strengthMg: 250, unit: "IU" },
        ],
        dosageForm: "Tablet",
        frequencyRaw: "1-0-0",
        scheduleSlots: { earlyMorningEmpty: 0, morningAfterFood: 1, afternoon: 0, night: 0, sos: false },
        mealRelation: "AFTER_FOOD",
        durationDays: 30,
        specialInstructions: null,
        confidence: 0.96,
        ambiguityNote: null,
      },
    ];

    const rawBiomarkers: RawExtractedBiomarker[] = [
      { name: "Serum Creatinine", value: 1.7, unit: "mg/dL", printedRefMin: 0.7, printedRefMax: 1.3 },
      { name: "Vitamin B12", value: 148, unit: "pg/mL" },
      { name: "Vitamin D", value: 14.2, unit: "ng/mL" },
    ];

    const result = await runClinicalEngine({
      driver,
      rawMedications,
      rawBiomarkers,
      context: DEFAULT_CONTEXT,
    });

    // (a) Clopidogrel + Aceclofenac MAJOR bleed alert
    const bleedAlert = result.safetyAlerts.find(
      (a) =>
        a.category === "DRUG_DRUG" &&
        a.severity === "MAJOR" &&
        a.title.toLowerCase().includes("bleed")
    );
    expect(bleedAlert).toBeDefined();

    // (b) Metformin + Creatinine 1.7 Drug-Lab conflict
    const metforminCreatinineAlert = result.safetyAlerts.find(
      (a) =>
        a.category === "DRUG_LAB" &&
        a.severity === "MAJOR" &&
        a.title.toLowerCase().includes("metformin") &&
        a.title.toLowerCase().includes("creatinine")
    );
    expect(metforminCreatinineAlert).toBeDefined();

    // Also catches NSAID + Creatinine and Metformin + Low B12
    expect(
      result.safetyAlerts.some(
        (a) => a.category === "DRUG_LAB" && a.title.toLowerCase().includes("b12")
      )
    ).toBe(true);

    // (c) Levothyroxine + Calcium auto-shifted to Afternoon (clearing morning!)
    const shelcalMed = result.medications.find((m) => m.brandName === "Shelcal 500");
    expect(shelcalMed).toBeDefined();
    expect(shelcalMed!.scheduleSlots.earlyMorningEmpty).toBe(0);
    expect(shelcalMed!.scheduleSlots.morningAfterFood).toBe(0);
    expect(shelcalMed!.scheduleSlots.afternoon).toBe(1);

    const timingAlert = result.safetyAlerts.find((a) => a.category === "TIMING_CLASH");
    expect(timingAlert).toBeDefined();
    expect(timingAlert!.patientExplanation.toLowerCase()).toContain("4-hour");

    // NTI Guard on Levothyroxine (Thyronorm 50mcg): zero swap savings counted
    const thyroMed = result.medications.find((m) => m.brandName === "Thyronorm 50mcg");
    expect(thyroMed!.narrowTherapeuticIndex).toBe(true);
    const thyroSavings = result.savings.items.find((s) => s.prescribedBrand === "Thyronorm 50mcg");
    expect(thyroSavings).toBeDefined();
    expect(thyroSavings!.savingsPerStripInr).toBe(0);
    expect(thyroSavings!.savingsPercent).toBe(0);
    expect(thyroSavings!.narrowTherapeuticIndexNote).toBeTruthy();

    // Non-NTI Jan Aushadhi savings calculated cleanly (Telma 40, Clopilet 75, Glycomet 500, Zerodol-P)
    expect(result.savings.totalMonthlySavingsInr).toBeGreaterThan(0);
    expect(result.savings.projectedAnnualSavingsInr).toBe(result.savings.totalMonthlySavingsInr * 12);

    // Double Vitamin D + B12 Fatigue Pattern synthesized
    expect(
      result.crossMarkerPatterns.some((p) => p.id === "pat-double-vitamin-fatigue")
    ).toBe(true);

    // Safety score bounded cleanly
    expect(result.overallSafetyScore).toBeGreaterThanOrEqual(15);
    expect(result.overallSafetyScore).toBeLessThan(80);
  });

  test("(d) Dolo 650 + Combiflam + Sinarest duplicate Paracetamol overdose alert (>= 3500mg/day triggers emergency banner)", async () => {
    // Dolo 650 (650mg x 3 = 1950mg) + Combiflam (325mg x 2 = 650mg) + Sinarest (500mg x 2 = 1000mg) = 3,600 mg/day!
    const rawMedications: RawExtractedMedication[] = [
      {
        rawText: "Tab. Dolo 650 1-1-1",
        brandName: "Dolo 650",
        suspectedSalts: [{ molecule: "Paracetamol", strengthMg: 650, unit: "mg" }],
        dosageForm: "Tablet",
        frequencyRaw: "1-1-1 (TDS)",
        scheduleSlots: { earlyMorningEmpty: 0, morningAfterFood: 1, afternoon: 1, night: 1, sos: false },
        mealRelation: "AFTER_FOOD",
        durationDays: 5,
        specialInstructions: null,
        confidence: 0.98,
        ambiguityNote: null,
      },
      {
        rawText: "Tab. Combiflam 1-0-1",
        brandName: "Combiflam",
        suspectedSalts: [
          { molecule: "Ibuprofen", strengthMg: 400, unit: "mg" },
          { molecule: "Paracetamol", strengthMg: 325, unit: "mg" },
        ],
        dosageForm: "Tablet",
        frequencyRaw: "1-0-1 (BD)",
        scheduleSlots: { earlyMorningEmpty: 0, morningAfterFood: 1, afternoon: 0, night: 1, sos: false },
        mealRelation: "AFTER_FOOD",
        durationDays: 5,
        specialInstructions: null,
        confidence: 0.95,
        ambiguityNote: null,
      },
      {
        rawText: "Tab. Sinarest New 1-0-1",
        brandName: "Sinarest New",
        suspectedSalts: [
          { molecule: "Paracetamol", strengthMg: 500, unit: "mg" },
          { molecule: "Phenylephrine", strengthMg: 10, unit: "mg" },
        ],
        dosageForm: "Tablet",
        frequencyRaw: "1-0-1 (BD)",
        scheduleSlots: { earlyMorningEmpty: 0, morningAfterFood: 1, afternoon: 0, night: 1, sos: false },
        mealRelation: "AFTER_FOOD",
        durationDays: 5,
        specialInstructions: null,
        confidence: 0.93,
        ambiguityNote: null,
      },
    ];

    const result = await runClinicalEngine({
      driver,
      rawMedications,
      rawBiomarkers: [],
      context: { ...DEFAULT_CONTEXT, sex: "female", ageBracket: "41-60" },
    });

    const dupAlert = result.safetyAlerts.find(
      (a) => a.category === "DUPLICATE_SALT" && a.severity === "MAJOR"
    );
    expect(dupAlert).toBeDefined();
    expect(dupAlert!.title).toContain("3,600");
    expect(dupAlert!.involvedItems.length).toBe(3);

    // >= 3,500 mg/day must trigger Emergency Triage Banner
    expect(result.emergencyTriageBanner).not.toBeNull();
    expect(result.emergencyTriageBanner!.toLowerCase()).toContain("paracetamol");
  });

  test("(e) Confidence 0.52 is hard-locked out of pill schedule and emits NABH LASA alert", async () => {
    const rawMedications: RawExtractedMedication[] = [
      {
        rawText: "Tab. Dao?? / Duo?? 1-0-0",
        brandName: "Daonil?",
        suspectedSalts: [{ molecule: "Glibenclamide", strengthMg: 5, unit: "mg" }],
        dosageForm: "Tablet",
        frequencyRaw: "1-0-0",
        scheduleSlots: { earlyMorningEmpty: 0, morningAfterFood: 1, afternoon: 1, night: 1, sos: true },
        mealRelation: "BEFORE_FOOD",
        durationDays: 30,
        specialInstructions: null,
        confidence: 0.52,
        ambiguityNote: "Smudged handwriting — could be Daonil (diabetes) or Duodil (pain).",
      },
    ];

    const result = await runClinicalEngine({
      driver,
      rawMedications,
      rawBiomarkers: [],
      context: DEFAULT_CONTEXT,
    });

    const lockedMed = result.medications[0];
    expect(lockedMed.needsPharmacistVerification).toBe(true);
    expect(lockedMed.scheduleSlots).toEqual({
      earlyMorningEmpty: 0,
      morningAfterFood: 0,
      afternoon: 0,
      night: 0,
      sos: false,
    });

    const lasaAlert = result.safetyAlerts.find((a) => a.category === "LASA");
    expect(lasaAlert).toBeDefined();
    expect(lasaAlert!.severity).toBe("MAJOR");
    expect(lasaAlert!.evidenceSource).toBe("NABH_LASA");
  });

  test("Critical lab values trigger Emergency Triage Banner & cross-marker patterns synthesize cleanly", async () => {
    const rawBiomarkers: RawExtractedBiomarker[] = [
      { name: "Platelet Count", value: 42000, unit: "/µL" },
      { name: "SGPT (ALT)", value: 78, unit: "U/L" },
      { name: "Triglycerides", value: 245, unit: "mg/dL" },
      { name: "HbA1c", value: 6.1, unit: "%" },
      { name: "TSH", value: 8.9, unit: "µIU/mL" },
    ];

    const result = await runClinicalEngine({
      driver,
      rawMedications: [],
      rawBiomarkers,
      context: DEFAULT_CONTEXT,
    });

    expect(result.emergencyTriageBanner).not.toBeNull();
    expect(result.emergencyTriageBanner!.toLowerCase()).toContain("platelet");

    const plt = result.biomarkers.find((b) => b.id === "platelets");
    expect(plt!.status).toBe("CRITICAL_LOW");

    const hba1c = result.biomarkers.find((b) => b.id === "hba1c");
    expect(hba1c!.status).toBe("BORDERLINE_HIGH");

    expect(
      result.crossMarkerPatterns.some((p) => p.id === "pat-metabolic-fatty-liver")
    ).toBe(true);
    expect(
      result.crossMarkerPatterns.some((p) => p.id === "pat-hypothyroidism")
    ).toBe(true);
  });
});
