import type { BiomarkerPanel, SeverityLevel } from "./types";

// Indian INN -> USAN Drug Name Mapper for OpenFDA / NIH RxNorm accuracy
export const INDIAN_TO_USAN_MAP: Record<string, string> = {
  paracetamol: "acetaminophen",
  acetaminophen: "acetaminophen",
  amoxycillin: "amoxicillin",
  amoxicillin: "amoxicillin",
  salbutamol: "albuterol",
  levosalbutamol: "levalbuterol",
  adrenaline: "epinephrine",
  noradrenaline: "norepinephrine",
  frusemide: "furosemide",
  glibenclamide: "glyburide",
  lignocaine: "lidocaine",
  pethidine: "meperidine",
  mecobalamin: "methylcobalamin",
  cholecalciferol: "vitamin d3",
  thyroxine: "levothyroxine",
  "clavulanic acid": "clavulanate",
};

// Narrow Therapeutic Index (NTI) Drugs — Never swap brands casually without MD sign-off
export const NARROW_THERAPEUTIC_INDEX_MOLECULES = [
  "levothyroxine",
  "warfarin",
  "phenytoin",
  "carbamazepine",
  "digoxin",
  "lithium",
  "theophylline",
  "tacrolimus",
  "cyclosporine",
  "acenocoumarol",
];

// NABH Look-Alike Sound-Alike (LASA) High-Risk Registry (Tall-Man Lettering)
export interface LasaRule {
  id: string;
  triggerTerms: string[];
  tallManLabel: string;
  confusedWith: string;
  warning: string;
}

export const NABH_LASA_RULES: LasaRule[] = [
  {
    id: "LASA-01",
    triggerTerms: ["daonil", "glibenclamide", "glyburide"],
    tallManLabel: "DAO-nil (Glibenclamide — Diabetes)",
    confusedWith: "DUO-dil (Pain Reliever)",
    warning: "High-alert NABH LASA drug: confirm diabetes strip spelling carefully to prevent severe low-sugar coma.",
  },
  {
    id: "LASA-02",
    triggerTerms: ["metformin", "glycomet"],
    tallManLabel: "MET-formin (Diabetes)",
    confusedWith: "METO-prolol (Heart/BP Beta-Blocker)",
    warning: "Common Indian handwriting mix-up between Metformin and Metoprolol — verify exact printed strip salt.",
  },
  {
    id: "LASA-03",
    triggerTerms: ["metoprolol", "betaloc", "metolar", "prolomet"],
    tallManLabel: "METO-prolol (Heart/BP)",
    confusedWith: "MET-formin (Diabetes)",
    warning: "NABH LASA Alert: verify Metoprolol (heart/BP) vs Metformin (sugar). Never stop beta-blockers abruptly.",
  },
  {
    id: "LASA-04",
    triggerTerms: ["losar", "losartan"],
    tallManLabel: "LOS-ar (Losartan — BP)",
    confusedWith: "LAS-ix (Furosemide — Strong Diuretic)",
    warning: "NABH LASA Alert: Losar (BP pill) is frequently misread as Lasix (strong water pill).",
  },
  {
    id: "LASA-05",
    triggerTerms: ["amlodipine", "amlong", "stamlo", "amlokind"],
    tallManLabel: "amloDIPINE (Verify 2.5mg vs 5mg vs 10mg)",
    confusedWith: "Same-brand look-alike strength strips",
    warning: "NABH Packaging Alert: 2.5mg, 5mg, and 10mg strips look nearly identical — double-check the mg number.",
  },
  {
    id: "LASA-06",
    triggerTerms: ["levothyroxine", "thyronorm", "eltroxin", "thyrox"],
    tallManLabel: "levoTHYROXINE (Verify mcg strength!)",
    confusedWith: "25mcg vs 50mcg vs 75mcg vs 100mcg look-alike bottles",
    warning: "Precision-dose hormone (NTI): verify exact mcg strength and keep brand consistent unless doctor approves.",
  },
  {
    id: "LASA-07",
    triggerTerms: ["clonazepam", "clozapine"],
    tallManLabel: "clonAZEPAM vs clozAPINE",
    confusedWith: "Antipsychotic vs Anxiety/Seizure pill",
    warning: "Critical NABH LASA pair — verify exact molecule printed on strip before taking.",
  },
  {
    id: "LASA-08",
    triggerTerms: ["humulin", "humalog"],
    tallManLabel: "HUMU-lin vs HUMA-log",
    confusedWith: "Regular/NPH vs Rapid-Acting Insulin",
    warning: "High-alert insulin LASA pair — taking rapid insulin by mistake causes immediate hypoglycemic shock.",
  },
  {
    id: "LASA-09",
    triggerTerms: ["ceftriaxone", "cefotaxime"],
    tallManLabel: "cefTRIAXONE vs cefOTAXIME",
    confusedWith: "Sound-alike Cephalosporin antibiotics",
    warning: "NABH sound-alike antibiotic pair — confirm exact name and dosing interval.",
  },
  {
    id: "LASA-10",
    triggerTerms: ["hydralazine", "hydroxyzine"],
    tallManLabel: "hydrALAZINE vs hydrOXYIZINE",
    confusedWith: "BP vasodilator vs Allergy antihistamine",
    warning: "Classic NABH Tall-Man pair — confirm whether prescribed for Blood Pressure or Allergy/Itching.",
  },
];

// Curated High-Impact Indian Clinical Rules (Supplements 244k DDInter pairs with plain-English + Drug-Lab intelligence)
export interface CuratedDdiRule {
  id: string;
  severity: SeverityLevel;
  drugA: string[];
  drugB: string[];
  title: string;
  mechanism: string;
  patientExplanation: string;
  doctorQuestion: string;
}

export const CURATED_INDIAN_DDI_RULES: CuratedDdiRule[] = [
  {
    id: "IND-DDI-001",
    severity: "MAJOR",
    drugA: ["clopidogrel"],
    drugB: ["ibuprofen", "diclofenac", "aceclofenac", "naproxen", "mefenamic acid", "ketorolac", "piroxicam"],
    title: "High Risk of Stomach & Internal Bleeding",
    mechanism: "Additive antiplatelet inhibition combined with NSAID-induced gastric mucosal injury.",
    patientExplanation:
      "Taking painkillers like Ibuprofen, Diclofenac, or Aceclofenac while on Clopidogrel (a blood thinner) sharply raises the risk of severe stomach ulcers and bleeding.",
    doctorQuestion:
      "I am taking Clopidogrel daily — is this painkiller safe for me, or should I use a stomach-safe alternative?",
  },
  {
    id: "IND-DDI-002",
    severity: "MAJOR",
    drugA: ["aspirin"],
    drugB: ["ibuprofen", "diclofenac", "aceclofenac", "naproxen"],
    title: "Stomach Bleed Risk & Reduced Heart Protection",
    mechanism: "NSAIDs compound GI hemorrhage risk and competitively block low-dose Aspirin's COX-1 platelet binding.",
    patientExplanation:
      "Mixing regular NSAID painkillers with low-dose Aspirin increases stomach bleeding risk and can weaken Aspirin's heart-protective effect.",
    doctorQuestion:
      "Since I take daily Aspirin/Ecosprin, what is the safest pain option for me?",
  },
  {
    id: "IND-DDI-003",
    severity: "MAJOR",
    drugA: ["telmisartan", "losartan", "olmesartan", "ramipril", "enalapril"],
    drugB: ["ibuprofen", "diclofenac", "aceclofenac", "naproxen"],
    title: "Kidney Strain & Weakened BP Control ('Triple Whammy' Risk)",
    mechanism: "ARBs/ACEIs dilate efferent arterioles while NSAIDs constrict afferent arterioles, reducing glomerular filtration.",
    patientExplanation:
      "NSAID painkillers can raise your blood pressure and put sudden strain on your kidneys alongside BP tablets like Telmisartan or Losartan.",
    doctorQuestion:
      "Is this painkiller safe with my BP tablet, and should we check my kidney function?",
  },
  {
    id: "IND-DDI-004",
    severity: "MODERATE",
    drugA: ["clopidogrel"],
    drugB: ["omeprazole", "esomeprazole"],
    title: "Acidity Capsule Can Weaken Your Blood Thinner",
    mechanism: "Omeprazole strongly inhibits hepatic CYP2C19 needed to convert Clopidogrel to its active metabolite.",
    patientExplanation:
      "Omeprazole can block your body from properly activating Clopidogrel. Doctors commonly prefer Pantoprazole instead alongside Clopidogrel.",
    doctorQuestion:
      "Should I switch from Omeprazole to Pantoprazole so it does not interfere with my Clopidogrel?",
  },
  {
    id: "IND-DDI-005",
    severity: "MODERATE",
    drugA: ["levothyroxine"],
    drugB: ["calcium", "elemental calcium", "calcium carbonate", "iron", "ferrous", "sucralfate", "aluminum hydroxide", "magnesium hydroxide"],
    title: "Calcium / Iron Blocks Thyroid Pill Absorption (4-Hour Gap Required)",
    mechanism: "Divalent/trivalent cations bind Levothyroxine in the gut, cutting absorption by up to 50%.",
    patientExplanation:
      "Calcium or Iron taken near your thyroid pill traps it in the stomach so it cannot work. Matra automatically schedules Calcium at least 4 hours later (After Lunch)!",
    doctorQuestion:
      "Confirming I should take my Thyroid pill early morning empty stomach and keep Calcium/Iron 4+ hours later after lunch.",
  },
  {
    id: "IND-DDI-006",
    severity: "MODERATE",
    drugA: ["ciprofloxacin", "levofloxacin", "ofloxacin", "doxycycline"],
    drugB: ["calcium", "elemental calcium", "iron", "zinc", "aluminum hydroxide", "magnesium hydroxide"],
    title: "Antibiotic Absorption Blocked (2-Hour Separation Needed)",
    mechanism: "Metal cations chelate fluoroquinolones and tetracyclines into non-absorbable complexes.",
    patientExplanation:
      "Taking Calcium, Iron, Zinc, antacids, or milk together with this antibiotic stops it from reaching your bloodstream.",
    doctorQuestion:
      "Confirming I should keep a strict 2-hour gap between this antibiotic and milk/supplements.",
  },
  {
    id: "IND-DDI-007",
    severity: "MAJOR",
    drugA: ["azithromycin", "levofloxacin", "ondansetron"],
    drugB: ["domperidone"],
    title: "Additive Heart Rhythm (QT Prolongation) Caution",
    mechanism: "Combined hERG potassium channel blockade can prolong cardiac QT interval.",
    patientExplanation:
      "Domperidone (hidden inside Pan-D / Pantocid DSR) combined with Azithromycin or Levofloxacin can occasionally affect heart electrical rhythm, especially in seniors.",
    doctorQuestion:
      "Since Pan-D contains Domperidone and I am also taking Azithromycin/Levofloxacin, is plain Pantoprazole safer for me right now?",
  },
  {
    id: "IND-DDI-008",
    severity: "MAJOR",
    drugA: ["telmisartan", "losartan", "ramipril", "enalapril"],
    drugB: ["spironolactone", "potassium chloride", "eplerenone"],
    title: "Dangerously High Blood Potassium (Hyperkalemia) Risk",
    mechanism: "Dual RAAS/aldosterone inhibition impairs renal potassium excretion.",
    patientExplanation:
      "Both medicines cause your body to retain potassium. High blood potassium can disturb heart rhythm — periodic electrolyte tests are important.",
    doctorQuestion:
      "When should I check my Serum Potassium next while taking these two medicines together?",
  },
  {
    id: "IND-DDI-009",
    severity: "MAJOR",
    drugA: ["glimepiride", "gliclazide", "glibenclamide", "insulin"],
    drugB: ["metoprolol", "atenolol", "propranolol", "bisoprolol"],
    title: "Masked Low Blood Sugar Warning Signs",
    mechanism: "Beta-blockers blunt adrenergic tremor and palpitation cues during hypoglycemia (sweating remains).",
    patientExplanation:
      "Your heart/BP beta-blocker can hide normal shaking or fast heartbeat warnings of low sugar. Watch for sudden sweating or dizziness.",
    doctorQuestion:
      "What low-sugar warning signs should I watch closely since I take both a beta-blocker and a diabetes medicine?",
  },
  {
    id: "IND-DDI-010",
    severity: "MAJOR",
    drugA: ["atorvastatin", "simvastatin"],
    drugB: ["clarithromycin", "erythromycin", "itraconazole", "ketoconazole"],
    title: "Severe Muscle Toxicity (Rhabdomyolysis) Risk",
    mechanism: "Strong CYP3A4 inhibition dramatically spikes statin plasma concentrations.",
    patientExplanation:
      "This antibiotic/antifungal blocks your liver from clearing your cholesterol statin, risking severe muscle pain and kidney strain.",
    doctorQuestion:
      "Should I pause my statin temporarily while completing this antibiotic/antifungal course?",
  },
];

// Cross-Document Drug <-> Blood Lab Conflict Rules (The Killer Breakthrough Engine!)
export interface DrugLabRule {
  id: string;
  severity: SeverityLevel;
  drugs: string[];
  biomarkerMatch: string[];
  operator: ">" | "<";
  threshold: number;
  title: string;
  mechanism: string;
  patientExplanation: string;
  doctorQuestion: string;
}

export const DRUG_LAB_CONFLICT_RULES: DrugLabRule[] = [
  {
    id: "DLAB-001",
    severity: "MAJOR",
    drugs: ["metformin"],
    biomarkerMatch: ["serum creatinine", "creatinine"],
    operator: ">",
    threshold: 1.5,
    title: "Metformin + Elevated Kidney Creatinine Alert",
    mechanism: "Impaired renal clearance increases risk of Metformin accumulation and lactic acidosis.",
    patientExplanation:
      "Your blood report shows elevated Serum Creatinine (kidneys filtering slower). Because Metformin exits through the kidneys, ask your doctor promptly whether your dose or eGFR needs review.",
    doctorQuestion:
      "My Serum Creatinine is elevated on my new blood report — should my Metformin dose be adjusted or checked with eGFR?",
  },
  {
    id: "DLAB-002",
    severity: "MODERATE",
    drugs: ["metformin"],
    biomarkerMatch: ["vitamin b12", "b12"],
    operator: "<",
    threshold: 200,
    title: "Metformin-Linked Vitamin B12 Deficiency Detected",
    mechanism: "Long-term Metformin interferes with calcium-dependent ileal B12 absorption.",
    patientExplanation:
      "Long-term Metformin commonly lowers Vitamin B12 levels, and your blood report confirms low B12 — which causes fatigue and hand/foot tingling that mimics diabetic nerve damage.",
    doctorQuestion:
      "My Vitamin B12 is low while on Metformin — should we start a Methylcobalamin supplement?",
  },
  {
    id: "DLAB-003",
    severity: "MAJOR",
    drugs: ["atorvastatin", "rosuvastatin", "simvastatin"],
    biomarkerMatch: ["sgpt", "alt", "sgpt (alt)"],
    operator: ">",
    threshold: 120,
    title: "Cholesterol Statin + Significantly Elevated Liver Enzyme (SGPT/ALT)",
    mechanism: "Hepatic transaminases > 3x upper limit of normal warrant physician statin review.",
    patientExplanation:
      "Your liver enzyme (SGPT/ALT) is over 3x normal while prescribed a statin. Share this lab report with your doctor promptly before continuing the same dose.",
    doctorQuestion:
      "My SGPT/ALT liver enzyme is raised above 120 U/L — should we adjust my statin or repeat LFT?",
  },
  {
    id: "DLAB-004",
    severity: "MAJOR",
    drugs: ["ibuprofen", "diclofenac", "aceclofenac", "naproxen", "mefenamic acid"],
    biomarkerMatch: ["serum creatinine", "creatinine"],
    operator: ">",
    threshold: 1.3,
    title: "NSAID Painkiller + Elevated Kidney Creatinine Danger",
    mechanism: "Prostaglandin inhibition reduces renal blood flow, risking acute kidney injury.",
    patientExplanation:
      "Your blood report shows elevated kidney creatinine. NSAID painkillers reduce blood flow to the kidneys and can worsen kidney strain quickly.",
    doctorQuestion:
      "Because my Creatinine is above normal, what kidney-safe pain relief should I use instead of this NSAID?",
  },
  {
    id: "DLAB-005",
    severity: "MAJOR",
    drugs: ["telmisartan", "losartan", "ramipril", "enalapril", "spironolactone"],
    biomarkerMatch: ["potassium", "serum potassium", "k+"],
    operator: ">",
    threshold: 5.0,
    title: "BP Medicine + Elevated Blood Potassium Alert",
    mechanism: "RAAS blockers reduce aldosterone-mediated potassium excretion, compounding hyperkalemia.",
    patientExplanation:
      "Your blood potassium is already above normal while taking a medicine that raises potassium further. Contact your doctor promptly to review electrolytes.",
    doctorQuestion:
      "My Serum Potassium is high on my report — should we adjust my BP tablet or dietary potassium?",
  },
  {
    id: "DLAB-006",
    severity: "MAJOR",
    drugs: ["aspirin", "clopidogrel", "warfarin"],
    biomarkerMatch: ["platelet", "platelet count", "platelets"],
    operator: "<",
    threshold: 100000,
    title: "Blood Thinner + Low Platelets (High Bleeding Risk)",
    mechanism: "Thrombocytopenia compounded by antiplatelet/anticoagulant therapy increases spontaneous hemorrhage risk.",
    patientExplanation:
      "Your platelet count is below 1,00,000/µL while on a blood thinner (especially critical during Indian fever/dengue season!). Consult your doctor urgently.",
    doctorQuestion:
      "My platelet count is low while taking a blood thinner — should I hold or adjust it until platelets recover?",
  },
  {
    id: "DLAB-007",
    severity: "MODERATE",
    drugs: ["paracetamol", "acetaminophen"],
    biomarkerMatch: ["sgpt", "alt", "sgpt (alt)", "sgot", "ast"],
    operator: ">",
    threshold: 80,
    title: "Paracetamol Caution With Elevated Liver Enzymes",
    mechanism: "Reduced hepatic glutathione reserve narrows safe daily acetaminophen margin.",
    patientExplanation:
      "Your liver enzymes are elevated, so your liver is already working hard. Keep Paracetamol strictly minimal (under 2,000 mg/day) unless cleared by your doctor.",
    doctorQuestion:
      "Since my liver enzymes are raised, what is my safe maximum daily limit for Paracetamol?",
  },
];

// Complete ICMR / NABL Aligned Indian Pathology Biomarker Reference Registry (35+ Core Markers)
export interface BiomarkerRefSpec {
  id: string;
  panel: BiomarkerPanel;
  canonicalName: string;
  aliases: string[];
  unit: string;
  maleMin: number | null;
  maleMax: number | null;
  femaleMin: number | null;
  femaleMax: number | null;
  criticalLow?: number;
  criticalHigh?: number;
  plainEnglishMeaning: string;
}

export const ICMR_BIOMARKER_SPECS: BiomarkerRefSpec[] = [
  { id: "hb", panel: "CBC", canonicalName: "Hemoglobin (Hb)", aliases: ["hemoglobin", "hb", "haemoglobin"], unit: "g/dL", maleMin: 13.0, maleMax: 17.0, femaleMin: 12.0, femaleMax: 15.0, criticalLow: 8.0, criticalHigh: 19.0, plainEnglishMeaning: "Oxygen-carrying protein in red blood cells; low levels cause anemia and fatigue." },
  { id: "wbc", panel: "CBC", canonicalName: "Total WBC (TLC)", aliases: ["wbc", "total wbc", "tlc", "total leukocyte count"], unit: "/µL", maleMin: 4000, maleMax: 11000, femaleMin: 4000, femaleMax: 11000, criticalLow: 2000, criticalHigh: 20000, plainEnglishMeaning: "Infection-fighting immune cells; high counts often point to infection or inflammation." },
  { id: "platelets", panel: "CBC", canonicalName: "Platelet Count", aliases: ["platelet", "platelets", "platelet count", "plt"], unit: "/µL", maleMin: 150000, maleMax: 400000, femaleMin: 150000, femaleMax: 400000, criticalLow: 50000, criticalHigh: 800000, plainEnglishMeaning: "Clotting cells that stop bleeding (vital to monitor during viral fevers & dengue)." },
  { id: "rbc", panel: "CBC", canonicalName: "RBC Count", aliases: ["rbc", "rbc count", "red blood cell"], unit: "million/µL", maleMin: 4.5, maleMax: 5.9, femaleMin: 4.0, femaleMax: 5.2, criticalLow: 3.0, plainEnglishMeaning: "Total red blood cells carrying oxygen across the body." },
  { id: "pcv", panel: "CBC", canonicalName: "PCV / Hematocrit", aliases: ["pcv", "hematocrit", "hct", "packed cell volume"], unit: "%", maleMin: 41, maleMax: 53, femaleMin: 36, femaleMax: 46, criticalLow: 25, criticalHigh: 58, plainEnglishMeaning: "Percentage of your blood volume made up of red blood cells." },
  { id: "mcv", panel: "CBC", canonicalName: "MCV", aliases: ["mcv", "mean corpuscular volume"], unit: "fL", maleMin: 80, maleMax: 100, femaleMin: 80, femaleMax: 100, criticalLow: 68, criticalHigh: 112, plainEnglishMeaning: "Average size of red blood cells (Low suggests Iron deficiency; High suggests Vitamin B12 deficiency)." },
  { id: "mch", panel: "CBC", canonicalName: "MCH", aliases: ["mch", "mean corpuscular hemoglobin"], unit: "pg", maleMin: 27, maleMax: 33, femaleMin: 27, femaleMax: 33, plainEnglishMeaning: "Average amount of hemoglobin inside each red blood cell." },
  { id: "mchc", panel: "CBC", canonicalName: "MCHC", aliases: ["mchc"], unit: "g/dL", maleMin: 31.5, maleMax: 36.0, femaleMin: 31.5, femaleMax: 36.0, plainEnglishMeaning: "Concentration of hemoglobin inside red blood cells." },
  { id: "hba1c", panel: "Diabetes", canonicalName: "HbA1c", aliases: ["hba1c", "glycated hemoglobin", "glycosylated hemoglobin", "a1c"], unit: "%", maleMin: 4.0, maleMax: 5.6, femaleMin: 4.0, femaleMax: 5.6, criticalHigh: 9.0, plainEnglishMeaning: "Your 3-month average blood sugar (5.7–6.4% is Prediabetes; ≥6.5% is Diabetes range)." },
  { id: "fbs", panel: "Diabetes", canonicalName: "Fasting Blood Sugar (FBS)", aliases: ["fbs", "fasting blood sugar", "fasting glucose", "blood sugar fasting"], unit: "mg/dL", maleMin: 70, maleMax: 100, femaleMin: 70, femaleMax: 100, criticalLow: 55, criticalHigh: 250, plainEnglishMeaning: "Morning blood sugar after an 8–12 hour fast (100–125 borderline; ≥126 diabetes range)." },
  { id: "ppbs", panel: "Diabetes", canonicalName: "Post-Prandial Sugar (PPBS)", aliases: ["ppbs", "post prandial", "pp blood sugar", "pp glucose"], unit: "mg/dL", maleMin: 70, maleMax: 140, femaleMin: 70, femaleMax: 140, criticalHigh: 300, plainEnglishMeaning: "Blood sugar 2 hours after eating a meal (normal is under 140 mg/dL)." },
  { id: "total_chol", panel: "Lipid", canonicalName: "Total Cholesterol", aliases: ["total cholesterol", "cholesterol total", "cholesterol"], unit: "mg/dL", maleMin: 120, maleMax: 200, femaleMin: 120, femaleMax: 200, criticalHigh: 280, plainEnglishMeaning: "Combined cholesterol circulating in your bloodstream (desirable is under 200 mg/dL)." },
  { id: "triglycerides", panel: "Lipid", canonicalName: "Triglycerides", aliases: ["triglycerides", "tg", "serum triglycerides"], unit: "mg/dL", maleMin: 40, maleMax: 150, femaleMin: 40, femaleMax: 150, criticalHigh: 500, plainEnglishMeaning: "Blood fats closely tied to sugar/refined carbs and fatty liver risk." },
  { id: "hdl", panel: "Lipid", canonicalName: "HDL Cholesterol", aliases: ["hdl", "hdl cholesterol", "good cholesterol"], unit: "mg/dL", maleMin: 40, maleMax: 90, femaleMin: 50, femaleMax: 95, criticalLow: 28, plainEnglishMeaning: "Protective 'good' cholesterol that helps clear excess fat from arteries (higher is better)." },
  { id: "ldl", panel: "Lipid", canonicalName: "LDL Cholesterol", aliases: ["ldl", "ldl cholesterol", "bad cholesterol"], unit: "mg/dL", maleMin: 40, maleMax: 100, femaleMin: 40, femaleMax: 100, criticalHigh: 190, plainEnglishMeaning: "Plaque-forming 'bad' cholesterol (optimal under 100 mg/dL; stricter targets for cardiac patients)." },
  { id: "vldl", panel: "Lipid", canonicalName: "VLDL Cholesterol", aliases: ["vldl", "vldl cholesterol"], unit: "mg/dL", maleMin: 2, maleMax: 30, femaleMin: 2, femaleMax: 30, criticalHigh: 55, plainEnglishMeaning: "Triglyceride-carrying cholesterol fraction." },
  { id: "bilirubin_total", panel: "Liver", canonicalName: "Total Bilirubin", aliases: ["total bilirubin", "bilirubin total", "bilirubin"], unit: "mg/dL", maleMin: 0.2, maleMax: 1.2, femaleMin: 0.2, femaleMax: 1.2, criticalHigh: 3.0, plainEnglishMeaning: "Yellow bile pigment cleared by the liver; high levels cause jaundice." },
  { id: "sgot", panel: "Liver", canonicalName: "SGOT (AST)", aliases: ["sgot", "ast", "sgot (ast)", "aspartate aminotransferase"], unit: "U/L", maleMin: 10, maleMax: 40, femaleMin: 10, femaleMax: 35, criticalHigh: 150, plainEnglishMeaning: "Enzyme found in liver and muscles; rises during liver inflammation or strain." },
  { id: "sgpt", panel: "Liver", canonicalName: "SGPT (ALT)", aliases: ["sgpt", "alt", "sgpt (alt)", "alanine aminotransferase"], unit: "U/L", maleMin: 7, maleMax: 45, femaleMin: 7, femaleMax: 38, criticalHigh: 150, plainEnglishMeaning: "Most liver-specific enzyme; frequently raised in fatty liver or medication strain." },
  { id: "alp", panel: "Liver", canonicalName: "Alkaline Phosphatase (ALP)", aliases: ["alp", "alkaline phosphatase"], unit: "U/L", maleMin: 44, maleMax: 147, femaleMin: 44, femaleMax: 147, criticalHigh: 320, plainEnglishMeaning: "Enzyme linked to bile ducts and bone turnover." },
  { id: "albumin", panel: "Liver", canonicalName: "Serum Albumin", aliases: ["albumin", "serum albumin"], unit: "g/dL", maleMin: 3.5, maleMax: 5.5, femaleMin: 3.5, femaleMax: 5.5, criticalLow: 2.8, plainEnglishMeaning: "Essential protein made by the liver that maintains fluid balance." },
  { id: "creatinine", panel: "Kidney", canonicalName: "Serum Creatinine", aliases: ["creatinine", "serum creatinine", "s. creatinine"], unit: "mg/dL", maleMin: 0.7, maleMax: 1.3, femaleMin: 0.6, femaleMax: 1.1, criticalHigh: 2.0, plainEnglishMeaning: "Waste product filtered by the kidneys; rises when kidney filtering slows down." },
  { id: "bun", panel: "Kidney", canonicalName: "Blood Urea Nitrogen (BUN)", aliases: ["bun", "blood urea nitrogen"], unit: "mg/dL", maleMin: 7, maleMax: 20, femaleMin: 7, femaleMax: 20, criticalHigh: 45, plainEnglishMeaning: "Protein waste cleared by kidneys; rises with dehydration or kidney strain." },
  { id: "urea", panel: "Kidney", canonicalName: "Serum Urea", aliases: ["urea", "blood urea", "serum urea"], unit: "mg/dL", maleMin: 15, maleMax: 45, femaleMin: 15, femaleMax: 45, criticalHigh: 85, plainEnglishMeaning: "Nitrogen waste filtered by kidneys." },
  { id: "uric_acid", panel: "Kidney", canonicalName: "Uric Acid", aliases: ["uric acid", "serum uric acid"], unit: "mg/dL", maleMin: 3.5, maleMax: 7.2, femaleMin: 2.6, femaleMax: 6.0, criticalHigh: 9.5, plainEnglishMeaning: "High levels can trigger painful gout flares (often big toe/joints) and kidney stones." },
  { id: "sodium", panel: "Kidney", canonicalName: "Serum Sodium (Na+)", aliases: ["sodium", "serum sodium", "na+"], unit: "mEq/L", maleMin: 135, maleMax: 145, femaleMin: 135, femaleMax: 145, criticalLow: 128, criticalHigh: 152, plainEnglishMeaning: "Critical electrolyte controlling fluid balance, nerves, and blood pressure." },
  { id: "potassium", panel: "Kidney", canonicalName: "Serum Potassium (K+)", aliases: ["potassium", "serum potassium", "k+"], unit: "mEq/L", maleMin: 3.5, maleMax: 5.0, femaleMin: 3.5, femaleMax: 5.0, criticalLow: 3.0, criticalHigh: 5.8, plainEnglishMeaning: "Heart-rhythm electrolyte; crucial to monitor alongside blood pressure medicines." },
  { id: "tsh", panel: "Thyroid", canonicalName: "TSH", aliases: ["tsh", "thyroid stimulating hormone", "ultrasensitive tsh"], unit: "µIU/mL", maleMin: 0.4, maleMax: 4.2, femaleMin: 0.4, femaleMax: 4.2, criticalLow: 0.1, criticalHigh: 10.0, plainEnglishMeaning: "Master thyroid thermostat — high TSH usually signals an underactive thyroid (hypothyroidism)." },
  { id: "ft3", panel: "Thyroid", canonicalName: "Free T3 (FT3)", aliases: ["ft3", "free t3"], unit: "pg/mL", maleMin: 2.0, maleMax: 4.4, femaleMin: 2.0, femaleMax: 4.4, plainEnglishMeaning: "Active unbound thyroid hormone driving body metabolism." },
  { id: "ft4", panel: "Thyroid", canonicalName: "Free T4 (FT4)", aliases: ["ft4", "free t4"], unit: "ng/dL", maleMin: 0.93, maleMax: 1.7, femaleMin: 0.93, femaleMax: 1.7, criticalLow: 0.6, criticalHigh: 2.5, plainEnglishMeaning: "Unbound main thyroid hormone available to your tissues." },
  { id: "vit_d", panel: "Vitamins", canonicalName: "Vitamin D (25-OH)", aliases: ["vitamin d", "25-oh vitamin d", "vit d", "25 hydroxy vitamin d", "vitamin d3"], unit: "ng/mL", maleMin: 30, maleMax: 100, femaleMin: 30, femaleMax: 100, criticalLow: 10, criticalHigh: 150, plainEnglishMeaning: "Bone, muscle & immunity vitamin (<20 Deficient; 20–29 Insufficient — deficient in 70–90% of urban Indians)." },
  { id: "vit_b12", panel: "Vitamins", canonicalName: "Vitamin B12", aliases: ["vitamin b12", "vit b12", "b12", "cyanocobalamin"], unit: "pg/mL", maleMin: 200, maleMax: 900, femaleMin: 200, femaleMax: 900, criticalLow: 150, plainEnglishMeaning: "Vital nerve, energy & blood-cell vitamin (deficient in ~60% of Indian adults & Metformin users)." },
  { id: "ferritin", panel: "Vitamins", canonicalName: "Serum Ferritin", aliases: ["ferritin", "serum ferritin"], unit: "ng/mL", maleMin: 30, maleMax: 400, femaleMin: 15, femaleMax: 150, criticalLow: 10, plainEnglishMeaning: "Stored iron reserves in the body — drops early before hemoglobin falls." },
];
