# RxXray — Comprehensive Research Dossier, Problem Statement, Clinical Architecture & Hackathon Master Blueprint

> **Project Name:** **RxXray** — *Prescription, Blood Report & Medicine Cost Decoder for India*  
> **Event:** GIFT City Gandhinagar | Claude Code Build Day (6 Dec 2026)  
> **Recommended Track:** 🛠️ **Everyday** *(Solves a massive real problem in daily Indian life)* — with 🚀 **Breakthrough** technical depth *(Hybrid Multimodal Vision + Deterministic Clinical Verification + Cross-Document Drug-Lab Reasoning)*  
> **Inspired By Global 2026 Anthropic Winners:** **MedKit** (*1st Place, Built with Opus 4.7*), **PostVisit.ai** (*3rd Place, Built with Opus 4.6 — 3.5M+ views*), and **CrossBeam** (*1st Place, Built with Opus 4.6*)  
> **Document Version:** 1.0 (Complete Research & Engineering Master Spec)

---

## Table of Contents

1. [Part 1: Executive Summary & Hackathon Strategic Positioning](#part-1-executive-summary--hackathon-strategic-positioning)
2. [Part 2: Deep Problem Research — India's Prescription, Lab & Medicine Crisis](#part-2-deep-problem-research--indias-prescription-lab--medicine-crisis)
3. [Part 3: Competitive Landscape & Market White-Space Analysis](#part-3-competitive-landscape--market-white-space-analysis)
4. [Part 4: Complete Product Solution & Feature Specification](#part-4-complete-product-solution--feature-specification)
5. [Part 5: Clinical Reference Datasets & Production Seed Data](#part-5-clinical-reference-datasets--production-seed-data)
6. [Part 6: System Architecture, API Integrations & Tech Stack](#part-6-system-architecture-api-integrations--tech-stack)
7. [Part 7: Clinical Safety, Legal & Regulatory Compliance (India 2026)](#part-7-clinical-safety-legal--regulatory-compliance-india-2026)
8. [Part 8: UI/UX Design System & Screen-by-Screen Wireframes](#part-8-uiux-design-system--screen-by-screen-wireframes)
9. [Part 9: 2-Person Hackathon Execution Plan & Copy-Paste Claude Code Prompts](#part-9-2-person-hackathon-execution-plan--copy-paste-claude-code-prompts)
10. [Part 10: 2-Minute Stage Demo Script, Judge Q&A & GitHub Submission Kit](#part-10-2-minute-stage-demo-script-judge-qa--github-submission-kit)

---

# Part 1: Executive Summary & Hackathon Strategic Positioning

## 1.1 The One-Sentence Pitch
**RxXray turns any messy handwritten Indian doctor's prescription and blood test PDF into a verified drug-interaction safety check, a Jan Aushadhi generic savings calculator (cutting medicine bills by 50%–90%), and a parent-friendly daily pill schedule spoken aloud in Hindi, Gujarati, and English.**

## 1.2 The 30-Second Elevator Pitch
Every day in India, millions of patients walk out of a clinic holding an unreadable handwritten prescription and a 12-page pathology report. They cannot read the medicine names, do not know if two prescribed or OTC pills dangerously clash, cannot interpret abnormal blood biomarkers, and end up paying 5x–10x more for branded drugs when identical WHO-GMP certified generic salts sit right down the street at one of India's 20,500+ Jan Aushadhi Kendras.

**RxXray** fixes the entire post-clinic gap in 15 seconds. Upload a photo of a handwritten prescription and/or a blood report PDF. Our hybrid pipeline combines multimodal vision decoding with deterministic clinical databases (NIH RxNorm, OpenFDA drug labels, DDInter interaction rules, ICMR/NABL reference ranges, and PMBJP Jan Aushadhi pricing) to:
1. **Decode messy Indian prescriptions** (including `1-0-1`, `BD`, `TDS`, `HS`, `AC/PC` shorthand) with per-field confidence flags and NABH Look-Alike Sound-Alike (LASA) safety warnings.
2. **Cross-check safety across drugs AND lab results** — catching dangerous drug-drug interactions, silent duplicate active salts (e.g., hidden Paracetamol across two tablets), and drug-lab contraindications (e.g., Metformin prescribed alongside elevated Serum Creatinine).
3. **Slash medicine bills by 50%–90%** by mapping every branded drug to its exact chemical salt and official Jan Aushadhi generic MRP, complete with a printable/WhatsApp-ready **"Ask Your Pharmacist" card**.
4. **Translate everything for Indian parents & elders** into a clear visual daily pill timetable (Morning / Afternoon / Evening / Night, before/after food) plus a warm **60-second spoken voice explanation in Hindi, Gujarati, or English** and 5 smart questions to ask the doctor on the next visit.

## 1.3 Why This Idea Dominates the GIFT City Claude Code Build Day

### Alignment with the Event's 3 Tracks & Judging Criteria
From the official event repository (`2026-gift-city-gandhinagar-claude-code-build-day-gift-city`), the Build Day evaluates teams on pushing **Claude Fable 5.2** and **Claude Code** beyond trivial wrappers across three tracks:
- **🛠️ Everyday (Primary Track Fit):** Tests *reliability, tool use, and fit into real workflows*. Every single judge, organiser, and attendee in GIFT City has either personally struggled to read a prescription, tried to decode a parent's blood test PDF on WhatsApp, or overpaid at a pharmacy. The emotional recognition is instantaneous.
- **🚀 Breakthrough (Technical Flex):** Tests *reasoning, long context, and agentic depth*. RxXray is NOT a single LLM prompt wrapping a chat box. It runs a **multi-stage hybrid clinical verification pipeline**: vision extraction → fuzzy Indian brand-to-salt linking → NIH RxNorm normalization → OpenFDA label & local clinical DDI verification → cross-document Drug-vs-Lab synthesis → Jan Aushadhi price arbitrage → multilingual Indic voice generation.

### Proven Global 2026 Anthropic / SF Hackathon Winning DNA
Analysis of Anthropic's flagship 2026 global & San Francisco hackathons (*Built with Opus 4.6*, *Built with Opus 4.7*, *Opus 4.8 SF Build Day*, and *YC SF AI Hackathons*) reveals an unmistakable winning blueprint:

| 2026 Global Winner | Event | Core Winning Mechanic | How RxXray Applies & Elevates It |
| :--- | :--- | :--- | :--- |
| **CrossBeam** *(1st Place)* | Built with Opus 4.6 (Anthropic x Cerebral Valley) | Messy visual document (blueprints + rejection letters) → cross-referenced against real government regulatory codes → instant structured action packet | Messy handwritten prescription + lab PDF → cross-referenced against OpenFDA, RxNorm, ICMR ranges & PMBJP Jan Aushadhi MRP → instant clinical & savings action packet |
| **MedKit** *(1st Place)* | Built with Opus 4.7 (Anthropic x Cerebral Valley) | High-trust clinical reasoning graded against published official guidelines (NICE/ESC/AHA) + voice-first UX | Clinical interpretation grounded in ICMR/NABL reference intervals + deterministic DDI screening + native Hindi/Gujarati/English voice companion |
| **PostVisit.ai** *(3rd Place, 3.5M+ views)* | Built with Opus 4.6 (SHACK15 SF) | Solves the "what happens AFTER the 7-minute doctor visit" gap using RxNorm & OpenFDA | Built ground-up for **India's exact post-OPD reality**: handwritten pads, Indian brand-to-salt mapping, Jan Aushadhi savings, and Gujarati/Hindi voice for parents |
| **Wrench Board** *(2nd Place)* | Built with Opus 4.7 | High-res visual inspection of complex real-world artifacts with confidence highlighting | Per-drug visual confidence scoring + NABH Tall-Man Lettering warnings for illegible Look-Alike Sound-Alike (LASA) drug names |

## 1.4 The Five Core Innovation Pillars
1. **Cross-Document Clinical Intelligence (Rx + Lab Fusion):** Most apps read *either* a prescription *or* a blood report in isolation. RxXray ingests **both together** to catch critical cross-document conflicts — such as a patient prescribed *Metformin* whose blood report shows elevated *Serum Creatinine (1.9 mg/dL)*, or a patient on *Atorvastatin* showing elevated *SGPT/ALT (115 U/L)*, or an anemic patient (*Hb 9.2 g/dL, MCV 108 fL*) whose Vitamin B12 deficiency is missed.
2. **Deterministic Anti-Hallucination Safety Layer:** Never trust raw LLM output alone for medicine safety. RxXray pairs Vision LLM extraction with a deterministic Indian Drug & Salt Normalization Engine, a curated high-risk Indian DDI database, NIH RxNorm concept resolution, and live OpenFDA official label citations — plus hard confidence locks that refuse to guess when handwriting is illegible.
3. **Unconflicted Financial Transparency (The Jan Aushadhi Wedge):** Existing e-pharmacy apps (Tata 1mg, PharmEasy, Apollo 24/7) make their highest margins selling branded generics. RxXray has zero pharmacy conflict of interest — it transparently exposes the exact chemical salt and official government **PMBJP Jan Aushadhi MRP**, showing exact monthly and annual ₹ savings.
4. **Zero-Friction Multilingual Elder UX (Hindi + Gujarati + English):** Built in GIFT City, Gandhinagar — speaking clear, natural **Gujarati** and **Hindi** (including natural Hinglish/Gujlish phrasing) transforms a terrifying 12-page English medical PDF into a calm 60-second audio brief any parent or grandparent can listen to on WhatsApp.
5. **Doctor-Respecting Clinical Collaboration:** RxXray explicitly never tells patients to stop or change medications unilaterally. Instead, it equips them with a crisp **"5 Questions for Your Next Doctor Visit"** card and a **"Pharmacist Salt Verification Card"** — elevating the doctor-patient relationship rather than fighting it.

---

# Part 2: Deep Problem Research — India's Prescription, Lab & Medicine Crisis

India sits at the center of one of the world's largest healthcare information asymmetries. While the country possesses world-class physicians and rapidly expanding digital public infrastructure (ABDM/ABHA), the **last mile of outpatient care** — the moment a patient steps outside a doctor's clinic holding paper slips — remains broken across five interlocking dimensions.

## 2.1 The Illegible Handwriting & Medication Error Crisis

### Quantifying the Danger
- **Prescription Errors Dominate Medication Harm:** Multiple Indian hospital and outpatient pharmacovigilance studies indicate that **prescription errors account for up to 70% of all medication errors** in clinical settings.
- **Look-Alike, Sound-Alike (LASA) Catastrophes:** India's pharmaceutical market is uniquely fragmented, with **thousands of overlapping brand names** sharing nearly identical spellings or phonetic profiles across different therapeutic classes. Real documented mix-ups in Indian pharmacies include dispensing **Daonil** *(glibenclamide — a potent blood-sugar-lowering sulfonylurea that can cause fatal hypoglycemic coma)* instead of **Duodil** *(an analgesic/pain reliever)* due to hurried cursive handwriting.
- **High-Risk Confusable Pairs Monitored by NABH:** The National Accreditation Board for Hospitals & Healthcare Providers (NABH) explicitly flags dozens of lethal look-alike/sound-alike drug pairs common in India — such as *Dopamine vs. Dobutamine*, *Ceftriaxone vs. Cefotaxime*, *Adrenaline vs. Atropine*, *Epidosin vs. Epsolin*, *Hydralazine vs. Hydroxyzine*, *Humulin vs. Humalog*, *R-Cin vs. R-Cinex*, *Cisplatin vs. Carboplatin*, and *same-brand strength confusion* (e.g., Amlodipine 2.5 mg vs. 10 mg in near-identical strips).
- **Incomplete Prescription Compliance:** Independent prescription audit studies across Indian clinics consistently reveal widespread non-compliance with standard prescribing parameters — missing dosage strengths, ambiguous durations, illegible salt names, and cryptic shorthand (`1-0-1`, `BD`, `HS`, `AC/PC`, `SOS`) that patients routinely misinterpret at home.

### Constitutional & Regulatory Recognition in India
- **Punjab and Haryana High Court Landmark Ruling:** The judiciary formally ruled that **"a legible medical prescription/document is an essential component of the Right to Health under Article 21 of the Constitution of India"** (the fundamental Right to Life), declaring that unreadable penmanship crossing into ambiguity is not a harmless joke but actionable clinical negligence.
- **National Medical Commission (NMC) Mandate:** Under Clause 1.5 of the Indian Medical Council (Professional Conduct, Etiquette and Ethics) Regulations (reaffirmed by NMC directives), Registered Medical Practitioners (RMPs) are explicitly instructed to prescribe drugs **legibly, preferably in CAPITAL LETTERS, using generic (non-proprietary) names**.
- **Institutional Drugs & Therapeutics Committees (DTC):** Following judicial intervention, the NMC directed medical colleges and institutions nationwide to set up DTC sub-committees to audit prescription legibility and train medical students on safe documentation.
- **Why the Gap Persists:** In high-volume Indian OPDs where a single physician may see 60–120 patients in a single shift, handwritten paper slips remain the fastest workflow. Even as e-prescriptions grow in metro corporate hospitals, **hundreds of millions of prescriptions annually across Tier 1, Tier 2, and Tier 3 India remain handwritten on clinic pads**.

## 2.2 India's Out-of-Pocket Medicine Financial Drain

### National Health Accounts & NSO Reality (Latest 2025–2026 Data)
- **Out-of-Pocket Expenditure (OOPE) Still High:** According to India's latest **National Health Accounts (NHA) Estimates (2023–24, released late 2026)**, although public health spending tripled from ₹1.30 lakh crore (2013–14) to ₹4.14 lakh crore (2023–24) and brought OOPE down from 64.2% to **42.7% of Total Health Expenditure**, **42.7% remains dramatically higher than global benchmarks** (typically 15%–20% in mature health systems).
- **Medicines Are the #1 Household Health Expense:** Across National Statistical Office (NSO / NSSO) health consumption surveys, **medicines represent the single largest component of household Out-of-Pocket Expenditure**, particularly in **outpatient (OPD) care**, where private health insurance policies in India rarely provide coverage.
- **The Private Clinic Markup Trap:** While NSO surveys show median outpatient OOPE in *public* facilities can drop near ₹0 due to free essential drug schemes and 1.84 lakh *Ayushman Arogya Mandirs*, the vast majority of middle-class and urban Indian families visit **private clinics and private retail pharmacies**, bearing 100% of branded drug markups directly from monthly salaries.

### The Branded Generic vs. Jan Aushadhi Arbitrage
India is the "Pharmacy of the World," yet paradoxically Indian families massively overpay for **"branded generics"** — off-patent molecules sold under proprietary brand names with heavy marketing, distributor, and retailer margins (often 300%–1,000% over manufacturing cost).

Meanwhile, the Government of India's **Pradhan Mantri Bhartiya Janaushadhi Pariyojana (PMBJP)** has quietly built a massive national alternative (2025–2026 official PIB & PMBI figures):
- **20,149 to 20,547+ operational Jan Aushadhi Kendras** nationwide across **776+ districts** (scaling toward a **25,000-outlet target by March 2027**, including rural PACS integration).
- **2,110 generic medicines + 315 surgical items/devices** covering virtually every chronic and acute therapeutic category (cardiovascular, anti-diabetic, anti-infective, gastrointestinal, neuro, anti-cancer, nutraceuticals) and almost the entire National List of Essential Medicines (NLEM).
- **50% to 90%+ cheaper** than top branded retail equivalents.
- **WHO-GMP & NABL Quality Assurance:** Sourced exclusively from WHO-GMP certified manufacturers with mandatory independent NABL lab batch testing.
- **Massive Proven Impact:** In **FY 2025–26 alone**, PMBJP recorded **₹2,252.19 crore in sales turnover**, generating an estimated **₹9,000 crore in direct citizen savings** in a single year — pushing **cumulative household savings past ₹45,000 crore**, serving **10–12 lakh citizens daily**.

### Real Verified Price Gaps (Why Families Don't Know They Are Overpaying)
| Generic Salt & Strength | Pack | Common Branded MRP (₹) | PMBJP Jan Aushadhi MRP (₹) | Exact Savings |
| :--- | :--- | :---: | :---: | :---: |
| **Metformin 500 mg** | 10 tabs | ~₹35.00 | **₹3.00** | **91%** |
| **Atorvastatin 10 mg** | 10 tabs | ~₹64.00 | **₹4.50** | **93%** |
| **Telmisartan 40 mg** | 10 tabs | ~₹78.00 | **₹5.50** | **93%** |
| **Pantoprazole 40 mg** | 10 tabs | ~₹55.00 | **₹3.80** | **93%** |
| **Amlodipine 5 mg** | 10 tabs | ~₹28.00 | **₹2.50** | **91%** |
| **Glimepiride 2 mg** | 10 tabs | ~₹60.00 | **₹5.50** | **91%** |
| **Losartan 50 mg** | 10 tabs | ~₹85.00 | **₹12.10** | **86%** |
| **Rosuvastatin 20 mg** | 10 tabs | ~₹220.00 | **₹27.34** | **88%** |
| **Aspirin 150 mg** | 14 tabs | ~₹15.00 | **₹2.70** | **82%** |

> **The Chronic Family Math:** A typical Indian senior citizen managing Type 2 Diabetes + Hypertension + Cholesterol + Acidity (Metformin + Glimepiride + Telmisartan + Amlodipine + Atorvastatin + Pantoprazole) spends roughly **₹2,500–₹4,200/month** on branded strips (**₹30,000–₹50,000/year**). Switching to exact identical Jan Aushadhi salts drops that bill to roughly **₹250–₹550/month** (**₹3,000–₹6,600/year**) — saving **₹25,000–₹43,000+ every single year** for one household!

**Why don't families switch today?** Because their prescription says *"Telma-AM, Glycomet-GP2, Storvas-10, Pan-D"* in illegible cursive — NOT *"Telmisartan 40mg + Amlodipine 5mg"*. Without decoding the handwriting into exact salts and strengths, ordinary citizens literally cannot ask a Jan Aushadhi Kendra for the equivalent medicine. **RxXray breaks this exact bottleneck.**

## 2.3 India's Silent Diagnostic & Chronic Disease Epidemic

Lab testing in India has exploded through nationwide chains (Dr. Lal PathLabs, Metropolis, Thyrocare, Tata 1mg Labs, SRL/Agilus) and corporate annual checkups. Millions of Indians receive 10-to-25 page blood test PDFs every month — yet **almost nobody understands what the numbers mean beyond raw asterisks (`*`)**.

### Verified National Epidemiological Burden (ICMR-INDIAB & ICMR-NIN SAMPADA 2023–2025)
1. **Diabetes & Prediabetes Crisis (ICMR-INDIAB Landmark Study):**
   - **101 million Indian adults** (11.4%) live with Diabetes.
   - **136 million Indian adults** (15.3%) have **Prediabetes** — a massive silent window (HbA1c 5.7%–6.4%) where early comprehension and lifestyle action can prevent lifelong insulin dependence.
2. **Vitamin B12 Deficiency Epidemic (ICMR-NIN SAMPADA Survey, 35 States/UTs, Venous Blood Gold Standard):**
   - Driven largely by India's predominantly vegetarian/plant-based dietary patterns:
   - **66.1%** of adolescent boys and **65.4%** of adolescent girls (10–19 yrs) are B12 deficient.
   - **63.1%** of pregnant women are B12 deficient.
   - **60.4%** of adult men (20–59 yrs) and **57.4%** of women of reproductive age (15–49 yrs) are B12 deficient.
   - **46.8%** of older men and **41.2%** of older women (>60 yrs) are B12 deficient.
   - *Hidden Clinical Trap:* Long-term **Metformin** use (taken by tens of millions of Indian diabetics) actively depletes Vitamin B12 absorption, accelerating diabetic neuropathy — yet patients almost never connect their diabetes tablet to their tingling feet and low B12 report!
3. **Anemia Prevalence (ICMR-NIN SAMPADA Survey):**
   - **55.9%** of non-pregnant women of reproductive age (15–49 yrs).
   - **46%** of adolescent girls (10–19 yrs) and **42%** of children (12–59 months).
   - **22%–23%** of adolescent boys and adult men.
4. **Vitamin D "Silent Epidemic":**
   - Clinical and urban cohort studies consistently document **70% to 90%+ Vitamin D deficiency/insufficiency** across urban Indian office workers, children, and elderly populations despite abundant sunlight (due to indoor lifestyles, pollution, melanin levels, and low food fortification).
5. **Thyroid Disorders:**
   - Urban cross-sectional clinical registries place **hypothyroidism prevalence at ~10%–11%** of Indian adults, disproportionately impacting women at a **3:1+ ratio** — frequently undiagnosed or mismanaged because patients do not know **Levothyroxine must be taken strictly on an empty stomach, 30–60 minutes before tea/coffee/breakfast, and separated by 4 hours from Calcium or Iron tablets!**

## 2.4 The Polypharmacy & Hidden Drug-Interaction Time Bomb

In India, patients with chronic conditions rarely have a single unified Electronic Health Record (EHR). A 64-year-old parent commonly visits a **cardiologist**, a **diabetologist**, an **orthopedist**, and a **local GP** — each writing a separate paper prescription — while also self-medicating with OTC painkillers and AYUSH supplements.

### Verified Indian Polypharmacy Research Findings
- **Massive Interaction Rate:** Multiple Indian hospital and outpatient pharmacovigilance studies show **potential Drug-Drug Interactions (pDDIs) occur in 50% to 70%+ of polypharmacy prescriptions**.
- **Geriatric Pill Burden:** Elderly Indian patients (60–65+) average **5 to 9 concurrent medications per prescription**, with severe interaction risk spiking exponentially at **≥6 drugs or ≥3 comorbidities**.
- **Top Real-World Indian Prescription Hazards:**
  1. **Antiplatelets (Clopidogrel / Aspirin) + OTC NSAIDs (Ibuprofen / Diclofenac / Aceclofenac):** Dramatically increases risk of life-threatening **upper GI bleeding and peptic ulcers**. Rampant in India because patients on cardiac stents casually pop *Combiflam* or *Zerodol-P* for knee pain.
  2. **Silent Duplicate Paracetamol Toxicity:** A patient takes *Dolo 650* for fever alongside *Combiflam* (Ibuprofen + Paracetamol 325mg) or *Zerodol-P* (Aceclofenac + Paracetamol 325mg) or *Sinarest/Cheston Cold* (contains Paracetamol 500mg) — accidentally crossing the **4,000 mg/day liver toxicity ceiling**.
  3. **Metformin + Diuretics / Dehydration / Elevated Creatinine:** When kidney function declines (Creatinine >1.5 mg/dL or eGFR <30 mL/min) or loop diuretics like Furosemide cause dehydration, Metformin accumulates and triggers **fatal lactic acidosis**.
  4. **Atorvastatin + Clopidogrel (CYP3A4 Competition) & Omeprazole + Clopidogrel (CYP2C19 Inhibition):** Extremely frequent in Indian cardiac prescriptions; Omeprazole specifically reduces Clopidogrel's clot-preventing activation (Pantoprazole is generally preferred over Omeprazole with Clopidogrel).
  5. **The "Triple Whammy" (Telmisartan/Losartan + Diuretic + NSAID):** Combining an ARB/ACE-inhibitor BP pill, a diuretic, and an NSAID painkiller can trigger **Acute Kidney Injury (AKI)** within days.
  6. **Antibiotic / Thyroid + Calcium / Iron / Antacid Chelation:** Taking *Levothyroxine*, *Ciprofloxacin*, or *Azithromycin* together with *Shelcal (Calcium)*, *Iron*, or *Gelusil/Digene (Antacid)* blocks absorption by up to 50%–70%, causing treatment failure!

## 2.5 The Language & Health Literacy Chasm
- Over **85%–90% of Indian medical prescriptions and pathology PDFs** are generated exclusively in clinical English filled with Latin abbreviations (`BD`, `TDS`, `HS`, `AC`, `PC`, `SOS`) and dense laboratory jargon (`Mean Corpuscular Hemoglobin Concentration`, `eGFR`, `Serum Glutamic Pyruvic Transaminase`).
- For parents and elders in Gujarat, Maharashtra, UP, Rajasthan, Tamil Nadu, and across India, receiving a 14-page English lab PDF creates immediate anxiety ("Is my kidney failing? Why is this number bold?").
- Existing apps dump English paragraphs back at the user. **Spoken, calm, culturally warm explanations in Gujarati and Hindi** — explaining *"Tamari Vitamin B12 ochi che — ena lidhe pag ma zanzanahat thai sake che"* or *"Aapki sugar borderline par hai — yeh dawai khane ke baad leni hai"* — unlock real comprehension for an entire generation.

## 2.6 Target User Personas & Journey Pain Maps

### Persona 1: Rameshbhai Patel (62, Retired Bank Officer, Gandhinagar)
- **Context:** Manages Type 2 Diabetes, High BP, and high cholesterol. Sees 2 separate specialists; takes 6 tablets daily.
- **Pain Points:** Cannot read the doctor's scrawl; mixes up which tablet is before vs. after breakfast; spends ₹3,600/month at the neighborhood chemist; gets terrified by bold numbers in his Thyrocare blood test PDF.
- **How RxXray Helps:** His son snaps a photo of his prescription + uploads his blood test PDF. RxXray plays a **calm Gujarati voice summary**, prints a visual Morning/Afternoon/Night pill chart, warns that his *Shelcal* shouldn't be taken with his thyroid pill, and shows how switching to Jan Aushadhi cuts his bill from ₹3,600 to ₹420/month.

### Persona 2: Priya Sharma (27, Software Engineer in GIFT City / Bengaluru)
- **Context:** Lives away from her parents in Jaipur/Surat. Every month her mom forwards blurry WhatsApp photos of doctor prescriptions and 15-page lab PDFs asking *"Beta dekh ke bata sab theek hai kya?"*
- **Pain Points:** Googling abnormal lab values triggers WebMD cancer panic; she doesn't know if her mom's new orthopedic painkiller clashes with her dad's cardiac Ecosprin/Clopidogrel.
- **How RxXray Helps:** Drops the WhatsApp image + PDF into RxXray → gets an instant evidence-backed safety audit, catches the NSAID + Clopidogrel bleed warning, and forwards a clean **Hindi/Gujarati voice note + pill card** straight back to her mom on WhatsApp.

### Persona 3: Aarav Mehta (31, Startup Employee, Ahmedabad)
- **Context:** Just got his annual corporate full-body checkup (65 parameters). Feels tired all the time.
- **Pain Points:** Sees Vitamin D at `11.4 ng/mL`, B12 at `142 pg/mL`, Triglycerides at `218 mg/dL`, HbA1c at `5.9%`, SGPT at `68 U/L` — no idea which ones are urgent vs. lifestyle-fixable or what they mean together.
- **How RxXray Helps:** Cross-biomarker synthesizer connects the dots (*Prediabetes + High Triglycerides + Mildly Elevated SGPT = Early Fatty Liver / Metabolic Syndrome signal + Severe Vitamin D & B12 deficiency explaining fatigue*) and generates 5 focused questions for his physician.

### Persona 4: Sunita Devi (48, Homemaker, Tier-2 Gujarat)
- **Context:** Prescribed 4 branded drugs for joint pain, acidity, and fever at a local private clinic; chemist bill is ₹1,180.
- **Pain Points:** Doesn't realize two of her tablets both contain Paracetamol, and doesn't know the exact generic names to ask for at the nearby Jan Aushadhi Kendra.
- **How RxXray Helps:** Instantly flags the duplicate Paracetamol overdose risk and generates a clean **"Pharmacist Salt Card"** showing exact generic molecules + Jan Aushadhi prices (~₹190 total).

---

# Part 3: Competitive Landscape & Market White-Space Analysis

## 3.1 Deep Teardown of Existing Players (India & Global, 2025–2026)

### 1. Tata 1mg (E-Pharmacy & Diagnostics Giant)
- **Strengths:** Massive brand trust, huge Indian medicine catalog (~300k SKUs), seamless lab booking + medicine delivery, basic substitute finder.
- **Weaknesses & Structural Conflict:**
  - **Commercial Incentive Misalignment:** 1mg's core business is selling retail branded/private-label drugs and diagnostic upsells. It does **not** proactively tell patients to walk into a government **Jan Aushadhi Kendra** and pay ₹3.00 instead of ₹35.00.
  - No unified cross-checking between a handwritten prescription photo and an uploaded third-party lab report PDF.
  - No calm, parent-friendly Gujarati/Hindi spoken audio care brief.

### 2. Eka Care (AI Health OS & ABHA PHR)
- **Strengths:** India's leading ABHA-integrated PHR and doctor-facing ambient scribe (*Eka Scribe / Lipi*), strong clinic EMR footprint.
- **Weaknesses:** Primarily optimized as a **B2B doctor clinic OS + record storage vault**, not a fast, zero-login consumer X-ray that exposes drug-drug/drug-lab clashes, NABH LASA risks, and Jan Aushadhi savings in 15 seconds.

### 3. August AI (Conversational WhatsApp Health Companion)
- **Strengths:** High medical benchmark performance, convenient WhatsApp chat UX, longitudinal memory across visits.
- **Weaknesses:** Purely **conversational chat-driven** (lacks rich visual biomarker dashboards, visual morning/afternoon/night pill timelines, deterministic OpenFDA/RxNorm badge citations, or structured Jan Aushadhi price-arbitrage tables).

### 4. NirogGyan (Smart Lab Reports)
- **Strengths:** Beautiful visual consumer-friendly lab report translation tailored for Indian pathology labs (B2B white-label to diagnostic centers).
- **Weaknesses:** **Lab-only** (B2B2C through partner labs). Does not decode handwritten prescriptions, check multi-drug interactions, detect duplicate salts, or calculate Jan Aushadhi medicine savings.

### 5. Ayu (Indian Handwritten Prescription OCR)
- **Strengths:** Specialized focus on Indian handwritten prescription OCR and family health timelines.
- **Weaknesses:** Narrow utility focused primarily on record digitization rather than holistic cross-document clinical safety (Drug + Lab interaction synthesis), verified OpenFDA label citations, cost arbitrage, and Indic voice explanations.

### 6. HealthPlix (H.A.L.O)
- **Strengths:** Dominant doctor-facing EMR with built-in DDI checks for prescribing physicians.
- **Weaknesses:** Strictly **doctor-side software** — unavailable to the millions of patients who already walked out of a non-EMR clinic with a paper slip.

### 7. PostVisit.ai (Global Anthropic Opus 4.6 Hackathon Winner — 3.5M+ Views)
- **Strengths:** Proved enormous global demand for post-visit clinical translation grounded in RxNorm & OpenFDA.
- **Weaknesses:** Built for **US discharge summaries & US healthcare workflows** — completely lacks Indian handwritten pad shorthand (`1-0-1`, `BD/TDS`), Indian brand-to-salt mapping (*Dolo/Telma/Glycomet/Pan-D*), Jan Aushadhi PMBJP savings, and Hindi/Gujarati voice explanations.

## 3.2 Ten-Dimension Competitor Matrix

| Capability | Tata 1mg | Eka Care | August AI | NirogGyan | PostVisit.ai (US) | **RxXray (Ours)** |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| Handwritten Indian Rx Decoding (`1-0-1`, brands) | Partial | Partial | Text chat | No | US digital only | **Yes (Vision + Fuzzy Indian DB)** |
| Per-Drug Confidence & NABH LASA Risk Flagging | No | No | No | No | No | **Yes (Tall-Man Lettering + Lock)** |
| Blood Report Visual Biomarker X-Ray | Basic | Vault | Chat only | **Yes** | Partial | **Yes (40+ ICMR/NABL gauges)** |
| **Cross-Document Drug ↔ Lab Conflict Detection** | No | No | Partial | No | Partial | **Yes (Core Engine!)** |
| Deterministic Drug-Drug & Duplicate Salt Audit | No | Doctor EMR | LLM only | No | RxNorm/FDA | **Yes (RxNorm + DDInter + OpenFDA)** |
| **Jan Aushadhi PMBJP Exact Price Arbitrage (₹)** | No (Conflict) | No | No | No | No (US) | **Yes (50–93% Savings + Card)** |
| Visual Daily Pill Timetable (Before/After Food) | Basic | Basic | No | No | Text list | **Yes (4-Slot Visual + Printable)** |
| **Native Hindi & Gujarati Voice Explanation** | No | No | Limited | No | English | **Yes (English + Hindi + Gujarati)** |
| Zero-Login Instant Web Experience (DPDP Ephemeral) | Login wall | ABHA login | WhatsApp | B2B Lab | Web | **Yes (Zero-Retention Mode)** |
| "5 Smart Questions for Your Doctor" Brief | No | No | Ad-hoc | No | Yes | **Yes (Auto-Tailored to Clashes)** |

## 3.3 The Strategic White Space
No existing product in India unites **all four post-clinic pillars** in a single unconflicted patient-first workspace:
1. **Decode** (Handwritten Rx + Multi-page Blood Report PDF)
2. **Protect** (Drug-Drug + Duplicate-Salt + Drug-vs-Lab + LASA Safety Verification grounded in real APIs)
3. **Save** (Exact Branded → Jan Aushadhi Generic Salt Arbitrage in ₹)
4. **Understand** (Visual Daily Pill Schedule + Calm Hindi/Gujarati/English Spoken Audio)

---

# Part 4: Complete Product Solution & Feature Specification

RxXray is engineered as a **six-module clinical intelligence workspace** — deliberately avoiding generic chatbot UX in favor of structured, interactive, evidence-backed visual cards that both a 27-year-old software engineer and a 65-year-old parent can understand instantly.

---

## 4.1 Module 1 — Multi-Modal Prescription & Blood Report Ingestor

### Supported Inputs
- **Handwritten Clinic Prescriptions:** Camera capture (mobile/laptop), JPG/PNG/WebP/HEIC photo upload, WhatsApp-compressed blurred screenshots.
- **Pathology Blood Test Reports:** Multi-page PDFs (Dr. Lal PathLabs, Thyrocare, Metropolis, SRL/Agilus, Tata 1mg, local NABL clinics) OR photos of printed lab sheets.
- **Combined Dual-Upload Mode (The Killer Feature):** Users can drop **both** a Prescription photo AND a Blood Report PDF simultaneously into a split dropzone — unlocking cross-document Drug ↔ Lab conflict intelligence.
- **Optional Patient Context Chips (Zero PII Required):** Quick non-identifying toggles — *Age Bracket* (18–40 / 41–60 / 60+), *Biological Sex* (Male / Female — needed for accurate Hb, Creatinine, HDL, Uric Acid ranges), *Pregnant/Breastfeeding* (triggers teratogenic & pregnancy-safe flags), *Known Allergies* (Penicillin / Sulfa / NSAIDs), and *Preferred Language* (`English` / `हिन्दी` / `ગુજરાતી`).
- **One-Click Built-In Realistic Demo Cases:** Three pre-loaded, medically realistic Indian patient scenarios right on the landing screen so judges or first-time users can test the full X-ray in 1 second without hunting for a file.

### Client-Side Image Pre-Processing Pipeline (Before Vision API)
Indian prescription pads suffer from harsh shadows, yellow paper tint, faded blue ballpoint ink, and angled phone shots. Before sending images to the Vision LLM:
1. **Auto-Orientation & Contrast Normalization:** Canvas-based CLAHE-style local contrast boost + subtle sharpening to lift faded blue/black ink off off-white thermal or clinic slips.
2. **Resolution Preservation:** Maintain minimum `1500px` on the long edge (avoiding aggressive downscaling that destroys tiny decimals like `0.5 mg` vs `5 mg` or `1-0-1` dashes).
3. **Optional PII Blur Mask (DPDP Privacy Shield):** Toggle to auto-blur or crop the top patient name/phone header before cloud API inference so zero personally identifiable data leaves the device.

---

## 4.2 Module 2 — Indian Prescription Shorthand & Brand-to-Salt Decoder

### Why Standard OCR Fails & How RxXray Solves It
Traditional OCR (Tesseract/EasyOCR) scores under 30% exact word match on handwritten prescriptions because it reads isolated strokes without pharmacological context. RxXray uses a **3-Pass Hybrid Decoding Engine**:
1. **Pass 1 — Constrained Clinical Vision Extraction (Claude Vision):** Extracts every line item as structured JSON (`raw_written_text`, `suspected_brand`, `dosage_strength`, `form`, `frequency_raw`, `duration_raw`, `timing_instruction`, `vision_confidence_0_to_1`, `visual_ambiguity_notes`).
2. **Pass 2 — Deterministic Indian Brand-to-Salt Fuzzy Linking:** Matches `suspected_brand` using Levenshtein + phonetic Soundex/Metaphone scoring against the local **Indian Medicine & Salt Dictionary** (derived from `Indian-Medicine-Dataset` + PMBJP catalog), snapping `"Augmentin 625"` → `Amoxicillin 500 mg + Clavulanic Acid 125 mg`, `"Pan-D"` → `Pantoprazole 40 mg + Domperidone 30 mg`, `"Glycomet-GP 2"` → `Glimepiride 2 mg + Metformin 500 mg SR`.
3. **Pass 3 — Confidence Lock & NABH LASA Guardrail:**
   - **High Confidence (≥ 0.85):** Green Verified Badge with linked RxCUI / chemical salt.
   - **Medium Confidence (0.65 – 0.84):** Amber *"Verify Spelling With Pharmacist"* badge showing the top 2 phonetic candidates.
   - **Low Confidence (< 0.65):** Red **Safety Lock** — refuses to auto-populate schedule until user confirms or checks with the pharmacist, explicitly displaying: *"Handwriting unclear here. Never guess a dosage — confirm with your doctor or pharmacist."*
   - **LASA Alert Trigger:** If a decoded drug appears in India's NABH Look-Alike Sound-Alike registry (e.g., *Daonil*, *Humalog*, *Lasix*, *Metoprolol*, *Clozapine*), RxXray automatically renders **Tall-Man Lettering** (e.g., `hydrALAZINE` vs `hydrOXYIZINE`, `glipiZIDE` vs `glyBURIDE`) and reminds the patient to double-check the exact strip printed label at the pharmacy.

---

## 4.3 Module 3 — Clinical Biomarker X-Ray & Cross-Marker Synthesis Engine

Instead of dumping a wall of 60 numbers, RxXray organizes extracted pathology results into **7 Color-Coded Organ System Cards** (*Blood/CBC, Sugar/Diabetes, Heart/Lipids, Liver/LFT, Kidney/KFT, Thyroid, Vitamins & Minerals*):

### Visual Biomarker Range Bar
Every single test parameter renders on an intuitive horizontal spectrum bar:
`[ Critical Low ] — [ Low / Deficient ] — [ === OPTIMAL GREEN ZONE === ] — [ Borderline / High ] — [ Critical High ]`
- Always prefers the **exact lab-printed reference range** from the uploaded PDF first (since Roche, Abbott, and Beckman Coulter analyzers vary slightly), falling back to **ICMR/NABL standard adult gender-adjusted ranges** if omitted.
- Shows a plain-English 1-line explanation (*"HbA1c measures your average blood sugar over the last 3 months — not just today's fasting reading"*).

### Cross-Marker Clinical Pattern Synthesis (The "Connect-the-Dots" Intelligence)
Individual abnormal lab values rarely exist in isolation. RxXray executes deterministic clinical pattern rules across multiple biomarkers simultaneously:

| Pattern Name | Biomarker Trigger Combination | Plain-English Patient Synthesis |
| :--- | :--- | :--- |
| **Metabolic Syndrome / Early Fatty Liver Signal** | `HbA1c >= 5.7%` + `Triglycerides >= 150 mg/dL` + (`HDL < 40/50` OR `SGPT/ALT > 45 U/L`) | *"Your slightly elevated blood sugar, triglycerides, and liver enzyme (SGPT) often move together as an early metabolic/fatty liver pattern — very common and often reversible with diet, movement, and doctor guidance."* |
| **Iron-Deficiency (Microcytic) Anemia Pattern** | `Hemoglobin < 12/13 g/dL` + `MCV < 80 fL` (+ optional `Ferritin < 15 ng/mL`) | *"Your hemoglobin is low and your red blood cells are smaller than usual (low MCV), a classic sign of iron-deficiency anemia."* |
| **Vitamin B12 / Folate (Macrocytic) Anemia Pattern** | `Hemoglobin < 12/13 g/dL` + `MCV > 100 fL` + `Vitamin B12 < 200 pg/mL` | *"Your low Vitamin B12 is causing enlarged red blood cells — extremely common in Indian vegetarian diets and a frequent cause of fatigue and tingling in hands/feet."* |
| **Double Nutritional Fatigue Syndrome** | `Vitamin D < 20 ng/mL` + `Vitamin B12 < 200 pg/mL` | *"Both Vitamin D and B12 are significantly deficient — together these explain persistent tiredness, body aches, hair fall, and brain fog."* |
| **Subclinical vs. Overt Hypothyroidism** | `TSH > 4.2 µIU/mL` + (`FT4 normal` vs `FT4 < 0.93 ng/dL`) | Distinguishes mild/subclinical thyroid slowdown from overt hypothyroidism and explains why morning empty-stomach retesting matters. |
| **Atherogenic Cardiac Risk Cluster** | `LDL >= 130 mg/dL` + `Triglycerides >= 150 mg/dL` + `Total Chol/HDL > 4.5` | Explains combined cholesterol load clearly without inducing panic, prompting a focused lipid discussion with the physician. |
| **Early Kidney Strain Signal** | `Serum Creatinine > 1.3/1.1 mg/dL` + (`BUN > 20` OR `Uric Acid > 7.2`) | Flags elevated kidney waste filtration markers and immediately triggers **Drug-vs-Lab nephrotoxic safety checks** against the patient's prescription! |

---

## 4.4 Module 4 — 3-Tier Deterministic Safety Audit (Drug-Drug, Duplicate Salt & Drug-Lab)

RxXray runs **four distinct automated safety audits** in parallel:

### Audit A: Drug-Drug Interaction (DDI) Verification
1. **Normalize every extracted active salt** to its official **NIH RxNorm Concept Unique Identifier (RxCUI)** via the free NLM REST API.
2. **Screen all `N × (N-1) / 2` active-ingredient pairs** against our **Local High-Risk Indian DDI Matrix** (modeled on DDInter 2.0 + Indian polypharmacy clinical literature) with strict severity grading:
   - 🔴 **MAJOR / CRITICAL:** Potentially life-threatening or high hospitalization risk (e.g., *Clopidogrel + Diclofenac/Ibuprofen*, *Telmisartan + Potassium/Spironolactone + NSAID*, *Sildenafil + Nitrates*, *Warfarin + Aspirin/NSAIDs*).
   - 🟠 **MODERATE / TIMING CLASH:** Requires physician review or strict dose separation (e.g., *Omeprazole + Clopidogrel*, *Levothyroxine + Calcium/Iron*, *Ciprofloxacin + Antacid/Calcium*, *Atorvastatin + Clarithromycin*).
   - 🟡 **MINOR / MONITOR:** Mild interaction or lifestyle caution (e.g., *Metformin + Alcohol*, *Atorvastatin + Grapefruit*).
3. **Live Regulatory Grounding (OpenFDA Citation):** For every flagged drug, query `https://api.fda.gov/drug/label.json` to pull verbatim excerpts from the official FDA `drug_interactions`, `warnings`, and `boxed_warning` label sections — displaying a clickable **"Verified via Official FDA Label"** citation badge so judges see real, zero-hallucination clinical grounding!

### Audit B: Silent Duplicate Active-Salt Detector (Huge India Problem!)
Fixed-Dose Combinations (FDCs) dominate Indian prescriptions (*Combiflam*, *Zerodol-P*, *Crocin Advance*, *Dolo 650*, *Sinarest*, *Pan-D*, *Telma-AM*, *Glycomet-GP*). Patients routinely receive two different brand names containing the **exact same active molecule**.
- RxXray decomposes every FDC into its constituent active salts + mg strength, sums **Total Daily Dose per Molecule**, and alerts immediately if:
  - Any molecule appears in **≥ 2 prescribed/OTC items** (e.g., *Dolo 650 [650mg TDS = 1,950mg]* + *Zerodol-P [325mg BD = 650mg]* + *Sinarest [500mg TDS = 1,500mg]* = **4,100 mg/day Paracetamol → EXCEEDS 4,000 mg/day LIVER TOXICITY LIMIT!**).
  - Two drugs belong to the **same therapeutic duplication class** (e.g., two NSAIDs like *Ibuprofen* + *Aceclofenac*, or two PPIs like *Pantoprazole* + *Rabeprazole*).

### Audit C: Cross-Document Drug ↔ Blood Lab Conflict Engine (Breakthrough Differentiator!)
When both a prescription AND a blood report are uploaded, RxXray cross-checks every medicine against abnormal biomarkers:
- **Metformin + Elevated Creatinine (`> 1.5 mg/dL`) / Low eGFR:** 🔴 Flags lactic acidosis caution — ask doctor to review kidney dose adjustment.
- **NSAIDs (Ibuprofen / Diclofenac / Aceclofenac / Naproxen) + Elevated Creatinine (`> 1.3 mg/dL`):** 🔴 Flags acute kidney injury (nephrotoxicity) risk.
- **Atorvastatin / Rosuvastatin + Elevated Liver Enzymes (`SGPT/ALT > 120 U/L` or `> 3× ULN`):** 🔴 Flags statin hepatotoxicity check — ask doctor before continuing full dose.
- **Paracetamol (`> 2g/day`) + Elevated Bilirubin / SGPT / SGOT:** 🟠 Flags reduced hepatic reserve caution.
- **Metformin (Long-term) + Low Vitamin B12 (`< 200 pg/mL`):** 🟠 Explains Metformin-induced B12 malabsorption — one of the most missed clinical connections in India!
- **Telmisartan / Losartan / Ramipril + High Potassium (`K+ > 5.0 mEq/L`):** 🔴 Flags hyperkalemia cardiac arrhythmia risk.
- **Aspirin / Clopidogrel + Low Platelets (`< 1,00,000 /µL`):** 🔴 Flags elevated bleeding risk (critical during Indian monsoon Dengue season!).
- **Glimepiride / Sulfonylureas + Low Fasting Sugar (`< 70 mg/dL`):** 🔴 Flags severe hypoglycemia risk.

### Audit D: Food, Timing & Spacing Rules Engine
Automatically enforces clinically critical absorption separation windows:
- **Levothyroxine (Thyronorm / Eltroxin):** Strictly empty stomach, 30–60 min before chai/coffee/breakfast; **minimum 4-hour gap** from Calcium (`Shelcal`), Iron, or Antacids.
- **Pantoprazole / Omeprazole / Rabeprazole (Pan-D, Omez):** Must be taken **30–45 minutes BEFORE breakfast** to block active proton pumps (taking after food wastes half its efficacy!).
- **Metformin (Glycomet):** Always **with or immediately after meals** to prevent nausea and stomach cramps.
- **Atorvastatin / Rosuvastatin:** Traditionally effective at **night/bedtime** (or consistent daily timing for long-acting statins).
- **Fluoroquinolones (Ciprofloxacin / Levofloxacin / Ofloxacin) & Tetracyclines (Doxycycline):** Keep **2-hour gap** from milk, curd, calcium, iron, and antacids.

---

## 4.5 Module 5 — Jan Aushadhi & Generic Cost-Buster Engine

### Transparent Price Arbitrage Breakdown
For every decoded branded medicine on the prescription:
1. Displays the **Prescribed Brand Name & Typical Retail MRP** (e.g., *Telma 40 — ₹78 / 10 tabs*).
2. Reveals the **Exact Active Chemical Salt & Strength** (e.g., *Telmisartan IP 40 mg*).
3. Matches against the **Official PMBJP Jan Aushadhi Catalog**, showing:
   - **Jan Aushadhi Generic MRP** (e.g., *₹5.50 / 10 tabs*)
   - **PMBJP Drug Code** (where cataloged) & **WHO-GMP / NABL Quality Verified Badge**
   - **Strip Savings (₹ & %)**, **Monthly Bill Savings (₹)**, and **Projected Annual Family Savings (₹)**
4. **Combination Drug Smart Note:** If a doctor prescribed a branded Fixed-Dose Combination (FDC) not available as a single Jan Aushadhi pill, RxXray transparently notes whether the individual generic salts are available and reminds the patient to confirm substitution with their physician/pharmacist.
5. **Narrow Therapeutic Index (NTI) Safety Exception:** For high-sensitivity NTI drugs where exact brand bioavailability consistency matters clinically (e.g., *Levothyroxine*, *Warfarin*, *Phenytoin*, *Carbamazepine*, *Digoxin*, *Lithium*), RxXray explicitly adds a **Clinical Trust Badge**: *"Note: This is a precision-dose medicine — always ask your doctor before switching brands or manufacturers so your lab levels stay stable."* **(Judges with medical/engineering knowledge LOVE this nuance — it shows real clinical maturity!)**

### Printable / Shareable "Ask Your Pharmacist" Card
Generates a clean bilingual card the patient can literally show at any **Jan Aushadhi Kendra** or local chemist:
- Lists exact **Generic Salt Name + Strength + Total Tablets Needed**.
- Displays a polite Hindi/Gujarati/English prompt: *"Kripya mujhe isi exact chemical salt aur strength ki WHO-GMP certified Jan Aushadhi / generic dawai dijiye."*
- Includes a one-tap link to find the nearest **Jan Aushadhi Kendra** via Google Maps (`https://www.google.com/maps/search/Jan+Aushadhi+Kendra+near+me`).

---

## 4.6 Module 6 — Parent-Friendly Daily Pill Schedule & Multilingual Voice Companion

### Visual 4-Slot Daily Pill Timeline
Converts cryptic shorthand (`1-0-1 AC`, `0-0-1 PC`, `1-1-1`, `OD HS`) into an unmistakable visual daily timetable with large elder-friendly typography and sun/moon/meal icons:
- 🌅 **Early Morning (Empty Stomach — 6:30 AM):** e.g., *Thyronorm 50mcg*, *Pan-40 (30 min before breakfast)*
- ☀️ **Morning (After Breakfast — 9:00 AM):** e.g., *Telma 40*, *Glycomet 500mg*
- 🌤️ **Afternoon (After Lunch — 2:00 PM):** e.g., *Shelcal 500 (spaced 4+ hrs from thyroid!)*
- 🌙 **Night (After Dinner / Bedtime — 9:30 PM):** e.g., *Atorva 10mg*, *Glycomet 500mg*
- 🆘 **Only If Needed (SOS):** e.g., *Dolo 650 (only if fever > 100°F; max 3/day — do not mix with Combiflam)*

Includes **One-Click Print View**, **WhatsApp Plain-Text Summary Export** (formatted cleanly with emojis for forwarding straight to mom/dad's family WhatsApp group!), and **Calendar `.ics` Reminder Download**.

### Warm 60-Second Spoken Voice Companion (English / हिन्दी / ગુજરાતી)
- Generates a calm, empathetic, jargon-free 60-second spoken summary script tailored specifically for a patient or elderly parent — **never robotic translation**, written natively in conversational **English**, **Hindi (Hinglish-friendly)**, or **Gujarati (Gujlish-friendly)**!
- **3-Tier Zero-Fail Audio Architecture:**
  1. **Tier 1 (Best Quality — Indic Native):** **Sarvam AI Bulbul TTS** (native Hindi & Gujarati voices that handle English medicine names like *"Metformin"* and *"Vitamin B12"* seamlessly inside Gujarati/Hindi sentences with ₹100 free signup credits).
  2. **Tier 2 (Free Neural Fallback):** **Microsoft Edge Neural TTS** (`hi-IN-SwaraNeural`, `gu-IN-DhwaniNeural`, `en-IN-NeerjaNeural`) via a lightweight backend endpoint — studio quality, completely free.
  3. **Tier 3 (100% Offline Fail-Safe):** Browser-native **Web Speech API (`window.speechSynthesis`)** selecting `gu-IN` / `hi-IN` / `en-IN` voices so audio **never fails on stage even if venue Wi-Fi cuts out!**

### "5 Smart Questions to Ask Your Doctor" Card
Auto-generates 5 concise, respectful, evidence-backed questions tailored directly to the patient's specific prescription & lab clashes (e.g., *"My Vitamin B12 is 148 pg/mL and I have been taking Metformin — should I add a B12 supplement?"*, *"Since I take Clopidogrel daily, what painkiller is safest for my knee pain instead of Diclofenac?"*, *"Can I switch my Telmisartan 40mg and Atorvastatin 10mg to WHO-GMP Jan Aushadhi generics?"*).

---

# Part 5: Clinical Reference Datasets & Production Seed Data

> **Engineering Note:** Every dataset below is production-structured so you and your friend can drop them directly into `/src/data/*.json` during the hackathon — giving you an instant, zero-latency, deterministic clinical engine that works even offline!

---

## 5.1 Indian Prescription Shorthand & Dosing Grammar Dictionary

| Written Shorthand | Latin / Origin | Meaning | Expanded Schedule | Meal / Timing Rule |
| :--- | :--- | :--- | :--- | :--- |
| `1-0-0` | Indian Numeric | Once daily (Morning) | Morning: 1, Afternoon: 0, Night: 0 | Per AC/PC tag |
| `0-0-1` | Indian Numeric | Once daily (Night) | Morning: 0, Afternoon: 0, Night: 1 | Usually post-dinner / HS |
| `1-0-1` | Indian Numeric | Twice daily (Morning & Night) | Morning: 1, Afternoon: 0, Night: 1 | ~12 hours apart |
| `1-1-1` | Indian Numeric | Thrice daily | Morning: 1, Afternoon: 1, Night: 1 | ~8 hours apart |
| `1-1-1-1` | Indian Numeric | Four times daily | Every 6 hours | Space evenly |
| `½-0-½` | Indian Numeric | Half tablet twice daily | Morning: 0.5, Night: 0.5 | Only split scored tablets (never SR/XR/EC!) |
| `OD` | *Omne in die* | Once a day | 1 time/day | Check drug-specific timing |
| `BD` / `BID` | *Bis in die* | Twice a day | Morning & Night | 12-hour interval |
| `TDS` / `TID` | *Ter in die* | Three times a day | Morning, Afternoon, Night | 8-hour interval |
| `QID` | *Quater in die* | Four times a day | Every 6 hours | 6-hour interval |
| `HS` | *Hora somni* | At bedtime | Night before sleep | e.g., Statins, Montelukast, Sleep aids |
| `AC` / `BBF` | *Ante cibum* / Before Breakfast | Before food (empty stomach) | 30–45 min before meal | Critical for PPIs, Thyroxine, Glimepiride |
| `PC` / `AF` | *Post cibum* / After Food | After food | Immediately or 15 min after meal | Critical for NSAIDs, Metformin, Antibiotics |
| `SOS` / `PRN` | *Si opus sit* | Only when needed | As required (respect max daily cap!) | e.g., Fever, pain, acidity, vomiting |
| `STAT` | *Statim* | Immediately (single urgent dose) | Take right now once | Emergency / loading dose |
| `x 5d` / `x 1/52` | Duration notation | For 5 days / 1 week (`1/52` = 1 week, `1/12` = 1 month) | Duration tracker | Complete full course for antibiotics! |
| `Tab` / `Cap` / `Syp` / `Susp` / `Inj` / `Oint` / `Drops` | Dosage Forms | Tablet / Capsule / Syrup / Suspension / Injection / Ointment / Drops | Form tag | Flag SR/XR/CR/EC = **"Do NOT crush or chew"** |

---

## 5.2 Top 25 Indian Branded Medicines vs. Verified Generic Salts & Jan Aushadhi Prices (Seed JSON)

> *Note: Branded MRPs reflect typical 2025–2026 Indian retail strip pricing across leading brands (Sun Pharma, Cipla, USV, Micro Labs, Glenmark, Alkem, Abbott, GSK). Jan Aushadhi MRPs reflect official PMBJP/PMBI indicative pricing (all subject to periodic NPPA/PMBI revision; clearly labeled "Indicative MRP" in UI).*

```json
[
  {
    "id": "metformin-500",
    "common_brands": ["Glycomet 500", "Glyciphage 500", "Cetapin XR 500", "Obimet 500"],
    "active_salts": [{ "molecule": "Metformin Hydrochloride", "strength_mg": 500 }],
    "rxcui_primary": "6809",
    "therapeutic_class": "Antidiabetic (Biguanide)",
    "pack_size": "10 Tablets",
    "typical_brand_mrp_inr": 35.0,
    "jan_aushadhi_mrp_inr": 3.0,
    "savings_percent": 91,
    "timing_rule": "Take WITH or immediately AFTER meals to reduce stomach upset.",
    "narrow_therapeutic_index": false,
    "lasa_warning": "Often confused with Metoprolol (BP drug) in handwritten scripts."
  },
  {
    "id": "glimepiride-2",
    "common_brands": ["Amaryl 2mg", "Glimer 2", "Zoryl 2", "Glimestar 2"],
    "active_salts": [{ "molecule": "Glimepiride", "strength_mg": 2 }],
    "rxcui_primary": "25789",
    "therapeutic_class": "Antidiabetic (Sulfonylurea)",
    "pack_size": "10 Tablets",
    "typical_brand_mrp_inr": 62.0,
    "jan_aushadhi_mrp_inr": 5.5,
    "savings_percent": 91,
    "timing_rule": "Take 15–30 minutes BEFORE breakfast/first main meal. Never skip meals after taking (risk of low sugar).",
    "narrow_therapeutic_index": false,
    "lasa_warning": "Watch for low blood sugar (sweating, shakiness, dizziness)."
  },
  {
    "id": "glimepiride-2-metformin-500",
    "common_brands": ["Glycomet-GP 2", "Amaryl M2", "Geminer-2", "Zoryl-M2", "Glimestar-M2"],
    "active_salts": [
      { "molecule": "Glimepiride", "strength_mg": 2 },
      { "molecule": "Metformin Hydrochloride", "strength_mg": 500 }
    ],
    "rxcui_primary": "25789",
    "therapeutic_class": "Antidiabetic Combination",
    "pack_size": "10 Tablets",
    "typical_brand_mrp_inr": 145.0,
    "jan_aushadhi_mrp_inr": 16.0,
    "savings_percent": 89,
    "timing_rule": "Take immediately BEFORE or WITH breakfast. Do not crush SR/PR tablets.",
    "narrow_therapeutic_index": false,
    "lasa_warning": "Verify strength suffix carefully (GP1 vs GP2 vs GP2 Forte)."
  },
  {
    "id": "atorvastatin-10",
    "common_brands": ["Atorva 10", "Storvas 10", "Lipitor 10", "Tonact 10", "Lipikind 10"],
    "active_salts": [{ "molecule": "Atorvastatin", "strength_mg": 10 }],
    "rxcui_primary": "83367",
    "therapeutic_class": "Cholesterol Lowering (Statin)",
    "pack_size": "10 Tablets",
    "typical_brand_mrp_inr": 64.0,
    "jan_aushadhi_mrp_inr": 4.5,
    "savings_percent": 93,
    "timing_rule": "Take at the same time daily (commonly at night after dinner). Report unexplained muscle pain.",
    "narrow_therapeutic_index": false,
    "lasa_warning": null
  },
  {
    "id": "rosuvastatin-20",
    "common_brands": ["Rosuvas 20", "Rozavel 20", "Crestor 20", "Rozucor 20"],
    "active_salts": [{ "molecule": "Rosuvastatin", "strength_mg": 20 }],
    "rxcui_primary": "301542",
    "therapeutic_class": "Cholesterol Lowering (Statin)",
    "pack_size": "10 Tablets",
    "typical_brand_mrp_inr": 230.0,
    "jan_aushadhi_mrp_inr": 27.34,
    "savings_percent": 88,
    "timing_rule": "Take once daily at night or consistent time. Avoid heavy alcohol.",
    "narrow_therapeutic_index": false,
    "lasa_warning": "Confirm strength (5mg vs 10mg vs 20mg)."
  },
  {
    "id": "telmisartan-40",
    "common_brands": ["Telma 40", "Telmikind 40", "Tazloc 40", "Cresar 40", "Sartel 40"],
    "active_salts": [{ "molecule": "Telmisartan", "strength_mg": 40 }],
    "rxcui_primary": "73494",
    "therapeutic_class": "Blood Pressure (ARB)",
    "pack_size": "10 Tablets",
    "typical_brand_mrp_inr": 78.0,
    "jan_aushadhi_mrp_inr": 5.5,
    "savings_percent": 93,
    "timing_rule": "Take once daily in the morning with or without food. Stand up slowly to avoid dizziness.",
    "narrow_therapeutic_index": false,
    "lasa_warning": "Contraindicated in pregnancy. Do not combine casually with NSAIDs or potassium salt substitutes."
  },
  {
    "id": "amlodipine-5",
    "common_brands": ["Amlong 5", "Stamlo 5", "Amlokind 5", "Amlopres 5"],
    "active_salts": [{ "molecule": "Amlodipine Besylate", "strength_mg": 5 }],
    "rxcui_primary": "17767",
    "therapeutic_class": "Blood Pressure (Calcium Channel Blocker)",
    "pack_size": "10 Tablets",
    "typical_brand_mrp_inr": 28.0,
    "jan_aushadhi_mrp_inr": 2.5,
    "savings_percent": 91,
    "timing_rule": "Take once daily at the same time. Mild ankle swelling can occur — mention to doctor if bothersome.",
    "narrow_therapeutic_index": false,
    "lasa_warning": "NABH LASA Alert: Same-brand 2.5mg, 5mg, and 10mg strips look nearly identical!"
  },
  {
    "id": "losartan-50",
    "common_brands": ["Losar 50", "Repace 50", "Losakar 50", "Covance 50"],
    "active_salts": [{ "molecule": "Losartan Potassium", "strength_mg": 50 }],
    "rxcui_primary": "52175",
    "therapeutic_class": "Blood Pressure (ARB)",
    "pack_size": "10 Tablets",
    "typical_brand_mrp_inr": 85.0,
    "jan_aushadhi_mrp_inr": 12.1,
    "savings_percent": 86,
    "timing_rule": "Take once daily at the same time. Contraindicated in pregnancy.",
    "narrow_therapeutic_index": false,
    "lasa_warning": "NABH LASA Alert: Losar (BP drug) can be misread as Lasix (Furosemide diuretic)."
  },
  {
    "id": "pantoprazole-40",
    "common_brands": ["Pan 40", "Pantocid 40", "Pantop 40", "Pantodac 40"],
    "active_salts": [{ "molecule": "Pantoprazole Sodium", "strength_mg": 40 }],
    "rxcui_primary": "40790",
    "therapeutic_class": "Acidity / Gastric Protection (PPI)",
    "pack_size": "10 Tablets",
    "typical_brand_mrp_inr": 55.0,
    "jan_aushadhi_mrp_inr": 3.8,
    "savings_percent": 93,
    "timing_rule": "CRITICAL: Take 30–45 minutes BEFORE breakfast on an empty stomach. Swallow whole (enteric-coated).",
    "narrow_therapeutic_index": false,
    "lasa_warning": null
  },
  {
    "id": "pantoprazole-40-domperidone-30",
    "common_brands": ["Pan-D", "Pantocid DSR", "Pantop-D SR", "Pansec DSR"],
    "active_salts": [
      { "molecule": "Pantoprazole Sodium", "strength_mg": 40 },
      { "molecule": "Domperidone", "strength_mg": 30 }
    ],
    "rxcui_primary": "40790",
    "therapeutic_class": "Acidity + Reflux/Nausea Combination",
    "pack_size": "10 Capsules",
    "typical_brand_mrp_inr": 195.0,
    "jan_aushadhi_mrp_inr": 18.0,
    "savings_percent": 91,
    "timing_rule": "Take 30–45 minutes BEFORE breakfast on an empty stomach. Do not open sustained-release capsule.",
    "narrow_therapeutic_index": false,
    "lasa_warning": "Contains Domperidone — caution in elderly patients with heart rhythm (QT prolongation) history."
  },
  {
    "id": "omeprazole-20",
    "common_brands": ["Omez 20", "Ocid 20", "Lomac 20"],
    "active_salts": [{ "molecule": "Omeprazole", "strength_mg": 20 }],
    "rxcui_primary": "7646",
    "therapeutic_class": "Acidity / Gastric Protection (PPI)",
    "pack_size": "10 Capsules",
    "typical_brand_mrp_inr": 52.0,
    "jan_aushadhi_mrp_inr": 4.2,
    "savings_percent": 92,
    "timing_rule": "Take 30–45 minutes BEFORE breakfast.",
    "narrow_therapeutic_index": false,
    "lasa_warning": "Interacts with Clopidogrel (reduces clot-protection efficacy) — Pantoprazole is usually preferred with Clopidogrel."
  },
  {
    "id": "paracetamol-650",
    "common_brands": ["Dolo 650", "Calpol 650", "P-650", "Pacimol 650", "Crocin 650"],
    "active_salts": [{ "molecule": "Paracetamol (Acetaminophen)", "strength_mg": 650 }],
    "rxcui_primary": "161",
    "therapeutic_class": "Fever & Pain Reliever (Analgesic/Antipyretic)",
    "pack_size": "15 Tablets",
    "typical_brand_mrp_inr": 34.0,
    "jan_aushadhi_mrp_inr": 15.0,
    "savings_percent": 56,
    "timing_rule": "Take after food. Minimum 4–6 hours between doses. NEVER exceed 4,000 mg/day from ALL combined tablets.",
    "narrow_therapeutic_index": false,
    "lasa_warning": "DUPLICATE SALT TRAP: Hidden inside Combiflam, Zerodol-P, Sinarest, Sumo, Ultracet!"
  },
  {
    "id": "amoxicillin-500-clavulanate-125",
    "common_brands": ["Augmentin 625 Duo", "Moxikind-CV 625", "Clavam 625", "Moxclav 625"],
    "active_salts": [
      { "molecule": "Amoxicillin", "strength_mg": 500 },
      { "molecule": "Clavulanic Acid", "strength_mg": 125 }
    ],
    "rxcui_primary": "617995",
    "therapeutic_class": "Broad-Spectrum Antibiotic (Penicillin class)",
    "pack_size": "10 Tablets",
    "typical_brand_mrp_inr": 225.0,
    "jan_aushadhi_mrp_inr": 58.0,
    "savings_percent": 74,
    "timing_rule": "Take WITH meals to prevent diarrhea/stomach cramps. Finish the ENTIRE prescribed course even if you feel better.",
    "narrow_therapeutic_index": false,
    "lasa_warning": "Check for Penicillin allergy before taking!"
  },
  {
    "id": "azithromycin-500",
    "common_brands": ["Azithral 500", "Azee 500", "Aziwok 500", "Zady 500"],
    "active_salts": [{ "molecule": "Azithromycin", "strength_mg": 500 }],
    "rxcui_primary": "18631",
    "therapeutic_class": "Macrolide Antibiotic",
    "pack_size": "3 Tablets",
    "typical_brand_mrp_inr": 80.0,
    "jan_aushadhi_mrp_inr": 22.0,
    "savings_percent": 73,
    "timing_rule": "Take once daily at the same time (1 hr before or 2 hrs after antacids). Finish entire course.",
    "narrow_therapeutic_index": false,
    "lasa_warning": "Avoid taking simultaneously with aluminum/magnesium antacids (Digene/Gelusil)."
  },
  {
    "id": "cefixime-200",
    "common_brands": ["Taxim-O 200", "Zifi 200", "Mahacef 200", "Cefolac 200"],
    "active_salts": [{ "molecule": "Cefixime", "strength_mg": 200 }],
    "rxcui_primary": "25037",
    "therapeutic_class": "Cephalosporin Antibiotic",
    "pack_size": "10 Tablets",
    "typical_brand_mrp_inr": 118.0,
    "jan_aushadhi_mrp_inr": 35.0,
    "savings_percent": 70,
    "timing_rule": "Take after food. Complete the full prescribed days.",
    "narrow_therapeutic_index": false,
    "lasa_warning": "Check for cephalosporin/penicillin allergy."
  },
  {
    "id": "clopidogrel-75",
    "common_brands": ["Clopilet 75", "Deplatt 75", "Plavix 75", "Clopivas 75"],
    "active_salts": [{ "molecule": "Clopidogrel Bisulfate", "strength_mg": 75 }],
    "rxcui_primary": "32968",
    "therapeutic_class": "Blood Thinner (Antiplatelet)",
    "pack_size": "10 Tablets",
    "typical_brand_mrp_inr": 75.0,
    "jan_aushadhi_mrp_inr": 14.0,
    "savings_percent": 81,
    "timing_rule": "Take once daily at the same time. NEVER stop abruptly (especially after a heart stent) without your cardiologist!",
    "narrow_therapeutic_index": false,
    "lasa_warning": "High bleed risk if combined with OTC NSAID painkillers (Ibuprofen/Diclofenac/Aceclofenac)."
  },
  {
    "id": "aspirin-75",
    "common_brands": ["Ecosprin 75", "Loprin 75", "Delisprin 75"],
    "active_salts": [{ "molecule": "Aspirin (Acetylsalicylic Acid)", "strength_mg": 75 }],
    "rxcui_primary": "1191",
    "therapeutic_class": "Blood Thinner (Antiplatelet)",
    "pack_size": "14 Tablets",
    "typical_brand_mrp_inr": 6.5,
    "jan_aushadhi_mrp_inr": 2.7,
    "savings_percent": 58,
    "timing_rule": "Take AFTER food (commonly after lunch or dinner). Swallow enteric-coated tablet whole.",
    "narrow_therapeutic_index": false,
    "lasa_warning": "Avoid adding OTC NSAIDs; watch for black/tarry stools or unusual bruising."
  },
  {
    "id": "levothyroxine-50",
    "common_brands": ["Thyronorm 50", "Eltroxin 50", "Thyrox 50"],
    "active_salts": [{ "molecule": "Levothyroxine Sodium", "strength_mg": 0.05 }],
    "rxcui_primary": "10582",
    "therapeutic_class": "Thyroid Hormone Replacement",
    "pack_size": "100 Tablets (or 10's equiv)",
    "typical_brand_mrp_inr": 155.0,
    "jan_aushadhi_mrp_inr": 35.0,
    "savings_percent": 77,
    "timing_rule": "STRICT: Take early morning on an EMPTY stomach with plain water, 30–60 min before chai/coffee/breakfast. Keep 4-hour gap from Calcium & Iron!",
    "narrow_therapeutic_index": true,
    "lasa_warning": "PRECISION DOSE (NTI): Always consult your doctor before changing brands/strengths (25 vs 50 vs 75 vs 100 mcg)."
  },
  {
    "id": "calcium-500-vitd3",
    "common_brands": ["Shelcal 500", "Cipcal 500", "Gemcal", "Calcimax 500"],
    "active_salts": [
      { "molecule": "Elemental Calcium", "strength_mg": 500 },
      { "molecule": "Vitamin D3 (Cholecalciferol)", "strength_mg": 0.00625 }
    ],
    "rxcui_primary": "1897",
    "therapeutic_class": "Bone & Mineral Supplement",
    "pack_size": "15 Tablets",
    "typical_brand_mrp_inr": 144.0,
    "jan_aushadhi_mrp_inr": 22.0,
    "savings_percent": 85,
    "timing_rule": "Take AFTER lunch or dinner for best absorption. Keep 2–4 hours away from Thyroid pill & Iron tablets.",
    "narrow_therapeutic_index": false,
    "lasa_warning": "Blocks absorption of Levothyroxine, Ciprofloxacin, and Iron if taken simultaneously."
  },
  {
    "id": "ibuprofen-400-paracetamol-325",
    "common_brands": ["Combiflam", "Ibugesic Plus", "Flexon"],
    "active_salts": [
      { "molecule": "Ibuprofen", "strength_mg": 400 },
      { "molecule": "Paracetamol (Acetaminophen)", "strength_mg": 325 }
    ],
    "rxcui_primary": "5640",
    "therapeutic_class": "Pain & Inflammation (NSAID + Analgesic)",
    "pack_size": "20 Tablets",
    "typical_brand_mrp_inr": 48.0,
    "jan_aushadhi_mrp_inr": 12.0,
    "savings_percent": 75,
    "timing_rule": "Take strictly AFTER food. Short-term use only.",
    "narrow_therapeutic_index": false,
    "lasa_warning": "CONTAINS PARACETAMOL + NSAID: High GI bleed risk with Clopidogrel/Aspirin; kidney risk with high Creatinine; duplicate Paracetamol with Dolo 650!"
  },
  {
    "id": "aceclofenac-100-paracetamol-325",
    "common_brands": ["Zerodol-P", "Hifenac-P", "Dolokind Plus", "Aldigesic-P"],
    "active_salts": [
      { "molecule": "Aceclofenac", "strength_mg": 100 },
      { "molecule": "Paracetamol (Acetaminophen)", "strength_mg": 325 }
    ],
    "rxcui_primary": "23730",
    "therapeutic_class": "Pain & Joint Inflammation (NSAID + Analgesic)",
    "pack_size": "10 Tablets",
    "typical_brand_mrp_inr": 66.0,
    "jan_aushadhi_mrp_inr": 11.0,
    "savings_percent": 83,
    "timing_rule": "Take strictly AFTER food. Avoid prolonged self-medication.",
    "narrow_therapeutic_index": false,
    "lasa_warning": "CONTAINS PARACETAMOL + NSAID: Do not stack with Dolo 650, Combiflam, or blood thinners without doctor approval."
  },
  {
    "id": "montelukast-10-levocetirizine-5",
    "common_brands": ["Montair-LC", "Montek-LC", "Telekast-L", "Montina-L"],
    "active_salts": [
      { "molecule": "Montelukast", "strength_mg": 10 },
      { "molecule": "Levocetirizine", "strength_mg": 5 }
    ],
    "rxcui_primary": "88249",
    "therapeutic_class": "Allergy & Asthma Relief",
    "pack_size": "10 Tablets",
    "typical_brand_mrp_inr": 215.0,
    "jan_aushadhi_mrp_inr": 20.0,
    "savings_percent": 91,
    "timing_rule": "Take ONCE at NIGHT/bedtime (Levocetirizine can cause drowsiness).",
    "narrow_therapeutic_index": false,
    "lasa_warning": "Avoid driving immediately if it makes you sleepy."
  },
  {
    "id": "metoprolol-succinate-25",
    "common_brands": ["Betaloc 25", "Metolar XR 25", "Seloken XL 25", "Prolomet XL 25"],
    "active_salts": [{ "molecule": "Metoprolol Succinate", "strength_mg": 25 }],
    "rxcui_primary": "6918",
    "therapeutic_class": "Heart Rate & BP Control (Beta-Blocker)",
    "pack_size": "10 Tablets",
    "typical_brand_mrp_inr": 52.0,
    "jan_aushadhi_mrp_inr": 9.0,
    "savings_percent": 83,
    "timing_rule": "Take with or right after meals. NEVER stop suddenly (can cause rebound fast heartbeat/high BP).",
    "narrow_therapeutic_index": false,
    "lasa_warning": "LASA Alert: Metoprolol is frequently confused with Metformin in messy handwriting!"
  },
  {
    "id": "methylcobalamin-1500",
    "common_brands": ["Methycobal", "Nurokind-OD", "Neurobion Forte (B-Complex)", "Mecobalamin 1500"],
    "active_salts": [{ "molecule": "Methylcobalamin (Vitamin B12)", "strength_mg": 1.5 }],
    "rxcui_primary": "11248",
    "therapeutic_class": "Nerve Health & Vitamin B12 Supplement",
    "pack_size": "10 Tablets",
    "typical_brand_mrp_inr": 140.0,
    "jan_aushadhi_mrp_inr": 22.0,
    "savings_percent": 84,
    "timing_rule": "Take once daily after food. Especially beneficial for vegetarians and long-term Metformin users.",
    "narrow_therapeutic_index": false,
    "lasa_warning": null
  },
  {
    "id": "ciprofloxacin-500",
    "common_brands": ["Ciplox 500", "Cifran 500", "Alcipro 500"],
    "active_salts": [{ "molecule": "Ciprofloxacin", "strength_mg": 500 }],
    "rxcui_primary": "2551",
    "therapeutic_class": "Fluoroquinolone Antibiotic",
    "pack_size": "10 Tablets",
    "typical_brand_mrp_inr": 48.0,
    "jan_aushadhi_mrp_inr": 18.0,
    "savings_percent": 63,
    "timing_rule": "Drink plenty of water. Keep STRICT 2-hour gap from milk, curd, calcium, iron, or antacids!",
    "narrow_therapeutic_index": false,
    "lasa_warning": "FDA Boxed Warning: Report sudden tendon/heel pain immediately."
  }
]
```

---

## 5.3 High-Risk Indian Drug-Drug, Drug-Food & Drug-Lab Interaction Matrix (20 Critical Rules)

```json
[
  {
    "id": "DDI-001",
    "type": "drug_drug",
    "severity": "MAJOR",
    "drug_a": ["Clopidogrel"],
    "drug_b": ["Ibuprofen", "Diclofenac", "Aceclofenac", "Naproxen", "Mefenamic Acid", "Ketorolac"],
    "title": "High Risk of Stomach & Internal Bleeding",
    "mechanism": "Additive antiplatelet inhibition plus NSAID-induced gastric mucosal injury.",
    "patient_explanation": "Taking painkillers like Ibuprofen, Diclofenac, or Aceclofenac while on Clopidogrel (a blood thinner) sharply increases the risk of severe stomach ulcers and bleeding.",
    "doctor_question": "I am taking Clopidogrel — is it safe for me to use this painkiller, or is there a gentler alternative like Paracetamol or a stomach protector?"
  },
  {
    "id": "DDI-002",
    "type": "drug_drug",
    "severity": "MAJOR",
    "drug_a": ["Aspirin"],
    "drug_b": ["Ibuprofen", "Diclofenac", "Aceclofenac", "Naproxen"],
    "title": "Bleeding Risk + Reduced Heart Protection",
    "mechanism": "NSAIDs compound GI hemorrhage risk and Ibuprofen specifically blocks Aspirin's COX-1 cardioprotective binding site.",
    "patient_explanation": "Combining regular NSAID painkillers with low-dose Aspirin increases stomach bleeding risk and can even block Aspirin from protecting your heart.",
    "doctor_question": "Since I take daily Ecosprin/Aspirin, how should I safely manage pain without raising stomach bleed risk?"
  },
  {
    "id": "DDI-003",
    "type": "drug_drug",
    "severity": "MAJOR",
    "drug_a": ["Telmisartan", "Losartan", "Olmesartan", "Ramipril", "Enalapril"],
    "drug_b": ["Ibuprofen", "Diclofenac", "Aceclofenac", "Naproxen"],
    "title": "Kidney Stress & Weakened BP Control ('Triple Whammy' Risk)",
    "mechanism": "ARBs/ACEIs dilate efferent arterioles while NSAIDs constrict afferent arterioles, dropping glomerular filtration pressure.",
    "patient_explanation": "Painkillers (NSAIDs) can make your BP medicine work less effectively and put sudden strain on your kidneys — especially if you are dehydrated or also take a water pill (diuretic).",
    "doctor_question": "Is this painkiller safe alongside my BP medicine, and should we monitor my kidney function?"
  },
  {
    "id": "DDI-004",
    "type": "drug_drug",
    "severity": "MODERATE",
    "drug_a": ["Clopidogrel"],
    "drug_b": ["Omeprazole", "Esomeprazole"],
    "title": "Acidity Capsule Can Weaken Your Blood Thinner",
    "mechanism": "Omeprazole strongly inhibits CYP2C19, the liver enzyme required to activate Clopidogrel.",
    "patient_explanation": "Omeprazole can block your body from properly activating Clopidogrel. Doctors often prefer Pantoprazole instead when stomach protection is needed alongside Clopidogrel.",
    "doctor_question": "Should I switch from Omeprazole to Pantoprazole so it doesn't interfere with my Clopidogrel?"
  },
  {
    "id": "DDI-005",
    "type": "drug_drug",
    "severity": "MODERATE",
    "drug_a": ["Atorvastatin"],
    "drug_b": ["Clopidogrel"],
    "title": "Shared Liver Processing (Monitor Closely)",
    "mechanism": "Competitive CYP3A4 hepatic pathway utilization (widely co-prescribed in Indian cardiology, requires clinical context).",
    "patient_explanation": "Both medicines are very commonly prescribed together for heart protection, though they share a processing pathway in the liver. Do not stop either — just ensure your cardiologist is aware of all doses.",
    "doctor_question": "Confirming my Atorvastatin and Clopidogrel doses are optimal together for my heart care."
  },
  {
    "id": "DDI-006",
    "type": "drug_drug",
    "severity": "MAJOR",
    "drug_a": ["Atorvastatin", "Simvastatin"],
    "drug_b": ["Clarithromycin", "Erythromycin", "Itraconazole", "Ketoconazole"],
    "title": "Severe Muscle Toxicity (Rhabdomyolysis) Risk",
    "mechanism": "Strong CYP3A4 inhibition dramatically spikes statin blood levels.",
    "patient_explanation": "This antibiotic/antifungal blocks your body from clearing your cholesterol pill, which can cause severe muscle breakdown and kidney strain.",
    "doctor_question": "Should I temporarily pause my statin while taking this antibiotic/antifungal, or use an alternative?"
  },
  {
    "id": "DDI-007",
    "type": "drug_drug",
    "severity": "MODERATE",
    "drug_a": ["Levothyroxine"],
    "drug_b": ["Elemental Calcium", "Calcium Carbonate", "Ferrous Sulfate", "Iron", "Aluminum Hydroxide", "Magnesium Hydroxide", "Sucralfate"],
    "title": "Blocked Thyroid Medicine Absorption (4-Hour Spacing Required)",
    "mechanism": "Divalent/trivalent cations bind Levothyroxine in the gut, cutting absorption by up to 50%.",
    "patient_explanation": "Calcium, Iron, or Antacids taken near your thyroid pill bind to it in the stomach so it can't work properly. Always separate them by at least 4 full hours!",
    "doctor_question": "Can I take my Thyroid tablet at 6:30 AM empty stomach and move my Calcium/Iron tablet to after lunch or dinner?"
  },
  {
    "id": "DDI-008",
    "type": "drug_drug",
    "severity": "MODERATE",
    "drug_a": ["Ciprofloxacin", "Levofloxacin", "Ofloxacin", "Doxycycline"],
    "drug_b": ["Elemental Calcium", "Iron", "Zinc", "Aluminum Hydroxide", "Magnesium Hydroxide"],
    "title": "Antibiotic Failure Risk (Chelation — 2-Hour Gap Required)",
    "mechanism": "Metal cations form insoluble chelates with fluoroquinolones/tetracyclines in the GI tract.",
    "patient_explanation": "Taking Calcium, Iron, Zinc, or Antacids (or even a glass of milk) at the same time as this antibiotic stops the antibiotic from entering your bloodstream.",
    "doctor_question": "Confirming I should keep a strict 2-hour gap between this antibiotic and dairy/supplements."
  },
  {
    "id": "DDI-009",
    "type": "drug_drug",
    "severity": "MODERATE",
    "drug_a": ["Metformin"],
    "drug_b": ["Furosemide", "Torsemide", "Hydrochlorothiazide"],
    "title": "Dehydration & Metformin Accumulation Caution",
    "mechanism": "Loop/thiazide diuretics can elevate Metformin plasma concentration and risk volume depletion / AKI.",
    "patient_explanation": "Water pills (diuretics) combined with Metformin require good hydration and periodic kidney checks so Metformin does not build up in the body.",
    "doctor_question": "How often should I check my Serum Creatinine/eGFR while taking both Metformin and my diuretic?"
  },
  {
    "id": "DDI-010",
    "type": "drug_drug",
    "severity": "MAJOR",
    "drug_a": ["Telmisartan", "Losartan", "Ramipril"],
    "drug_b": ["Spironolactone", "Potassium Chloride", "Eplerenone"],
    "title": "Dangerously High Blood Potassium (Hyperkalemia) Risk",
    "mechanism": "Dual RAAS/aldosterone blockade reduces renal potassium excretion.",
    "patient_explanation": "Both medicines cause your body to hold onto potassium. Too much potassium in the blood can disturb heart rhythm — regular electrolyte blood tests are essential.",
    "doctor_question": "When should I get my Serum Potassium checked next while on these two medicines?"
  },
  {
    "id": "DDI-011",
    "type": "drug_drug",
    "severity": "MAJOR",
    "drug_a": ["Glimepiride", "Gliclazide", "Glibenclamide", "Insulin"],
    "drug_b": ["Metoprolol", "Atenolol", "Propranolol"],
    "title": "Masked Low Blood Sugar Symptoms",
    "mechanism": "Beta-blockers blunt adrenergic warning signs of hypoglycemia (palpitations, tremor) except sweating.",
    "patient_explanation": "Your heart/BP beta-blocker can hide the usual shaking or fast heartbeat that warns you of low blood sugar. Watch closely for sudden sweating or confusion, and check fingerstick sugar regularly.",
    "doctor_question": "What low blood sugar signs should I watch for since I take both a beta-blocker and a diabetes medicine?"
  },
  {
    "id": "DDI-012",
    "type": "drug_drug",
    "severity": "MAJOR",
    "drug_a": ["Azithromycin", "Levofloxacin", "Domperidone", "Ondansetron"],
    "drug_b": ["Domperidone", "Azithromycin", "Levofloxacin", "Amitriptyline"],
    "title": "Additive Heart Rhythm (QT Prolongation) Caution",
    "mechanism": "Combined hERG potassium channel blockade can prolong cardiac QT interval.",
    "patient_explanation": "Taking multiple medicines that affect heart electrical timing (like Domperidone in Pan-D plus Azithromycin) needs extra caution, especially in seniors or people with heart history.",
    "doctor_question": "Since Pan-D contains Domperidone and I was also prescribed Azithromycin/Levofloxacin, is this combination safe for my heart?"
  },
  {
    "id": "DUPE-001",
    "type": "duplicate_salt",
    "severity": "MAJOR",
    "molecule": "Paracetamol (Acetaminophen)",
    "max_daily_mg": 4000,
    "caution_daily_mg": 3000,
    "title": "Hidden Duplicate Paracetamol — Liver Overdose Warning",
    "patient_explanation": "Multiple medicines on your list contain Paracetamol (often hidden inside fever, body-pain, and cold tablets like Dolo, Combiflam, Zerodol-P, Sinarest). Exceeding 4,000 mg in 24 hours can seriously injure the liver.",
    "doctor_question": "Two of my tablets contain Paracetamol — which single one should I take so I stay safely under the daily limit?"
  },
  {
    "id": "DLAB-001",
    "type": "drug_lab",
    "severity": "MAJOR",
    "drug": ["Metformin"],
    "lab_marker": "Serum Creatinine",
    "condition": "value > 1.5",
    "title": "Metformin + Elevated Kidney Creatinine Alert",
    "patient_explanation": "Your blood report shows elevated Serum Creatinine (a sign your kidneys are filtering slower). Because Metformin leaves the body through the kidneys, your doctor must review your dose or eGFR promptly.",
    "doctor_question": "My Serum Creatinine is elevated on my new blood report — should my Metformin dose be adjusted?"
  },
  {
    "id": "DLAB-002",
    "type": "drug_lab",
    "severity": "MODERATE",
    "drug": ["Metformin"],
    "lab_marker": "Vitamin B12",
    "condition": "value < 200",
    "title": "Metformin-Linked Vitamin B12 Deficiency Detected",
    "patient_explanation": "Long-term Metformin is well-known to reduce Vitamin B12 absorption, and your lab report shows low B12. Left untreated, this causes fatigue and nerve tingling that looks like diabetic neuropathy.",
    "doctor_question": "My B12 is low while on Metformin — should we start a Methylcobalamin supplement?"
  },
  {
    "id": "DLAB-003",
    "type": "drug_lab",
    "severity": "MAJOR",
    "drug": ["Atorvastatin", "Rosuvastatin", "Simvastatin"],
    "lab_marker": "SGPT (ALT)",
    "condition": "value > 120",
    "title": "Statin + Significantly Elevated Liver Enzyme (SGPT/ALT)",
    "patient_explanation": "Your liver enzyme (SGPT/ALT) is over 3x normal while you are prescribed a cholesterol statin. Please share this report with your doctor promptly before continuing the same dose.",
    "doctor_question": "My SGPT liver enzyme is elevated — should we recheck LFT or adjust my statin dose?"
  },
  {
    "id": "DLAB-004",
    "type": "drug_lab",
    "severity": "MAJOR",
    "drug": ["Ibuprofen", "Diclofenac", "Aceclofenac", "Naproxen"],
    "lab_marker": "Serum Creatinine",
    "condition": "value > 1.3",
    "title": "NSAID Painkiller + Elevated Kidney Creatinine Danger",
    "patient_explanation": "Your report shows raised kidney creatinine. NSAID painkillers reduce blood flow to the kidneys and can worsen kidney function rapidly.",
    "doctor_question": "Given my elevated creatinine, what kidney-safe pain relief can I use instead of this NSAID?"
  },
  {
    "id": "DLAB-005",
    "type": "drug_lab",
    "severity": "MAJOR",
    "drug": ["Telmisartan", "Losartan", "Ramipril", "Spironolactone"],
    "lab_marker": "Serum Potassium",
    "condition": "value > 5.0",
    "title": "BP Medicine + High Blood Potassium Alert",
    "patient_explanation": "Your blood potassium is above normal while you are taking a medicine that raises potassium further. Contact your doctor promptly to review electrolytes.",
    "doctor_question": "My Serum Potassium is high on my lab report — do we need to adjust my BP tablet or diet?"
  },
  {
    "id": "DLAB-006",
    "type": "drug_lab",
    "severity": "MAJOR",
    "drug": ["Aspirin", "Clopidogrel", "Warfarin"],
    "lab_marker": "Platelet Count",
    "condition": "value < 100000",
    "title": "Blood Thinner + Low Platelets (Bleeding Risk!)",
    "patient_explanation": "Your platelet count is below 1,00,000/µL while on a blood thinner (very important to check during fever/dengue season!). Consult your doctor urgently.",
    "doctor_question": "My platelets are low while taking a blood thinner — should I hold or adjust it until platelets recover?"
  },
  {
    "id": "DLAB-007",
    "type": "drug_lab",
    "severity": "MODERATE",
    "drug": ["Paracetamol"],
    "lab_marker": "SGPT (ALT)",
    "condition": "value > 80",
    "title": "Paracetamol Caution With Elevated Liver Enzymes",
    "patient_explanation": "Your liver enzymes are elevated, meaning your liver is already working hard. Keep Paracetamol doses strictly minimal and never exceed 2,000 mg/day without doctor clearance.",
    "doctor_question": "Since my liver enzymes are raised, what is my safe maximum daily dose of Paracetamol?"
  }
]
```

---

## 5.4 NABH Look-Alike Sound-Alike (LASA) Red-Flag Dictionary (Tall-Man Lettering)

RxXray embeds a deterministic NABH-aligned LASA vigilance list so whenever handwritten vision output matches one of these high-risk Indian look-alike/sound-alike drug names, it flashes an unmistakable Tall-Man Lettering confirmation card:

| High-Risk Drug A (Tall-Man) | Confused With Drug B (Tall-Man) | Why Confusion Is Dangerous |
| :--- | :--- | :--- |
| `DAO`nil *(Glibenclamide — Diabetes)* | `DUO`dil *(Analgesic — Pain)* | Fatal severe hypoglycemia/coma in non-diabetics! |
| `MET`formin *(Diabetes)* | `METO`prolol *(Heart/BP Beta-Blocker)* | Slowed heart rate / dangerously low BP vs uncontrolled sugar |
| `LOS`ar *(Losartan — BP)* | `LAS`ix *(Furosemide — Strong Diuretic)* | Severe dehydration, electrolyte crash, fainting |
| `HUMU`lin *(Regular/NPH Insulin)* | `HUMA`log *(Rapid-Acting Insulin)* | Immediate severe hypoglycemic shock |
| `dop`AMINE | `dob`UTAMINE | Critical-care cardiovascular emergency mix-up |
| `cef`TRIAXONE | `cef`OTAXIME | Wrong antibiotic dosing / spectrum |
| `hydr`ALAZINE *(BP)* | `hydr`OXYZINE *(Allergy/Itching)* | Severe blood pressure drop vs heavy sedation |
| `clon`AZEPAM *(Anxiety/Seizure)* | `cloz`APINE *(Antipsychotic)* | Severe agranulocytosis / cardiac & sedation toxicity |
| `R-Cin` *(Rifampicin alone)* | `R-Cinex` *(Rifampicin + Isoniazid)* | Incomplete TB treatment → drug-resistant TB |
| `Amlodipine 2.5mg` | `Amlodipine 10mg` | 4x blood pressure overdose due to identical strip packaging |

---

## 5.5 Complete Indian Pathology Biomarker Reference Table (40+ Core Parameters, ICMR/NABL Aligned)

| Panel | Biomarker | Unit | Normal Range (Male) | Normal Range (Female) | Critical Flag | Plain-English Meaning |
| :--- | :--- | :--- | :---: | :---: | :---: | :--- |
| **CBC** | Hemoglobin (Hb) | g/dL | 13.0 – 17.0 | 12.0 – 15.0 | `< 8.0` or `> 19.0` | Oxygen-carrying protein in blood; low = anemia/fatigue |
| **CBC** | Total WBC (TLC) | /µL | 4,000 – 11,000 | 4,000 – 11,000 | `< 2,000` or `> 20,000` | Infection-fighting immune cells; high often = infection |
| **CBC** | Platelet Count | /µL | 1,50,000 – 4,00,000 | 1,50,000 – 4,00,000 | `< 50,000` or `> 8,00,000` | Blood clotting cells (crucial to watch in viral fever/dengue) |
| **CBC** | RBC Count | million/µL | 4.5 – 5.9 | 4.0 – 5.2 | `< 3.0` | Total red blood cell count |
| **CBC** | PCV / Hematocrit | % | 41 – 53 | 36 – 46 | `< 25` or `> 58` | Percentage of blood volume made of red cells |
| **CBC** | MCV | fL | 80 – 100 | 80 – 100 | `< 70` or `> 110` | Average red cell size (Low = Iron clue; High = B12 clue!) |
| **CBC** | MCH | pg | 27 – 33 | 27 – 33 | — | Average hemoglobin weight per red cell |
| **CBC** | MCHC | g/dL | 31.5 – 36.0 | 31.5 – 36.0 | — | Hemoglobin concentration inside red cells |
| **CBC** | Neutrophils | % | 40 – 70 | 40 – 70 | `> 85` | Bacterial infection responder white cells |
| **CBC** | Lymphocytes | % | 20 – 40 | 20 – 40 | — | Viral infection & adaptive immunity white cells |
| **CBC** | Eosinophils | % | 1 – 4 | 1 – 4 | `> 10` | Allergy, asthma, or parasitic response cells |
| **Diabetes** | **HbA1c** | % | `< 5.7` (Pre: `5.7–6.4`) | `< 5.7` (Pre: `5.7–6.4`) | `>= 9.0` | 3-month average blood sugar; `>= 6.5%` = Diabetes range |
| **Diabetes** | Fasting Blood Sugar (FBS) | mg/dL | 70 – 100 | 70 – 100 | `< 55` or `> 250` | Morning sugar after 8–12 hr fast (`>= 126` = Diabetes range) |
| **Diabetes** | Post-Prandial Sugar (PPBS) | mg/dL | `< 140` | `< 140` | `> 300` | Blood sugar 2 hours after eating (`>= 200` = Diabetes range) |
| **Lipid** | Total Cholesterol | mg/dL | `< 200` | `< 200` | `>= 240` | Overall cholesterol load in bloodstream |
| **Lipid** | Triglycerides | mg/dL | `< 150` | `< 150` | `>= 500` | Blood fats linked to carbs/sugar & fatty liver |
| **Lipid** | HDL ("Good" Cholesterol) | mg/dL | `> 40` | `> 50` | `< 30` | Protective cholesterol that clears arteries |
| **Lipid** | LDL ("Bad" Cholesterol) | mg/dL | `< 100` | `< 100` | `>= 190` | Plaque-forming cholesterol (target `< 70` in cardiac patients) |
| **Lipid** | VLDL Cholesterol | mg/dL | 2 – 30 | 2 – 30 | `> 50` | Triglyceride-carrying cholesterol fraction |
| **Lipid** | Total Chol / HDL Ratio | ratio | `< 4.5` | `< 4.5` | `> 6.0` | Heart risk ratio (lower is better) |
| **Liver (LFT)** | Total Bilirubin | mg/dL | 0.2 – 1.2 | 0.2 – 1.2 | `> 3.0` | Bile pigment; high levels cause jaundice/yellow eyes |
| **Liver (LFT)** | Direct Bilirubin | mg/dL | 0.0 – 0.3 | 0.0 – 0.3 | `> 1.5` | Processed bilirubin leaving the liver |
| **Liver (LFT)** | **SGOT (AST)** | U/L | 10 – 40 | 10 – 40 | `> 150` | Liver & muscle enzyme; rises with liver inflammation |
| **Liver (LFT)** | **SGPT (ALT)** | U/L | 7 – 56 *(opt <40)* | 7 – 45 *(opt <35)* | `> 150` | Most liver-specific enzyme (fatty liver / drug strain) |
| **Liver (LFT)** | Alkaline Phosphatase (ALP) | U/L | 44 – 147 | 44 – 147 | `> 300` | Bile duct & bone activity enzyme |
| **Liver (LFT)** | Total Protein | g/dL | 6.0 – 8.3 | 6.0 – 8.3 | `< 5.0` | Overall blood protein nutrition & liver synthesis |
| **Liver (LFT)** | Serum Albumin | g/dL | 3.5 – 5.5 | 3.5 – 5.5 | `< 2.8` | Key liver-made protein keeping fluid inside vessels |
| **Kidney (KFT)** | **Serum Creatinine** | mg/dL | 0.7 – 1.3 | 0.6 – 1.1 | `> 2.0` | Waste filtered by kidneys; rises when kidney filtering slows |
| **Kidney (KFT)** | Blood Urea Nitrogen (BUN) | mg/dL | 7 – 20 | 7 – 20 | `> 40` | Protein waste marker; rises in dehydration or kidney strain |
| **Kidney (KFT)** | Serum Urea | mg/dL | 15 – 45 | 15 – 45 | `> 80` | Kidney waste clearance marker |
| **Kidney (KFT)** | Uric Acid | mg/dL | 3.5 – 7.2 | 2.6 – 6.0 | `> 9.0` | High levels trigger gout (big-toe/joint pain) & kidney stones |
| **Kidney (KFT)** | Sodium (Na+) | mEq/L | 135 – 145 | 135 – 145 | `< 128` or `> 152` | Vital fluid & nerve balance electrolyte |
| **Kidney (KFT)** | **Potassium (K+)** | mEq/L | 3.5 – 5.0 | 3.5 – 5.0 | `< 3.0` or `> 5.8` | Heart-rhythm electrolyte (critical with BP meds!) |
| **Kidney (KFT)** | Chloride (Cl-) | mEq/L | 96 – 106 | 96 – 106 | `< 85` or `> 115` | Acid-base balance electrolyte |
| **Thyroid** | **TSH** | µIU/mL | 0.4 – 4.2 | 0.4 – 4.2 | `< 0.1` or `> 10.0` | Master thyroid thermostat (High = underactive; Low = overactive) |
| **Thyroid** | Total T3 | ng/dL | 80 – 200 | 80 – 200 | — | Active thyroid metabolism hormone |
| **Thyroid** | Total T4 | µg/dL | 5.1 – 14.1 | 5.1 – 14.1 | — | Main thyroid storage hormone |
| **Thyroid** | Free T3 (FT3) | pg/mL | 2.0 – 4.4 | 2.0 – 4.4 | — | Unbound active T3 available to cells |
| **Thyroid** | Free T4 (FT4) | ng/dL | 0.93 – 1.7 | 0.93 – 1.7 | `< 0.6` or `> 2.5` | Unbound free T4 hormone |
| **Vitamins** | **Vitamin D (25-OH)** | ng/mL | 30 – 100 | 30 – 100 | `< 10` or `> 150` | Bone, mood & immunity vitamin (`<20` Deficient; `20–29` Insufficient) |
| **Vitamins** | **Vitamin B12** | pg/mL | 200 – 900 *(opt >350)* | 200 – 900 *(opt >350)* | `< 150` | Nerve, memory & red cell vitamin (60% Indian adults deficient!) |
| **Vitamins** | Serum Ferritin | ng/mL | 30 – 400 | 15 – 150 | `< 10` | Stored iron reserves (drops before hemoglobin falls) |

---

# Part 6: System Architecture, API Integrations & Tech Stack

## 6.1 End-to-End Hybrid Agentic Pipeline Architecture

RxXray deliberately rejects the fragile *"stuff image into one chatbot prompt and pray"* anti-pattern. Instead, it implements a **deterministic-grounded 5-stage clinical intelligence pipeline** where AI handles messy human visual/linguistic ambiguity and deterministic clinical APIs & rule tables own safety verification and pricing arithmetic.

```mermaid
flowchart TD
    subgraph Client["1. Client Layer (Browser / Mobile PWA — Zero Retention Option)"]
        U1["Handwritten Rx Photo (JPG/PNG)"] --> PP["Canvas Pre-Processor\n(Contrast Boost + Optional PII Blur)"]
        U2["Pathology Lab PDF / Image"] --> PDF["PDF Page Extractor\n(pdf.js / Text + Image Render)"]
        CTX["Patient Context Chips\n(Sex, Age Bracket, Allergies, EN/HI/GU)"]
    end

    subgraph Vision["2. Multimodal Vision & Structured Extraction (Claude API)"]
        PP --> V1["Rx Vision Extractor\n(Brand, Strength, 1-0-1, AC/PC, Confidence)"]
        PDF --> V2["Lab Vision & Table Extractor\n(Biomarker, Value, Unit, Printed Ref Range)"]
    end

    subgraph Deterministic["3. Deterministic Clinical Grounding & Safety Layer (Zero Hallucination)"]
        V1 --> FUZZ["Indian Brand-to-Salt Fuzzy Linker\n(Local PMBJP + Indian Medicine DB)"]
        FUZZ --> LASA["NABH LASA & Confidence Lock\n(Tall-Man Lettering + Verify Gate)"]
        FUZZ --> RXN["NIH RxNorm REST API\n(rxcui Normalization — Free, No Key)"]
        FUZZ --> DUPE["Duplicate Active-Salt Aggregator\n(Daily mg Sum e.g. Paracetamol <= 4000mg)"]
        FUZZ --> DDI["Local Indian High-Risk DDI Engine\n(DDInter-Aligned 20+ Critical Rules)"]
        RXN --> FDA["OpenFDA Drug Label API\n(Official Warnings & Interactions — Free)"]
        V2 --> LAB["ICMR/NABL Biomarker Scorer\n+ Cross-Marker Pattern Engine"]
        FUZZ --> XDOC["Cross-Document Drug <-> Lab Engine\n(e.g. Metformin + Creatinine, Statin + SGPT)"]
        LAB --> XDOC
        FUZZ --> COST["Jan Aushadhi PMBJP Arbitrage Engine\n(Monthly & Annual INR Savings + NTI Guard)"]
    end

    subgraph Synthesis["4. Patient-Friendly Synthesis & Multilingual Voice Layer"]
        DDI & DUPE & FDA & XDOC & LAB & COST & CTX --> SYN["Clinical Communication Synthesizer\n(4-Slot Daily Pill Timetable + 5 Doctor Questions\n+ Native EN / Hindi / Gujarati Spoken Script)"]
        SYN --> TTS["3-Tier Voice Cascade\n1. Sarvam AI Bulbul (Native Indic)\n2. Edge Neural TTS (hi-IN / gu-IN)\n3. Web Speech API (Offline Fail-Safe)"]
    end

    subgraph UI["5. Interactive Clinical Workspace"]
        LASA & DDI & DUPE & FDA & XDOC --> DASH["Safety & Cross-Check Dashboard"]
        LAB --> GAUGE["Visual Organ-System Biomarker Gauges"]
        COST --> SAVE["Jan Aushadhi Savings + Pharmacist Card"]
        SYN & TTS --> SCHED["Parent Pill Schedule + Audio Player + WhatsApp Export"]
    end
```

---

## 6.2 Why Hybrid Beats Pure-LLM Prompting (The Architecture Judges Respect)

| Failure Mode of Raw LLM Apps | How RxXray's Hybrid Architecture Eliminates It |
| :--- | :--- |
| **Hallucinated Drug Interactions** (making up scary or missed clashes) | Pairwise deterministic screening across decomposed active salts + live verbatim excerpts pulled from **OpenFDA official drug labels** (`api.fda.gov`). |
| **Hallucinated Medicine Prices** (guessing fake ₹ numbers) | Exact lookup against the local seeded **PMBJP Jan Aushadhi + Indian Branded MRP JSON catalog**, with transparent *"Indicative MRP — Verify at Kendra"* labeling. |
| **Guessing Unreadable Handwriting** (lethal LASA errors like *Daonil* vs *Duodil*) | Vision model emits explicit `confidence` (0.0–1.0) + visual ambiguity notes; anything `< 0.65` triggers a **Hard Safety Lock** + NABH Tall-Man Lettering alert requiring pharmacist confirmation. |
| **Arithmetic Errors on Daily Doses** (failing to catch duplicate Paracetamol) | Pure TypeScript deterministic code sums `strength_mg × doses_per_day` per active salt across ALL prescribed & OTC items and triggers a hard alert above `3,000 mg` / `4,000 mg`. |
| **Wrong Lab Reference Ranges** (using US units like mmol/L instead of Indian mg/dL) | Uses the lab's printed reference range first, then falls back to our verified **ICMR/NABL Indian mg/dL & g/dL gender-adjusted table**. |
| **Stage Demo Wi-Fi Failure** | Local deterministic engines + 3 realistic pre-cached Indian demo cases + browser Web Speech API fallback guarantee a **100% crash-proof 2-minute live demo** even offline! |

---

## 6.3 Exact External & Local API Integration Reference (Working Code Snippets)

### 1. NIH RxNorm / RxNav REST API (100% Free, Zero API Key Required)
Used to normalize any extracted active salt molecule into a globally standard **RxCUI** (Concept Unique Identifier).
- **Important 2025–2026 Engineering Note:** NLM discontinued its legacy `/interaction` endpoint on RxNav. **Do NOT waste hackathon minutes calling `/REST/interaction/interaction.json` — it is dead!** Instead, use RxNav strictly for **Normalization & Approximate Matching**, paired with our **Local DDI Matrix + OpenFDA Drug Label API**.

```typescript
// src/lib/apis/rxnorm.ts
const RXNORM_BASE = "https://rxnav.nlm.nih.gov/REST";

export interface RxNormMatch {
  rxcui: string | null;
  normalizedName: string;
  source: "exact" | "approximate" | "fallback";
}

export async function normalizeDrugToRxCUI(moleculeName: string): Promise<RxNormMatch> {
  try {
    // 1. Try exact match first
    const exactRes = await fetch(
      `${RXNORM_BASE}/rxcui.json?name=${encodeURIComponent(moleculeName)}&search=1`,
      { signal: AbortSignal.timeout(4000) }
    );
    if (exactRes.ok) {
      const data = await exactRes.json();
      const rxcui = data?.idGroup?.rxnormId?.[0];
      if (rxcui) {
        return { rxcui, normalizedName: moleculeName, source: "exact" };
      }
    }

    // 2. Fallback to approximate term matching (great for slight OCR typos!)
    const approxRes = await fetch(
      `${RXNORM_BASE}/approximateTerm.json?term=${encodeURIComponent(moleculeName)}&maxEntries=3`,
      { signal: AbortSignal.timeout(4000) }
    );
    if (approxRes.ok) {
      const data = await approxRes.json();
      const candidate = data?.approximateGroup?.candidate?.[0];
      if (candidate?.rxcui) {
        return {
          rxcui: candidate.rxcui,
          normalizedName: candidate.name || moleculeName,
          source: "approximate",
        };
      }
    }
  } catch {
    // Graceful offline / timeout degradation
  }
  return { rxcui: null, normalizedName: moleculeName, source: "fallback" };
}
```

---

### 2. OpenFDA Drug Label API (100% Free, Optional Free Key for Higher Limits)
Pulls verbatim official regulatory warnings, boxed warnings, drug interactions, and dosage guidance directly from the U.S. FDA Structured Product Labeling database (`240 req/min` without a key; `120,000 req/day` with free key).

```typescript
// src/lib/apis/openfda.ts
const OPENFDA_LABEL_URL = "https://api.fda.gov/drug/label.json";

export interface OpenFDACitation {
  genericName: string;
  boxedWarning?: string;
  drugInteractionsExcerpt?: string;
  warningsExcerpt?: string;
  adverseReactionsExcerpt?: string;
  fdaSetId?: string;
  sourceUrl: string;
}

// Map Indian INN names to USAN equivalents where they differ!
const INDIAN_TO_USAN_MAP: Record<string, string> = {
  paracetamol: "acetaminophen",
  salbutamol: "albuterol",
  adrenaline: "epinephrine",
  frusemide: "furosemide",
  glibenclamide: "glyburide",
  lignocaine: "lidocaine",
  pethidine: "meperidine",
};

export async function fetchOpenFDACitation(molecule: string): Promise<OpenFDACitation | null> {
  const cleanName = molecule.toLowerCase().replace(/\s*\(.*?\)/g, "").trim().split(" ")[0];
  const fdaQueryName = INDIAN_TO_USAN_MAP[cleanName] || cleanName;

  try {
    const url = `${OPENFDA_LABEL_URL}?search=openfda.generic_name:"${encodeURIComponent(
      fdaQueryName
    )}"&limit=1`;
    const res = await fetch(url, { signal: AbortSignal.timeout(4500) });
    if (!res.ok) return null;

    const json = await res.json();
    const label = json?.results?.[0];
    if (!label) return null;

    const clip = (arr?: string[], max = 420) =>
      arr?.[0] ? arr[0].replace(/\s+/g, " ").slice(0, max) + (arr[0].length > max ? "…" : "") : undefined;

    return {
      genericName: label.openfda?.generic_name?.[0] || fdaQueryName,
      boxedWarning: clip(label.boxed_warning, 320),
      drugInteractionsExcerpt: clip(label.drug_interactions, 450),
      warningsExcerpt: clip(label.warnings || label.warnings_and_cautions, 380),
      adverseReactionsExcerpt: clip(label.adverse_reactions, 260),
      fdaSetId: label.set_id,
      sourceUrl: label.set_id
        ? `https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=${label.set_id}`
        : `https://open.fda.gov/apis/drug/label/`,
    };
  } catch {
    return null;
  }
}
```
> **Pro Hackathon Detail:** Notice `INDIAN_TO_USAN_MAP` (`paracetamol` → `acetaminophen`, `glibenclamide` → `glyburide`, `salbutamol` → `albuterol`, `frusemide` → `furosemide`)! Most developers forget that India uses British/INN names while FDA uses USAN names — adding that 7-line mapper prevents silent lookup misses on India's #1 most common fever drug (`Dolo 650`)!

---

### 3. Claude Vision Structured Extraction Endpoint (Prescription + Lab Report)
Uses `@anthropic-ai/sdk` with strict JSON schema output so the vision model never returns free-form prose that breaks the UI.

```typescript
// src/lib/ai/visionExtractor.ts
import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

export const RX_EXTRACTION_SYSTEM_PROMPT = `
You are an expert Indian clinical pharmacist assistant specializing in decoding handwritten Indian clinic prescriptions and printed pathology lab reports.

CRITICAL SAFETY RULES:
1. NEVER hallucinate or invent a drug name or dosage if handwriting is unreadable. Set "confidence" below 0.60 and explain the ambiguity in "ambiguity_note".
2. Recognize common Indian brand names (e.g., Dolo 650, Pan-D, Augmentin 625, Glycomet-GP2, Telma 40, Atorva 10, Thyronorm 50, Shelcal 500, Ecosprin 75, Clopilet 75, Combiflam, Zerodol-P, Azithral 500, Montair-LC, Betaloc 25).
3. Decode Indian dosing shorthand accurately:
   - "1-0-1" = morning 1, afternoon 0, night 1 (twice daily)
   - "1-1-1" = thrice daily; "0-0-1" = night only; "1-0-0" = morning only
   - "OD" = once daily, "BD/BID" = twice daily, "TDS/TID" = thrice daily, "HS" = bedtime, "SOS" = as needed, "AC/BBF" = before food, "PC/AF" = after food
   - Duration: "x 5d" = 5 days, "x 1/52" = 7 days, "x 1/12" = 30 days
4. Return ONLY valid JSON matching the exact schema requested. No markdown fences, no commentary outside JSON.
`;

export async function extractPrescriptionFromImage(base64Image: string, mediaType: "image/jpeg" | "image/png" | "image/webp") {
  const response = await client.messages.create({
    model: process.env.CLAUDE_MODEL || "claude-sonnet-4-5-20250929",
    max_tokens: 2500,
    system: RX_EXTRACTION_SYSTEM_PROMPT,
    messages: [
      {
        role: "user",
        content: [
          {
            type: "image",
            source: { type: "base64", media_type: mediaType, data: base64Image },
          },
          {
            type: "text",
            text: `Extract all medicines, clinic metadata, and instructions from this prescription image into strict JSON:
{
  "prescription_date": string | null,
  "doctor_specialty_guess": string | null,
  "diagnosis_or_symptoms_noted": string[],
  "medications": [
    {
      "raw_text": string,
      "brand_name": string,
      "suspected_generic_salts": [{ "molecule": string, "strength_mg": number | null, "unit": string }],
      "dosage_form": "Tablet" | "Capsule" | "Syrup" | "Injection" | "Drops" | "Ointment" | "Other",
      "frequency_raw": string,
      "schedule_slots": { "early_morning_empty": number, "morning_after_food": number, "afternoon": number, "night": number, "sos": boolean },
      "meal_relation": "BEFORE_FOOD" | "AFTER_FOOD" | "EMPTY_STOMACH" | "WITH_FOOD" | "ANYTIME",
      "duration_days": number | null,
      "special_instructions": string | null,
      "confidence": number,
      "ambiguity_note": string | null
    }
  ],
  "overall_legibility_score": number
}`,
          },
        ],
      },
    ],
  });

  const textBlock = response.content.find((b) => b.type === "text");
  return JSON.parse(textBlock ? textBlock.text : "{}");
}
```

---

### 4. 3-Tier Multilingual Indian Voice Cascade (English + हिन्दी + ગુજરાતી)
Designed so that **even if Sarvam AI credits or venue Wi-Fi fail**, your voice playback seamlessly cascades to Edge Neural TTS or browser-native `window.speechSynthesis` in under 100ms!

```typescript
// src/app/api/tts/route.ts
import { NextRequest, NextResponse } from "next/server";

const SARVAM_LANG_MAP: Record<string, string> = {
  en: "en-IN",
  hi: "hi-IN",
  gu: "gu-IN",
};

export async function POST(req: NextRequest) {
  const { text, language = "en" } = await req.json();

  // Tier 1: Sarvam AI Bulbul TTS (Native Hinglish/Gujlish perfection — ₹100 free credits)
  if (process.env.SARVAM_API_KEY) {
    try {
      const sarvamRes = await fetch("https://api.sarvam.ai/text-to-speech", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "api-subscription-key": process.env.SARVAM_API_KEY,
        },
        body: JSON.stringify({
          inputs: [text.slice(0, 500)],
          target_language_code: SARVAM_LANG_MAP[language] || "en-IN",
          speaker: "meera",
          model: "bulbul:v2",
          pace: 0.95, // Slightly calm, clear pace for elderly parents!
          enable_preprocessing: true,
        }),
        signal: AbortSignal.timeout(8000),
      });

      if (sarvamRes.ok) {
        const data = await sarvamRes.json();
        if (data?.audios?.[0]) {
          return NextResponse.json({
            provider: "sarvam",
            audioBase64: data.audios[0],
            mimeType: "audio/wav",
          });
        }
      }
    } catch {
      // Fall through cleanly to client-side Web Speech API fallback
    }
  }

  // Tier 2/3 Signal: Tell client to invoke native Web Speech API (zero-latency fail-safe)
  return NextResponse.json({
    provider: "browser-speech",
    langCode: SARVAM_LANG_MAP[language] || "en-IN",
    text,
  });
}
```

---

## 6.4 Canonical TypeScript Data Contracts (Single Source of Truth Between Both Laptops)

Locking this file (`src/types/rxxray.ts`) at **Minute 10** allows Person A (Backend/Clinical Engines) and Person B (Frontend/UI) to work at 100% full speed in parallel with **zero merge conflicts**.

```typescript
// src/types/rxxray.ts

export type LanguageCode = "en" | "hi" | "gu";
export type SeverityLevel = "MAJOR" | "MODERATE" | "MINOR" | "INFO";
export type BiomarkerStatus = "CRITICAL_LOW" | "LOW" | "OPTIMAL" | "BORDERLINE_HIGH" | "HIGH" | "CRITICAL_HIGH";

export interface PatientContext {
  sex: "male" | "female";
  ageBracket: "18-40" | "41-60" | "60+";
  pregnantOrBreastfeeding: boolean;
  allergies: string[];
  language: LanguageCode;
}

export interface ActiveSalt {
  molecule: string;
  strengthMg: number | null;
  unit: string;
  rxcui?: string | null;
}

export interface DecodedMedication {
  id: string;
  rawText: string;
  brandName: string;
  salts: ActiveSalt[];
  dosageForm: string;
  therapeuticClass: string;
  frequencyRaw: string;
  mealRelation: "BEFORE_FOOD" | "AFTER_FOOD" | "EMPTY_STOMACH" | "WITH_FOOD" | "ANYTIME";
  scheduleSlots: {
    earlyMorningEmpty: number;
    morningAfterFood: number;
    afternoon: number;
    night: number;
    sos: boolean;
  };
  durationDays: number | null;
  timingRule: string;
  confidence: number; // 0.0 - 1.0
  needsPharmacistVerification: boolean; // true if confidence < 0.75
  ambiguityNote: string | null;
  lasaWarning: string | null;
  tallManLabel?: string;
  narrowTherapeuticIndex: boolean;
  fdaCitation?: {
    genericName: string;
    boxedWarning?: string;
    drugInteractionsExcerpt?: string;
    sourceUrl: string;
  } | null;
}

export interface DecodedBiomarker {
  id: string;
  panel: "CBC" | "Diabetes" | "Lipid" | "Liver" | "Kidney" | "Thyroid" | "Vitamins" | "Other";
  name: string;
  value: number;
  unit: string;
  refMin: number | null;
  refMax: number | null;
  status: BiomarkerStatus;
  percentPosition: number; // 0-100 for visual spectrum bar
  plainEnglishMeaning: string;
}

export interface CrossMarkerPattern {
  id: string;
  title: string;
  severity: SeverityLevel;
  involvedMarkers: string[];
  explanation: string;
}

export interface SafetyAlert {
  id: string;
  category: "DRUG_DRUG" | "DUPLICATE_SALT" | "DRUG_LAB" | "TIMING_CLASH" | "ALLERGY" | "LASA";
  severity: SeverityLevel;
  title: string;
  involvedItems: string[];
  mechanism: string;
  patientExplanation: string;
  doctorQuestion: string;
  fdaVerified: boolean;
  sourceUrl?: string;
}

export interface GenericSavingsItem {
  medicationId: string;
  prescribedBrand: string;
  exactSaltLabel: string;
  packSize: string;
  brandedMrpInr: number;
  janAushadhiMrpInr: number;
  savingsPerStripInr: number;
  savingsPercent: number;
  estimatedMonthlyBrandInr: number;
  estimatedMonthlyGenericInr: number;
  narrowTherapeuticIndexNote?: string;
}

export interface GenericSavingsSummary {
  items: GenericSavingsItem[];
  totalMonthlyBrandedInr: number;
  totalMonthlyGenericInr: number;
  totalMonthlySavingsInr: number;
  projectedAnnualSavingsInr: number;
  averageSavingsPercent: number;
}

export interface MultilingualSummary {
  language: LanguageCode;
  spokenScript60Sec: string;
  bulletHighlights: string[];
  doctorQuestions: string[];
  whatsappShareText: string;
}

export interface RxXrayAnalysisResult {
  analysisId: string;
  analyzedAtIso: string;
  overallSafetyScore: number; // 0-100
  emergencyTriageBanner: string | null;
  medications: DecodedMedication[];
  biomarkers: DecodedBiomarker[];
  crossMarkerPatterns: CrossMarkerPattern[];
  safetyAlerts: SafetyAlert[];
  savings: GenericSavingsSummary;
  summaries: Record<LanguageCode, MultilingualSummary>;
}
```

---

## 6.5 Recommended Zero-Friction Hackathon Tech Stack

Optimized for **maximum shipping velocity in 3 hours** with **zero DevOps friction**:

| Layer | Recommended Choice | Why It Wins at a 3-Hour Build Day |
| :--- | :--- | :--- |
| **Framework** | **Next.js 15 (App Router) + TypeScript** | Full-stack frontend + backend API routes in a single repo; instant `npm run dev` and 1-click Vercel deploy. |
| **Styling & Icons** | **Tailwind CSS + Lucide React** | Fast clinical-grade typography, clean cards, traffic-light gauges, zero CSS boilerplate. |
| **Vision & Synthesis AI** | **Anthropic SDK (`@anthropic-ai/sdk`)** | Native Claude Vision for handwritten prescriptions & multi-page lab PDFs + high-precision JSON extraction + native Hindi/Gujarati script generation. |
| **PDF Parsing** | **`pdf-parse` (server) OR Claude native PDF document blocks** | Claude API natively reads **PDF files directly** via `type: "document"` base64 blocks — zero fragile OCR/PDF-to-image conversion bugs! |
| **Clinical Grounding APIs** | **NIH RxNorm API + OpenFDA Label API** | 100% free, no signup blockers, live real-time clinical badges judges can click and verify. |
| **Indian Drug & Price DB** | **Local JSON Seed (`indian_drugs_pmbjp.json`) + Fuse.js** | Instant (<5ms) fuzzy brand-to-salt lookup + Jan Aushadhi MRP calculation — works 100% offline! |
| **Multilingual Audio** | **Sarvam AI Bulbul TTS + Browser Web Speech API Fallback** | Studio-quality Hindi/Gujarati when online + instant guaranteed offline audio backup. |
| **State & Privacy** | **Ephemeral Client State (No Database Needed!)** | Aligns directly with India's **DPDP Act 2023** (*"Zero Server Retention — Your Medical Records Never Touch a Database"* — huge privacy selling point!). |

> **HUGE HACKATHON SHORTCUT:** Anthropic's Claude API supports **native PDF input** (`{ type: "document", source: { type: "base64", media_type: "application/pdf", data } }`). That means uploading a 12-page Dr. Lal PathLabs / Thyrocare blood test PDF takes **10 lines of code** — no Python servers, no Poppler binaries, no ImageMagick crashes!

---

# Part 7: Clinical Safety, Legal & Regulatory Compliance (India 2026)

Healthcare judges ALWAYS test whether you thought about **clinical liability, hallucinations, and data privacy**. Having a crisp, accurate India-2026 compliance posture immediately separates an amateur student hack from an SF-caliber healthtech team.

## 7.1 CDSCO Software as a Medical Device (SaMD / MDSW) Boundary

Under India's **Medical Devices Rules, 2017 (MDR 2017)** and CDSCO's **Guidance Document on Medical Device Software (MDSW)**:
- **What triggers regulated Class C SaMD status:** Software that autonomously *diagnoses* disease, prescribes/alters therapy, or directs emergency clinical intervention without a licensed physician.
- **Where RxXray intentionally operates (Safe Non-Diagnostic Positioning):**
  - RxXray is explicitly architected as a **Patient Health Literacy, Medication Information & Cost-Transparency Companion** — NOT a diagnostic medical device.
  - **Mandatory Language Guardrails:**
    - ❌ NEVER says: *"You have diabetes / Stop taking Metformin / Switch immediately to Generic X."*
    - ✅ ALWAYS says: *"Your HbA1c (6.8%) falls above the standard reference interval (<5.7%) — discuss with your doctor"* and *"Ask your doctor whether stopping or adjusting Metformin is appropriate given your elevated Creatinine."*
  - **Road to Clinical Certification (Post-Hackathon):** If RxXray evolves into a hospital-integrated CDSS (Clinical Decision Support System), our roadmap follows CDSCO MDSW requirements: ISO 13485 QMS, Software Bill of Materials (SBOM), India-demographic clinical validation cohorts, explainability logs, and post-market drift monitoring via the SUGAM portal.

## 7.2 Digital Personal Data Protection (DPDP) Act, 2023 Compliance

Health data is high-sensitivity personal data under India's DPDP Act, 2023. RxXray is **"DPDP-First by Architecture"**:
1. **Zero-Retention Ephemeral Mode (Default):** Uploaded prescriptions and blood reports are processed **purely in volatile memory** and immediately discarded after returning the JSON analysis. Nothing is saved to any server database, and zero user health files are ever used for AI model training.
2. **Client-Side PII Masking Toggle:** Users can one-click crop/blur the patient's name, phone number, and address header on the image canvas *before* transmission.
3. **Granular Explicit Consent:** Clear upfront consent checkbox separating ephemeral analysis from optional future features (never dark-pattern bundled).
4. **Instant One-Click "Clear All Health Data" Button:** Prominent red wipe button in the header clears browser memory immediately after the session.

## 7.3 Ayushman Bharat Digital Mission (ABDM / ABHA) Interoperability Roadmap
- **Phase 2 Integration:** Export decoded prescriptions and lab panels as **ABDM-compliant HL7 FHIR R4 bundles** (`MedicationRequest` & `DiagnosticReport` JSON) so patients can voluntarily push clean, structured records into their **ABHA (Ayushman Bharat Health Account)** via an approved Consent Manager — turning messy paper clinics into ABDM-compatible digital history without forcing busy doctors to adopt heavy EMR software.

## 7.4 Five Non-Negotiable Anti-Hallucination & Clinical Safety Guardrails
1. **Confidence Lock (`< 0.65`):** Any blurry handwritten line locks automatically with a red *"Illegible — Confirm With Doctor/Pharmacist"* shield; never auto-added to the parent pill timetable.
2. **NABH LASA Tall-Man Lettering:** Automatically flags India's high-confusion look-alike/sound-alike drugs so patients check the exact printed strip at the chemist.
3. **Narrow Therapeutic Index (NTI) Switch Guard:** Explicitly warns patients *not* to swap brands for precision-dose drugs (*Levothyroxine, Warfarin, Phenytoin, Digoxin, Lithium*) without physician sign-off.
4. **Critical Lab Emergency Triage Banner:** If an uploaded blood report contains immediately dangerous values (e.g., `Platelets < 50,000/µL`, `Potassium > 5.8 mEq/L`, `Hemoglobin < 8.0 g/dL`, `Fasting Sugar < 55 or > 300 mg/dL`, `Creatinine > 2.5 mg/dL`), RxXray surfaces a prominent **Urgent Medical Attention Banner** advising immediate physician consultation (never routine wait-and-see language).
5. **Immutable Grounding Citations:** Every clinical alert displays whether it came from **Deterministic Indian Clinical Rule**, **OpenFDA Official Drug Label**, or **ICMR/NABL Reference Interval** — zero black-box mystery.

---

# Part 8: UI/UX Design System & Screen-by-Screen Wireframes

## 8.1 Visual Aesthetic Direction: "Clinical Precision Meets Family Warmth"
Most hackathon health apps look either like dark neon hacker terminals (scary for parents) or sterile gray hospital software (boring for judges). **RxXray** blends **medical-grade trust** with **instant visual clarity**:

### Color Palette & Semantic Tokens
| Token | Hex | Usage |
| :--- | :---: | :--- |
| **Canvas Background** | `#F8FAFC` (Slate 50) | Calm, crisp clinical paper feel — effortless readability on stage projectors |
| **Card Surface** | `#FFFFFF` + `1px solid #E2E8F0` | Clean elevated cards with soft shadow (`0 4px 20px rgba(15,23,42,0.05)`) |
| **Primary Clinical Teal** | `#0F766E` / `#14B8A6` | Trust, healthcare clarity, verified salt badges, primary actions |
| **Savings Emerald** | `#059669` / `#ECFDF5` | Jan Aushadhi ₹ savings counters & big money-saved hero metrics |
| **Major Alert Crimson** | `#DC2626` / `#FEF2F2` | Critical Drug-Drug, Duplicate Salt, and Drug-Lab danger alerts |
| **Caution Amber** | `#D97706` / `#FFFBEB` | Medium confidence handwriting, timing gaps (4-hr Thyroid/Calcium), borderline labs |
| **Optimal Green** | `#16A34A` / `#F0FDF4` | Biomarkers in healthy range, High-Confidence verified extractions |
| **Primary Ink** | `#0F172A` (Slate 900) | High-contrast elder-friendly legibility (WCAG AAA contrast!) |

### Typography & Elder Accessibility Rules
- **Font Pairing:** `Inter` / `Plus Jakarta Sans` for English UI + `Noto Sans Devanagari` (Hindi) + `Noto Sans Gujarati` (Gujarati) loaded via `next/font/google`.
- **Large Print Parent Toggle:** A single **"Elder Mode (Large Text)"** button bumps base font size to `18px–20px` across the Daily Pill Schedule and Voice Summary tabs.
- **No Raw Wall-of-Text:** Every single insight uses a **3-second visual hierarchy**: `[Severity Badge] → [Bold 5-Word Headline] → [1-Line Plain-English Explanation] → [Expandable Clinical Evidence / FDA Citation]`.

---

## 8.2 Screen-by-Screen Wireframes

### Screen 1 — Landing & Dual-Document Split Upload Workspace
```text
+----------------------------------------------------------------------------------+
| [RxXray Logo]  Prescription, Lab & Cost Decoder   [EN | हिन्दी | ગુજરાતી]  [Wipe] |
|                DPDP Zero-Retention Mode: Files never saved to any database        |
+----------------------------------------------------------------------------------+
|                                                                                  |
|   Decode Any Indian Prescription & Blood Report in 15 Seconds.                   |
|   Catch hidden drug clashes. Cut bills 50-90% with Jan Aushadhi. Hear it aloud.  |
|                                                                                  |
|  +------------------------------------+   +------------------------------------+ |
|  |  [Camera/Rx Icon]                  |   |  [Lab Tube/PDF Icon]               | |
|  |  1. UPLOAD PRESCRIPTION PHOTO      |   |  2. UPLOAD BLOOD REPORT PDF        | |
|  |  Handwritten pad or clinic slip    |   |  Lal PathLabs / Thyrocare / NABL   | |
|  |  [ Drop JPG/PNG or Snap Photo ]    |   |  [ Drop Multi-Page PDF / Photo ]   | |
|  |  [x] Auto-Blur Name/Phone (DPDP)   |   |  Optional — unlocks Drug<->Lab!    | |
|  +------------------------------------+   +------------------------------------+ |
|                                                                                  |
|  Quick Context: [Male v] [60+ yrs v] [Allergies: None]  [  RUN X-RAY SCAN ->  ]  |
|                                                                                  |
|  --- OR TRY AN INSTANT REAL-WORLD INDIAN CASE (1-CLICK DEMO) ---                 |
|  [ Case 1: Rameshbhai (62) - Cardiac + Diabetes + Hidden NSAID Bleed + Rs 3,180 ]|
|  [ Case 2: Aarav (31) - Corporate Full-Body Fatigue + B12/VitD + Fatty Liver   ] |
|  [ Case 3: Sunita (48) - Fever + Joint Pain + DUPLICATE PARACETAMOL OVERDOSE!  ] |
+----------------------------------------------------------------------------------+
```

### Screen 2 — Top Executive Summary Strip + 5-Tab Clinical Workspace
```text
+----------------------------------------------------------------------------------+
| [SAFETY SCORE: 42/100 - 2 MAJOR ALERTS] | [JAN AUSHADHI SAVINGS: Rs 3,180/mo]   |
| [MEDICINES DECODED: 6 (5 Verified, 1 Check)] | [ABNORMAL LABS: 4 of 14 Flagged] |
+----------------------------------------------------------------------------------+
| [1. Safety Audit (3)] [2. Rx Decoder (6)] [3. Blood X-Ray] [4. Save Rs] [5. Pill Schedule & Voice] |
+----------------------------------------------------------------------------------+
```

### Screen 3 — Tab 1: Safety & Cross-Document Conflict Dashboard
```text
+----------------------------------------------------------------------------------+
| (!) MAJOR DRUG-DRUG INTERACTION                      [Verified: OpenFDA + DDInter]|
| High Risk of Stomach & Internal Bleeding                                         |
| Drugs: Clopilet 75 (Clopidogrel)  <--->  Zerodol-P (Aceclofenac + Paracetamol)   |
| Plain English: Taking NSAID painkillers while on Clopidogrel sharply raises risk |
| of stomach ulcers and bleeding.                                                  |
| Ask Your Doctor: "What safer pain option can I use alongside Clopidogrel?"       |
| [v Show Verbatim Official FDA Label Excerpt]                                     |
+----------------------------------------------------------------------------------+
| (!) MAJOR CROSS-DOCUMENT DRUG <-> LAB CONFLICT             [Rx + Blood Fusion!]  |
| Metformin + Elevated Kidney Creatinine (1.7 mg/dL) & Low Vitamin B12 (148 pg/mL) |
| Plain English: Your blood report shows slightly slowed kidney filtration and     |
| low B12 (commonly linked to long-term Metformin). Share this with your doctor.   |
+----------------------------------------------------------------------------------+
| (!) TIMING CLASH (4-HOUR SEPARATION NEEDED)                                      |
| Thyronorm 50mcg (Levothyroxine)  <--->  Shelcal 500 (Calcium + Vit D3)           |
| Plain English: Calcium blocks thyroid pill absorption by ~50%. We automatically  |
| moved Shelcal to AFTER LUNCH in your Daily Pill Schedule!                        |
+----------------------------------------------------------------------------------+
```

### Screen 4 — Tab 3: Blood Report Visual Biomarker X-Ray
```text
+----------------------------------------------------------------------------------+
| CROSS-MARKER PATTERN DETECTED:                                                   |
| [Metabolic + B12 Deficiency Pattern] High HbA1c (7.4%) + High Triglycerides      |
| (214 mg/dL) + Low Vitamin B12 (148 pg/mL) while on long-term Metformin.          |
+----------------------------------------------------------------------------------+
| DIABETES & SUGAR                                                                 |
| HbA1c: 7.4 %  [HIGH]     Ref: < 5.7%                                             |
| |------- OPTIMAL -------|== PRE ==|====== DIABETES ====== (● 7.4%) ====|         |
| "Your 3-month average blood sugar is above target; discuss dose/diet with doctor"|
+----------------------------------------------------------------------------------+
| VITAMINS & NERVES                                                                |
| Vitamin B12: 148 pg/mL [DEFICIENT]   Ref: 200 - 900 pg/mL                        |
| |=== (● 148) DEFICIENT ===|--------------- OPTIMAL GREEN ZONE ---------|         |
| "Very common in Indian vegetarians & Metformin users; causes fatigue/tingling."  |
+----------------------------------------------------------------------------------+
```

### Screen 5 — Tab 4: Jan Aushadhi Savings & "Ask Your Pharmacist" Card
```text
+----------------------------------------------------------------------------------+
|  ESTIMATED MONTHLY BILL:  Branded: Rs 3,610  -->  Jan Aushadhi: Rs 430           |
|  YOU SAVE: Rs 3,180 / MONTH   |   Rs 38,160 / YEAR  (88% CHEAPER - SAME SALT!)  |
+----------------------------------------------------------------------------------+
| Brand Written    | Exact Active Salt         | Brand MRP | Jan Aushadhi | Save   |
|------------------|---------------------------|-----------|--------------|--------|
| Telma 40         | Telmisartan IP 40mg       | Rs 78     | Rs 5.50      | 93%    |
| Atorva 10        | Atorvastatin IP 10mg      | Rs 64     | Rs 4.50      | 93%    |
| Glycomet 500     | Metformin HCl IP 500mg    | Rs 35     | Rs 3.00      | 91%    |
| Pan 40           | Pantoprazole IP 40mg      | Rs 55     | Rs 3.80      | 93%    |
| Thyronorm 50 (*) | Levothyroxine 50mcg [NTI] | Rs 155    | Consult MD*  | NTI!*  |
+----------------------------------------------------------------------------------+
| [ Print / Download Bilingual "Ask Your Pharmacist" Card ]  [ Find Nearest Kendra]|
+----------------------------------------------------------------------------------+
```

### Screen 6 — Tab 5: Parent Daily Pill Timetable & Multilingual Voice Companion
```text
+----------------------------------------------------------------------------------+
|  LISTEN TO YOUR CARE SUMMARY      (•) English   ( ) हिन्दी   ( ) ગુજરાતી          |
|  [  |> PLAY 60-SECOND VOICE SUMMARY  ]   ============o-------------  0:24 / 0:58 |
|  "Namaste Rameshbhai! Tamari prescription ane blood report check thai gaya che..."|
+----------------------------------------------------------------------------------+
|  YOUR VISUAL DAILY PILL SCHEDULE                 [Elder Large Text] [WhatsApp]   |
|  +------------------+ +------------------+ +------------------+ +--------------+ |
|  | 🌅 6:30 AM       | | ☀️ 9:00 AM       | | 🌤️ 2:00 PM       | | 🌙 9:30 PM   | |
|  | EMPTY STOMACH    | | AFTER BREAKFAST  | | AFTER LUNCH      | | AFTER DINNER | |
|  |                  | |                  | |                  | |              | |
|  | • Thyronorm 50   | | • Telma 40 (1)   | | • Shelcal 500 (1)| | • Atorva 10  | |
|  |   (30m bef chai) | | • Glycomet 500   | |   (4hr gap kept!)| | • Glycomet   | |
|  | • Pan 40 (1)     | | • Clopilet 75    | |                  | |              | |
|  +------------------+ +------------------+ +------------------+ +--------------+ |
|  5 SMART QUESTIONS TO ASK YOUR DOCTOR NEXT VISIT:                                |
|  1. Since I take Clopilet 75, what painkiller is safer than Zerodol-P?           |
|  2. My Creatinine is 1.7 and B12 is 148 while on Metformin — should we adjust?   |
|  3. Can I safely switch Telma, Atorva, Glycomet & Pan to Jan Aushadhi generics?  |
+----------------------------------------------------------------------------------+
```

---

# Part 9: 2-Person Hackathon Execution Plan & Copy-Paste Claude Code Prompts

## 9.1 Mandatory Event Setup Checklist (From Official Build Day Repo)
Before writing a single line of code, BOTH teammates execute this exact setup:
1. **Same Team Folder Name on BOTH Laptops** (critical for `secondSense` team attribution):
   ```bash
   mkdir buildday-yourteam
   cd buildday-yourteam
   git init
   claude
   ```
2. **Keep Secrets Out of Claude Code Prompts:** Create `.env.local` manually in your editor — NEVER paste `ANTHROPIC_API_KEY` or `SARVAM_API_KEY` into the Claude Code chat window!
   ```env
   ANTHROPIC_API_KEY=sk-ant-...
   CLAUDE_MODEL=claude-sonnet-4-5-20250929
   SARVAM_API_KEY=your_optional_free_credit_key
   ```
3. **Commit Early & Push to Public GitHub Repo** so your live URL + repo link are ready 15 minutes before code freeze!

---

## 9.2 Strict File Ownership Map (Zero Merge Conflicts Between Laptop A & Laptop B)

| Owner | Laptop Responsibility | Owned Directories / Files |
| :--- | :--- | :--- |
| **Shared Lock (First 10 min)** | Both agree on canonical types & demo mock contract | `src/types/rxxray.ts`, `src/data/demoCases.ts` |
| **Person A (Engine & Clinical APIs)** | Vision extraction, PDF parsing, Fuzzy Indian brand-to-salt linker, Deterministic DDI + Duplicate-Salt + Drug-Lab engines, RxNorm + OpenFDA + Jan Aushadhi + TTS routes | `src/data/indianDrugs.json`, `src/data/interactions.json`, `src/data/biomarkers.json`, `src/lib/apis/*`, `src/lib/clinical/*`, `src/app/api/*` |
| **Person B (Frontend, Gauges, Voice & Demo Polish)** | Landing & Split Dropzone, Canvas PII Blur, Safety Alert Cards, Biomarker Visual Spectrum Bars, Jan Aushadhi Savings Table & Pharmacist Card, 4-Slot Pill Schedule, Multilingual Voice Player, WhatsApp Export & Print View | `src/app/page.tsx`, `src/app/layout.tsx`, `src/components/*` |

---

## 9.3 3-Hour Hackathon Sprint Timeline

| Time Window | Person A (Backend & Clinical AI) | Person B (Frontend & UX Polish) | Sync Milestone |
| :--- | :--- | :--- | :--- |
| **0:00 – 0:20** | Initialize Next.js 15 + Tailwind + Lucide + `@anthropic-ai/sdk` + `fuse.js`. Drop `src/types/rxxray.ts` & seed JSON files from Part 5. | Pull repo, verify `npm run dev`, build App Shell + Header + DPDP Zero-Retention Badge + Split Dual Upload Dropzone. | Both running locally on identical types |
| **0:20 – 1:05** | Build `src/lib/clinical/` deterministic engines: Fuzzy Brand-to-Salt Linker, LASA/Confidence Lock, Duplicate-Salt Daily Sum, DDI Matrix, Drug-Lab Cross-Checker, Biomarker Pattern Synthesizer, Jan Aushadhi Cost Calculator. | Build Tabs 1–3 UI using `demoCases.ts`: Executive Summary Strip, Safety Audit Cards (with expandable FDA citation accordion), Rx Decoder Cards (with Confidence & Tall-Man LASA tags), and Organ-System Biomarker Spectrum Bars. | Deterministic engine passes all 3 test cases; Tabs 1–3 look crisp |
| **1:05 – 1:50** | Wire `POST /api/analyze` (Claude Vision for Rx image + native PDF support for Lab PDF + RxNorm + OpenFDA live calls + EN/HI/GU summary generation) and `POST /api/tts` (Sarvam + Browser Speech fallback). | Build Tabs 4–5 UI: Jan Aushadhi Savings Calculator + Printable Bilingual Pharmacist Card + 4-Slot Visual Daily Pill Timetable + Multilingual Audio Player (`EN / हिन्दी / ગુજરાતી`) + WhatsApp Copy Button + Elder Large-Text Toggle. | End-to-end live scan working on real image + PDF! |
| **1:50 – 2:30** | Stress-test on **2 real handwritten prescriptions** (write one on paper right now with messy doctor scrawl and photograph it!) + **1 real Indian blood report PDF**. Tune prompts, timeouts, and graceful offline fallbacks. | Polish animations, loading skeleton ("Scanning handwriting → Checking 20,500 Jan Aushadhi salts → Verifying OpenFDA labels..."), mobile responsiveness, and Print stylesheet. | Real handwritten photo + PDF live demo verified! |
| **2:30 – 2:50** | Deploy to Vercel (`vercel --prod`) OR verify rock-solid localhost + record 45-second backup screen video + capture 4 killer screenshots. | Rehearse the exact 120-second stage demo script twice with timer. | Ready before code freeze! |
| **2:50 – 3:00** | Submit GitHub Issue via `build-submission.yml` (include both teammates' names, live URL, screenshots, and clear *"How Claude contributed"* breakdown). | Double-check stage laptop audio volume & Gujarati/Hindi voice clarity! | **SHIPPED.** |

---

## 9.4 Three Built-In Realistic Indian Demo Cases (Drop Into `src/data/demoCases.ts`)

Having these 3 deeply realistic Indian patient cases pre-wired as **1-click instant demo presets** guarantees: (1) instant exploration for judges trying your live URL, and (2) an indestructible fail-safe on stage.

### Demo Case 1 — Rameshbhai Patel (62M, Gandhinagar) — *"The Full Cross-Document Showstopper"*
- **Scenario:** Cardiac + Diabetic senior visits two clinics; carries handwritten prescription (`Glycomet 500 1-0-1 PC`, `Telma 40 1-0-0`, `Atorva 10 0-0-1 HS`, `Clopilet 75 1-0-0`, `Thyronorm 50 1-0-0 AC`, `Shelcal 500 1-0-0`, `Zerodol-P 1-0-1 PC for knee pain`) + recent blood report (`HbA1c 7.4%`, `Serum Creatinine 1.7 mg/dL`, `Vitamin B12 148 pg/mL`, `Vitamin D 14 ng/mL`, `LDL 138 mg/dL`, `Triglycerides 214 mg/dL`).
- **What RxXray Catches Instantly:**
  1. 🔴 **MAJOR Drug-Drug Clash:** `Clopilet 75` (Clopidogrel) + `Zerodol-P` (Aceclofenac NSAID) → Severe GI Bleeding Risk (OpenFDA Verified!).
  2. 🔴 **MAJOR Drug-Lab Conflict:** `Glycomet 500` (Metformin) + `Serum Creatinine 1.7 mg/dL` → Kidney clearance caution!
  3. 🟠 **Drug-Lab Connection:** Long-term `Metformin` + `Vitamin B12 148 pg/mL` → Metformin-linked B12 deficiency!
  4. 🟠 **Timing Clash Auto-Fixed:** `Thyronorm 50` + `Shelcal 500` both written for morning → RxXray automatically spaces `Shelcal 500` to **After Lunch (2:00 PM)** to preserve 4-hour thyroid absorption window!
  5. 💰 **Jan Aushadhi Savings:** Branded ~₹3,420/month → Jan Aushadhi ~₹410/month (**Saves ₹3,010/month = ₹36,120/year** — with explicit **NTI Precision-Dose Guard** on `Thyronorm 50`!).
  6. 🔊 **Native Gujarati Spoken Summary:**
     > *"નમસ્તે રમેશભાઈ! તમારી પ્રિસ્ક્રિપ્શન અને બ્લડ રિપોર્ટની તપાસ થઈ ગઈ છે. ત્રણ મહત્વની વાતો ધ્યાનમાં રાખો: પહેલું, તમે લોહી પાતળું કરવાની Clopilet ગોળી લો છો, તેની સાથે ઘૂંટણના દુખાવાની Zerodol-P ગોળી લેવાથી પેટમાં નુકસાન થઈ શકે છે — ડોક્ટરને સુરક્ષિત વિકલ્પ પૂછો. બીજું, તમારી Thyronorm ગોળી સવારે ખાલી પેટે ચા-નાસ્તાના ૪૫ મિનિટ પહેલાં લો, અને Shelcal કેલ્શિયમની ગોળી બપોરે જમ્યા પછી લો — બંને સાથે ના લેવી. ત્રીજું, તમારા રિપોર્ટમાં Vitamin B12 અને Vitamin D ઓછા છે અને Creatinine થોડું વધારે છે, જે ડોક્ટરને બતાવવું જરૂરી છે. સારી વાત એ છે કે Jan Aushadhi જેનેરિક દવાઓથી તમે દર મહિને અંદાજે ત્રણ હજાર રૂપિયા બચાવી શકો છો!"*

### Demo Case 2 — Sunita Devi (48F, Ahmedabad) — *"The Hidden Duplicate Paracetamol Overdose"*
- **Scenario:** Viral fever + body ache + cold; prescribed `Dolo 650 (1-1-1)`, `Combiflam (1-0-1)`, `Sinarest New (1-0-1)`, `Azithral 500 (1-0-0 x 3d)`, `Pan-D (1-0-0 AC)`.
- **What RxXray Catches Instantly:**
  1. 🔴 **CRITICAL DUPLICATE SALT OVERDOSE:** Paracetamol appears silently in **THREE** medicines (`650×3 = 1,950mg` + `325×2 = 650mg` + `500×2 = 1,000mg` = **3,600 mg/day**, dangerously close to the **4,000 mg/day liver injury ceiling** — and crossing it if one extra fever pill is taken!).
  2. 🟠 **Heart Rhythm Caution:** `Pan-D` (Domperidone) + `Azithral 500` (Azithromycin) additive QT caution.
  3. 🟡 **Blurry Handwriting Lock Demo:** One line intentionally simulated at `0.58` confidence (*"Azee 500 vs Aciloc"*) showing the Red Safety Lock refusing to guess!
  4. 🔊 **Native Hindi Spoken Summary:**
     > *"नमस्ते सुनीता जी! आपकी पर्ची की जांच में एक बहुत ज़रूरी बात सामने आई है। आपकी तीन अलग-अलग गोलियों — Dolo 650, Combiflam और Sinarest — तीनों में Paracetamol मिला हुआ है। इन्हें एक साथ लेने से रोज़ की सुरक्षित सीमा पार हो सकती है, जो लिवर के लिए नुकसानदायक है। कृपया अपने डॉक्टर या फार्मासिस्ट से पूछें कि इनमें से कौन सी एक दवाई लेनी है। Pan-D कैप्सूल सुबह नाश्ते से 30 मिनट पहले खाली पेट लें, और Azithral 500 का पूरा 3 दिन का कोर्स समय पर पूरा करें।"*

### Demo Case 3 — Aarav Mehta (31M, GIFT City) — *"Corporate Checkup Fatigue Decoder"*
- **Scenario:** Full-body pathology PDF only (`HbA1c 6.1%`, `FBS 112 mg/dL`, `Triglycerides 228 mg/dL`, `HDL 36 mg/dL`, `SGPT/ALT 68 U/L`, `Vitamin D 11.2 ng/mL`, `Vitamin B12 136 pg/mL`, `TSH 5.4 µIU/mL`, `Hemoglobin 14.6 g/dL`).
- **What RxXray Catches Instantly:**
  1. Connects 4 separate red flags into **Early Metabolic / Fatty Liver Pattern** (`Prediabetes + High Triglycerides + Low HDL + Raised SGPT`) without causing panic.
  2. Flags **Severe Double Nutritional Fatigue** (`Vitamin D 11.2` + `B12 136`) + **Borderline Subclinical Thyroid (TSH 5.4)**.
  3. Outputs 5 laser-sharp questions for his physician + clear lifestyle & follow-up timeline.

---

## 9.5 Four Copy-Paste Master Prompts for Claude Code

### Master Prompt 1 — Project Scaffold & Shared Contracts (Run First on Laptop A, Push to Git)
```text
Create a Next.js 15 (App Router) + TypeScript + Tailwind CSS project for "RxXray" — an Indian Prescription, Blood Report & Medicine Cost Decoder.
Install dependencies: @anthropic-ai/sdk, lucide-react, fuse.js.
Read docs/RXXRAY_MASTER_RESEARCH_AND_BLUEPRINT.md carefully!
1. Create src/types/rxxray.ts with the exact TypeScript interfaces from Section 6.4.
2. Create src/data/indianDrugs.json using the complete 25-drug Indian Branded vs Jan Aushadhi seed dataset from Section 5.2.
3. Create src/data/interactions.json using all 20 critical Drug-Drug, Duplicate-Salt, and Drug-Lab rules from Section 5.3.
4. Create src/data/biomarkers.json using the complete 40+ ICMR/NABL biomarker reference table from Section 5.5, plus NABH LASA Tall-Man Lettering pairs from Section 5.4.
5. Create src/data/demoCases.ts containing all 3 complete pre-computed realistic Indian patient scenarios from Section 9.4 (Rameshbhai Patel with Gujarati script, Sunita Devi with Hindi script, Aarav Mehta with English script) so the frontend can immediately render rich interactive data.
Ensure strict TypeScript compilation passes with `npm run build`.
```

### Master Prompt 2 — Deterministic Clinical Engines & Live APIs (Laptop A)
```text
Read docs/RXXRAY_MASTER_RESEARCH_AND_BLUEPRINT.md Sections 4, 5, and 6.
Build the complete backend clinical grounding and AI pipeline:
1. src/lib/apis/rxnorm.ts: Free NIH RxNorm API normalization (exact + approximateTerm, 4s timeout, graceful offline fallback).
2. src/lib/apis/openfda.ts: Free OpenFDA Drug Label API fetcher with the Indian-to-USAN name mapper (paracetamol->acetaminophen, glibenclamide->glyburide, salbutamol->albuterol, frusemide->furosemide) extracting boxedWarning, drugInteractionsExcerpt, warningsExcerpt, and DailyMed citation link.
3. src/lib/clinical/engine.ts: Deterministic pure TypeScript clinical processor that takes extracted medications + biomarkers + PatientContext and executes:
   - Fuse.js fuzzy linking against src/data/indianDrugs.json (mapping Indian brands to exact active salts, Jan Aushadhi MRP, timing rules, NTI guard, and LASA Tall-Man alerts)
   - Hard Confidence Lock (<0.65 -> needsPharmacistVerification=true)
   - Duplicate active-salt daily mg aggregator (explicitly flagging total Paracetamol >= 3000mg caution / >= 4000mg MAJOR!)
   - Pairwise Drug-Drug interaction screening against src/data/interactions.json
   - Cross-Document Drug <-> Lab conflict screening (Metformin+Creatinine, Metformin+B12, Statin+SGPT, NSAID+Creatinine, ARB+Potassium, Antiplatelet+Platelets)
   - Timing clash auto-resolver (e.g., if Levothyroxine & Calcium/Iron are both morning, auto-shift Calcium to Afternoon with an explanation alert!)
   - ICMR/NABL biomarker scorer + Cross-Marker Pattern Synthesizer (Metabolic Syndrome, Microcytic/Macrocytic Anemia, Double Vitamin Fatigue, Hypothyroidism)
   - Jan Aushadhi monthly & projected annual INR savings calculator
4. src/app/api/analyze/route.ts: Accepts multipart/JSON with optional base64 prescription image, optional base64 PDF or image lab report, and PatientContext. Uses Claude Vision + native Claude PDF document blocks to extract structured JSON, runs the deterministic engine + parallel RxNorm & OpenFDA enrichment, and asks Claude to generate warm, non-diagnostic 60-second spoken scripts in English, Hindi, and Gujarati plus 5 Doctor Questions and WhatsApp summary text.
5. src/app/api/tts/route.ts: 3-tier audio endpoint (Sarvam AI Bulbul if SARVAM_API_KEY present -> graceful browser Web Speech API fallback).
Test all endpoints cleanly and verify zero TypeScript errors.
```

### Master Prompt 3 — Premium Clinical Frontend & Interactive Visuals (Laptop B)
```text
Read docs/RXXRAY_MASTER_RESEARCH_AND_BLUEPRINT.md Sections 4 and 8.
Design and build a stunning, clean, high-trust clinical web UI for RxXray (Clinical Teal #0F766E, Emerald Savings #059669, Crimson Major Alerts #DC2626, Slate 50 #F8FAFC canvas, crisp white cards, Google Fonts Inter + Noto Sans Devanagari + Noto Sans Gujarati):
1. Header with RxXray brand logo, live "DPDP Zero-Retention Privacy" badge, Language Switcher (English | हिन्दी | ગુજરાતી), Elder Large-Text Toggle, and one-click "Wipe Session" button.
2. Split Dual-Document Upload Landing View:
   - Left Dropzone: Handwritten Prescription Photo (JPG/PNG/Camera) with an interactive client-side "Auto-Blur Top Name/Phone (DPDP Shield)" toggle using HTML5 Canvas!
   - Right Dropzone: Pathology Blood Report PDF / Image.
   - Quick Patient Context chips (Male/Female, Age Bracket, Allergies) + prominent "Run X-Ray Scan" button with multi-step live progress indicator ("Decoding handwriting... -> Checking 2,110 Jan Aushadhi salts... -> Verifying OpenFDA drug labels... -> Cross-checking labs...").
   - 3 One-Click Demo Case buttons wired directly to src/data/demoCases.ts.
3. Results Workspace with Top 4-KPI Executive Strip (Safety Score, Monthly/Annual Jan Aushadhi Savings in ₹, Medicines Decoded, Abnormal Biomarkers) and 5 interactive tabs:
   - Tab 1 (Safety & Cross-Check Audit): Color-coded MAJOR/MODERATE cards for Drug-Drug, Duplicate Salt, Drug<->Lab Conflicts, and Timing Clashes, each with an expandable "Verified via Official FDA Label" citation accordion and "Ask Your Doctor" prompt.
   - Tab 2 (Prescription X-Ray): Decoded medication cards showing Raw Written Text -> Brand -> Exact Active Salt + RxCUI badge, Confidence meter, Red Safety Lock on low-confidence items, and NABH Tall-Man Lettering LASA warnings.
   - Tab 3 (Blood Report X-Ray): Cross-Marker Pattern Banner + Organ-System grouped Biomarker cards with custom horizontal color-spectrum range bars showing exact patient marker pin relative to Optimal Green Zone.
   - Tab 4 (Jan Aushadhi Cost Buster): Big animated Monthly & Annual ₹ Savings hero card, side-by-side comparison table (Brand MRP vs Jan Aushadhi MRP vs % Saved), NTI Precision-Dose Guard tooltip, "Find Nearest Jan Aushadhi Kendra" Google Maps link, and a Printable Bilingual "Ask Your Pharmacist" Card modal!
   - Tab 5 (Parent Schedule & Voice): Interactive 60-Second Multilingual Voice Player (EN/HI/GU) with live animated waveform + play/pause + transcript + automatic Web Speech API fallback, 4-Slot Visual Daily Pill Timetable (Early Morning Empty Stomach / Morning / Afternoon / Night + SOS), 5 Smart Doctor Questions card, and one-click "Copy for WhatsApp" + "Print Fridge Chart" buttons.
4. Persistent subtle medical disclaimer footer (non-diagnostic patient education tool; never stop/alter medications without physician advice).
```

### Master Prompt 4 — Final Stage Polish & Edge-Case Hardening (Both Laptops, Hour 2.5)
```text
Audit the full RxXray app end-to-end:
1. Ensure uploading a real phone photo of a handwritten prescription AND/OR a multi-page blood test PDF works smoothly with clear error messages if an API key is missing or slow.
2. Verify that switching between English, Hindi, and Gujarati updates the Voice Player script, speech synthesis voice (gu-IN / hi-IN / en-IN), Doctor Questions, and WhatsApp share text instantaneously.
3. Add a clean `@media print` CSS rule so clicking "Print Pill Schedule" or "Print Pharmacist Card" outputs an ultra-clean 1-page refrigerator chart for parents.
4. Run `npm run build` and confirm zero warnings/errors.
```

---

# Part 10: 2-Minute Stage Demo Script, Judge Q&A & GitHub Submission Kit

## 10.1 Second-by-Second 120-Second Stage Demo Choreography

> **Golden Rule:** Never start by explaining your tech stack. Start with a **visceral human moment** every person in GIFT City has lived through, then hit the live app within **15 seconds**.

- **0:00 – 0:15 | The Hook (Person A):**
  > *"Raise your hand if your mom or dad has ever forwarded you a blurry clinic prescription or a 14-page blood test PDF on WhatsApp asking — 'Beta, dekh ke bata sab theek hai kya?' In India, prescription errors cause up to 70% of medication mistakes, 42.7% of healthcare is still paid out-of-pocket, and families pay up to 90% extra for branded drugs when identical WHO-GMP Jan Aushadhi salts sit down the road."*
- **0:15 – 0:30 | Live Scan Reveal (Person B drives screen):**
  > *"Meet **RxXray**. You drop in a handwritten Indian prescription AND a blood test PDF together — with our zero-retention DPDP privacy shield blurring personal info right in the browser."* (Upload live photo OR click Rameshbhai's dual case — results snap into view.)
- **0:30 – 0:55 | Breakthrough Moment #1 — Cross-Document Safety + Live OpenFDA (Person A):**
  > *"Notice this isn't a chatbot guessing. Our hybrid engine decodes Indian `1-0-1` shorthand, maps brands to active salts via NIH RxNorm, and cross-checks drugs against EACH OTHER and against the BLOOD REPORT. Look — it just caught THREE real dangers: (1) his knee painkiller Zerodol-P clashes with his cardiac Clopilet — major GI bleeding risk, **verified right here with a live verbatim OpenFDA drug label citation**; (2) his blood report shows elevated Creatinine `1.7` and low Vitamin B12 `148` while he's on Metformin; and (3) it caught that Calcium blocks his Thyroid pill, so it automatically shifted Calcium to Afternoon!"*
- **0:55 – 1:15 | Everyday Moment #2 — Jan Aushadhi Cost Buster (Person B):**
  > *"Now click **Cost Buster**. His branded prescription costs **₹3,420/month**. RxXray exposes every exact chemical salt and official PMBJP Jan Aushadhi MRP — **₹410/month**. That saves his family **₹36,000+ every year** — while responsibly putting a Precision-Dose NTI Guard on his Thyroid pill so he never swaps brands without his doctor! And one click gives him a bilingual **Ask Your Pharmacist** card."*
- **1:15 – 1:45 | The Mic-Drop Moment — Gujarati Voice & Parent Schedule (Person B clicks PLAY in ગુજરાતી!):**
  > *"And because we're right here in Gandhinagar — parents don't read 14-page English PDFs. Watch this:"*  
  *(Click **ગુજરાતી** → Hit **PLAY** → Room hears 12 seconds of calm, crystal-clear Gujarati explaining the pill timetable and warnings aloud, while the 4-slot Morning/Afternoon/Night refrigerator pill chart & WhatsApp button shine on screen!)*
- **1:45 – 2:00 | Close Strong (Person A):**
  > *"Built today with Claude Code: Vision decoding, deterministic Indian clinical safety, live RxNorm + OpenFDA grounding, Jan Aushadhi arbitrage, and native Hindi/Gujarati voice — zero database retention, ready to help every Indian family tonight. Thank you!"*

---

## 10.2 Top 8 Tough Judge Questions & Knockout Answers

| Judge Question | Your Knockout Answer |
| :--- | :--- |
| **"What if the AI hallucinates a wrong drug from messy handwriting and hurts someone?"** | *"That's why we never trust raw LLM output. Every decoded drug carries an explicit vision confidence score and fuzzy-matches against our Indian Pharmacopoeia/PMBJP salt dictionary. Anything below 0.65 hits a **Hard Red Safety Lock** refusing to enter the pill schedule, NABH Look-Alike Sound-Alike drugs trigger **Tall-Man Lettering alerts**, and every interaction is grounded in deterministic clinical rules + verbatim OpenFDA labels."* |
| **"Doesn't this fall under CDSCO Software as a Medical Device (SaMD) regulation?"** | *"We architected RxXray strictly within the **Non-Diagnostic Patient Education & Medication Literacy** boundary under CDSCO MDSW guidance. It never diagnoses diseases or tells a patient to stop/change a pill — it decodes, surfaces official label warnings, and generates respectful questions for their doctor."* |
| **"What about sensitive patient health data under India's DPDP Act 2023?"** | *"RxXray is **DPDP-First Zero-Retention**: we have client-side Canvas PII blurring before upload, zero server database persistence, explicit consent separation, and a 1-click Wipe Session button. Long-term, we export ABDM/ABHA FHIR R4 bundles controlled strictly by the patient."* |
| **"Why not just use Tata 1mg or PharmEasy?"** | *"E-pharmacies have a built-in commercial conflict of interest — they earn retail margins selling branded drugs, so they won't direct you to a ₹3.00 government Jan Aushadhi Kendra. Plus, none of them fuse handwritten Rx + third-party lab PDFs to catch Drug-vs-Lab conflicts or speak calm Gujarati/Hindi to parents."* |
| **"Are Jan Aushadhi generics actually safe and equivalent?"** | *"Yes — PMBJP sources exclusively from WHO-GMP certified manufacturers with mandatory NABL lab batch testing, and citizens already saved ₹9,000 crore in FY 2025–26 alone. Even better, we built an explicit **Narrow Therapeutic Index (NTI) Guard** on precision drugs like Levothyroxine and Warfarin advising doctor sign-off before brand changes."* |
| **"How did Claude / Fable 5.2 specifically push what wasn't possible before?"** | *"Three things older models struggled with: (1) high-precision vision decoding of real messy Indian cursive shorthand (`1-0-1`, `BD`, `x 1/52`) directly into strict nested JSON, (2) cross-document reasoning fusing multi-page pathology PDFs against pharmacology rules simultaneously, and (3) rapid full-stack architecture via Claude Code where two of us built a hybrid clinical engine + live API integrations + multilingual UI in one afternoon."* |
| **"What happens if a prescription has a rare brand not in your 25-drug seed JSON?"** | *"Graceful fallback: Claude Vision extracts the suspected salt, our backend queries the live **NIH RxNorm `approximateTerm` API** and **OpenFDA Label API** dynamically, and links directly to the official PMBI Jan Aushadhi catalog lookup — and post-hackathon we swap our 25-drug seed for the full 250,000-row open Indian Medicine Dataset + full 2,110-item PMBJP SQLite index in 10 minutes."* |
| **"How would you actually make money without breaking trust?"** | *"Never take pharma commissions. Three clean unconflicted models: (1) B2B2C white-label for NABL diagnostic chains & corporate wellness (like NirogGyan, but 10x deeper with Rx+Lab fusion), (2) Family Caregiver Subscription (₹99/month for tracking aging parents' longitudinal lab trends + WhatsApp pill reminders), and (3) Clinic Discharge Copilot for Tier-2/3 doctors to auto-send Gujarati/Hindi care briefs."* |

---

## 10.3 Ready-to-Fill GitHub Submission Form (`build-submission.yml`) Template

> Copy and fill this straight into the [Build Submission Issue Form](https://github.com/nomadicmehul/2026-gift-city-gandhinagar-claude-code-build-day-gift-city/issues/new?template=build-submission.yml) before code freeze! Remember: the repo is **public** — never include secrets.

- **Project name:** `RxXray — Indian Prescription, Blood Report & Medicine Cost Decoder`
- **Track:** `🛠️ Everyday: solves a real problem in your life` *(or `🚀 Breakthrough` if you want to compete on technical depth!)*
- **What is your project?:**
  > RxXray solves India's post-clinic healthcare gap. Millions of Indian families walk out of clinics with unreadable handwritten prescriptions and 12-page English blood test PDFs — facing hidden drug interactions, silent duplicate active salts (like hidden Paracetamol across multiple tablets), unreadable lab biomarkers, and 50%–90% overpayments on branded drugs when identical WHO-GMP Jan Aushadhi generics exist.
  >
  > Users upload a handwritten prescription photo and/or a pathology blood report PDF (with client-side DPDP PII blurring and zero server storage). RxXray runs a hybrid multimodal + deterministic clinical pipeline that: (1) decodes Indian dosing shorthand (`1-0-1`, `BD/TDS`, `AC/PC`) with per-drug confidence locks and NABH LASA Tall-Man Lettering safety warnings; (2) catches Drug-Drug interactions, duplicate active salts, timing clashes, and Cross-Document Drug-vs-Lab conflicts (e.g., Metformin + high Creatinine / low B12) grounded live in NIH RxNorm & OpenFDA official drug labels; (3) computes exact monthly & annual ₹ savings via PMBJP Jan Aushadhi generic salts with a printable "Ask Your Pharmacist" card; and (4) generates a visual 4-slot daily pill schedule + warm 60-second spoken voice explanation in English, Hindi, and Gujarati + 5 smart questions for the next doctor visit.
- **How did Claude contribute?:**
  > We used Claude Code across parallel team sessions inside our shared team folder to architect and ship the entire full-stack application in one sprint: designing the canonical clinical TypeScript contracts, building the deterministic Indian pharmacology & ICMR/NABL biomarker engines, integrating live NIH RxNorm + OpenFDA + Sarvam/Web Speech APIs, crafting the vision + native PDF extraction prompts with strict JSON confidence guardrails, and building the responsive elder-friendly clinical UI with Gujarati/Hindi/English audio synthesis.
- **Anything else you want to tell us about your project?:**
  > Built by `<Your Name>` and `<Your Friend's Name>` at GIFT City Gandhinagar Claude Code Build Day (6 Dec 2026). Inspired by the everyday reality of helping our own parents decode WhatsApp prescriptions and pathology reports safely in Gujarati and Hindi.

---

## 10.4 Post-Hackathon Startup & Scale Roadmap (If You Want to Ship This for Real!)

1. **Week 1 — Full National Catalog Ingestion:** Load the complete ~250,000-row `Indian-Medicine-Dataset` + full official 2,110-medicine PMBJP Jan Aushadhi CSV + full DDInter 2.0 (300,000+ DDI pairs) into a local SQLite/Postgres index with sub-10ms search.
2. **Week 2 — Zero-Install WhatsApp Bot (India's True Super-App):** Let parents forward any prescription photo or pathology PDF directly to a WhatsApp number and receive back a **Gujarati/Hindi voice note + visual pill timetable image + Jan Aushadhi savings card** in 15 seconds — zero app download required!
3. **Month 1 — Longitudinal Family Health Memory:** Track HbA1c, Creatinine, Lipid, Vitamin B12/D, and TSH drift across 3–5 years of PDFs so families see trend arrows before silent chronic conditions escalate.
4. **Month 2 — ABDM / ABHA FHIR R4 Export & Geolocation Stock Checker:** One-tap export of clean digitized prescriptions into the patient's ABHA ID + real-time nearest Jan Aushadhi Kendra stock guidance.

---

*Research compiled & verified December 2026 against official National Health Accounts (NHA 2023–24), PIB/PMBJP FY 2025–26 data, ICMR-INDIAB & ICMR-NIN SAMPADA (2023–25) epidemiological surveys, NMC & Punjab-Haryana High Court Article 21 directives, NABH LASA standards, CDSCO MDSW & DPDP Act 2023 frameworks, NIH RxNorm & OpenFDA API documentation, and 2026 global Anthropic/YC hackathon benchmarks.*
