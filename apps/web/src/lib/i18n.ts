import type { BiomarkerPanel, BiomarkerStatus, LanguageCode, SeverityLevel } from "@tabby/shared";
import type { WorkspaceTab } from "./sections";

export const TAB_LABELS: Record<LanguageCode, Record<WorkspaceTab, string>> = {
  en: {
    safety: "Issues",
    rx: "Medicines",
    lab: "Blood report",
    savings: "Save money",
    schedule: "Daily schedule",
  },
  hi: {
    safety: "चेतावनियाँ",
    rx: "दवाइयाँ",
    lab: "ब्लड रिपोर्ट",
    savings: "पैसे बचाएं",
    schedule: "दैनिक समय",
  },
  gu: {
    safety: "ચેતવણીઓ",
    rx: "દવાઓ",
    lab: "બ્લડ રિપોર્ટ",
    savings: "પૈસા બચાવો",
    schedule: "દૈનિક સમય",
  },
};

export const PANEL_LABELS: Record<LanguageCode, Record<BiomarkerPanel, string>> = {
  en: {
    Diabetes: "Sugar",
    Kidney: "Kidneys",
    Liver: "Liver",
    Lipid: "Cholesterol",
    Thyroid: "Thyroid",
    Vitamins: "Vitamins",
    CBC: "Blood count",
    Other: "Other tests",
  },
  hi: {
    Diabetes: "शुगर (डायबिटीज़)",
    Kidney: "किडनी",
    Liver: "लिवर",
    Lipid: "कोलेस्ट्रॉल",
    Thyroid: "थायरॉयड",
    Vitamins: "विटामिन्स",
    CBC: "ब्लड काउंट (CBC)",
    Other: "अन्य जांच",
  },
  gu: {
    Diabetes: "શુગર (ડાયાબિટીસ)",
    Kidney: "કિડની",
    Liver: "લિવર",
    Lipid: "કોલેસ્ટ્રોલ",
    Thyroid: "થાઇરોઇડ",
    Vitamins: "વિટામિન્સ",
    CBC: "લોહીની તપાસ (CBC)",
    Other: "અન્ય તપાસ",
  },
};

export const STATUS_LABELS: Record<LanguageCode, Record<BiomarkerStatus, string>> = {
  en: {
    OPTIMAL: "Normal",
    LOW: "Low",
    HIGH: "High",
    BORDERLINE_HIGH: "Slightly high",
    CRITICAL_LOW: "Very low",
    CRITICAL_HIGH: "Very high",
  },
  hi: {
    OPTIMAL: "सामान्य",
    LOW: "कम",
    HIGH: "ज़्यादा",
    BORDERLINE_HIGH: "हल्का ज़्यादा",
    CRITICAL_LOW: "बहुत कम",
    CRITICAL_HIGH: "बहुत ज़्यादा",
  },
  gu: {
    OPTIMAL: "સામાન્ય",
    LOW: "ઓછું",
    HIGH: "વધારે",
    BORDERLINE_HIGH: "થોડું વધારે",
    CRITICAL_LOW: "ઘણું ઓછું",
    CRITICAL_HIGH: "ઘણું વધારે",
  },
};

export const SEVERITY_LABELS: Record<LanguageCode, Record<SeverityLevel, string>> = {
  en: { MAJOR: "Important", MODERATE: "Worth checking", MINOR: "Minor", INFO: "Note" },
  hi: { MAJOR: "ज़रूरी चेतावनी", MODERATE: "ध्यान दें", MINOR: "सामान्य नोट", INFO: "जानकारी" },
  gu: { MAJOR: "મહત્વની ચેતવણી", MODERATE: "ધ્યાન રાખો", MINOR: "સામાન્ય નોંધ", INFO: "માહિતી" },
};

export const LAB_UI_COPY: Record<
  LanguageCode,
  {
    title: string;
    subtitle: (abnormal: number, total: number) => string;
    normalPrefix: string;
    below: string;
    above: string;
    emptyTitle: string;
    emptyDesc: string;
    summaryTitle: string;
    otherDefaultMeaning: string;
    newCheck: string;
    home: string;
    yourResults: string;
  }
> = {
  en: {
    title: "Your blood report, in plain words",
    subtitle: (ab, total) => `${ab} of ${total} results are outside the normal range. Your lab's own ranges are used where printed.`,
    normalPrefix: "Normal",
    below: "below",
    above: "above",
    emptyTitle: "No blood report in this check",
    emptyDesc: "Add a blood report to see each result explained, and to check your medicines against it.",
    summaryTitle: "Plain-language overview",
    otherDefaultMeaning: "Pathology test from your lab report — review alongside your doctor's clinical notes.",
    newCheck: "New check",
    home: "Home",
    yourResults: "Your results",
  },
  hi: {
    title: "आपकी ब्लड रिपोर्ट, आसान शब्दों में",
    subtitle: (ab, total) => `${total} में से ${ab} जांच सामान्य सीमा से बाहर हैं। जहाँ रिपोर्ट में रेंज छपी है, वही उपयोग की गई है।`,
    normalPrefix: "सामान्य",
    below: "से कम",
    above: "से अधिक",
    emptyTitle: "इस जांच में कोई ब्लड रिपोर्ट नहीं है",
    emptyDesc: "हर पैरामीटर को आसान हिंदी में समझने और दवाइयों से मिलान करने के लिए ब्लड रिपोर्ट जोड़ें।",
    summaryTitle: "आपकी रिपोर्ट का आसान सारांश",
    otherDefaultMeaning: "लैब रिपोर्ट का अतिरिक्त पैरामीटर — डॉक्टर की सलाह के साथ देखें।",
    newCheck: "नई जांच",
    home: "होम",
    yourResults: "आपकी रिपोर्ट",
  },
  gu: {
    title: "તમારો બ્લડ રિપોર્ટ, સરળ ગુજરાતીમાં",
    subtitle: (ab, total) => `${total} માંથી ${ab} તપાસ સામાન્ય રેન્જની બહાર છે. જ્યાં લેબની રેન્જ છપાયેલી છે, તે જ વાપરવામાં આવી છે.`,
    normalPrefix: "સામાન્ય",
    below: "થી ઓછું",
    above: "થી વધારે",
    emptyTitle: "આ તપાસમાં કોઈ બ્લડ રિપોર્ટ નથી",
    emptyDesc: "દરેક રિપોર્ટને સરળ ગુજરાતીમાં સમજવા અને દવાઓ સાથે મેચ કરવા માટે બ્લડ રિપોર્ટ ઉમેરો.",
    summaryTitle: "તમારા રિપોર્ટનો સરળ સારાંશ",
    otherDefaultMeaning: "તમારા લેબ રિપોર્ટની તપાસ — ડોક્ટરની સલાહ સાથે જોવી.",
    newCheck: "નવી તપાસ",
    home: "હોમ",
    yourResults: "તમારા પરિણામો",
  },
};

const BIOMARKER_MEANINGS_HI: Record<string, string> = {
  hb: "खून में ऑक्सीजन ले जाने वाला प्रोटीन; कम होने पर खून की कमी (एनीमिया) और थकान होती है।",
  wbc: "संक्रमण से लड़ने वाली सफेद रक्त कोशिकाएं; ज़्यादा होने पर अक्सर संक्रमण या सूजन का संकेत होता है।",
  platelets: "खून का थक्का जमाने वाली कोशिकाएं (वायरल बुखार और डेंगू में इन पर नज़र रखना बहुत ज़रूरी है)।",
  rbc: "शरीर में ऑक्सीजन पहुँचाने वाली कुल लाल रक्त कोशिकाओं की संख्या।",
  pcv: "आपके खून के कुल आयतन में लाल रक्त कोशिकाओं का प्रतिशत।",
  mcv: "लाल रक्त कोशिकाओं का औसत आकार (कम = आयरन की कमी का संकेत; ज़्यादा = विटामिन B12 की कमी का संकेत)।",
  mch: "प्रत्येक लाल रक्त कोशिका में हीमोग्लोबिन की औसत मात्रा।",
  mchc: "लाल रक्त कोशिकाओं के भीतर हीमोग्लोबिन की सांद्रता।",
  hba1c: "पिछले 3 महीनों का औसत ब्लड शुगर (5.7–6.4% प्री-डायबिटीज़; ≥6.5% डायबिटीज़ रेंज)।",
  fbs: "8–12 घंटे खाली पेट रहने के बाद सुबह का ब्लड शुगर (100–125 बॉर्डरलाइन; ≥126 डायबिटीज़ रेंज)।",
  ppbs: "खाना खाने के 2 घंटे बाद का ब्लड शुगर (सामान्य 140 mg/dL से कम होता है)।",
  total_chol: "खून में मौजूद कुल कोलेस्ट्रॉल की मात्रा (200 mg/dL से कम होना बेहतर माना जाता है)।",
  triglycerides: "खून में मौजूद फैट, जो मीठे/रिफाइंड कार्ब्स और फैटी लिवर से जुड़ा होता है।",
  hdl: "अच्छा कोलेस्ट्रॉल जो नसों को साफ रखने में मदद करता है (ज़्यादा होना अच्छा है)।",
  ldl: "खराब कोलेस्ट्रॉल जो नसों में जमा हो सकता है (100 mg/dL से कम होना बेहतर है)।",
  vldl: "ट्राइग्लिसराइड ले जाने वाला कोलेस्ट्रॉल अंश।",
  bilirubin_total: "लिवर द्वारा साफ किया जाने वाला पीला तत्व; ज़्यादा होने पर पीलिया हो सकता है।",
  sgot: "लिवर और मांसपेशियों का एंज़ाइम; लिवर पर तनाव या सूजन में बढ़ सकता है।",
  sgpt: "लिवर का सबसे मुख्य एंज़ाइम; फैटी लिवर या दवाइयों के असर में अक्सर बढ़ जाता है।",
  alp: "पित्त नलिकाओं और हड्डियों की गतिविधि से जुड़ा एंज़ाइम।",
  albumin: "लिवर द्वारा बनाया जाने वाला ज़रूरी प्रोटीन जो शरीर में तरल संतुलन बनाए रखता है।",
  creatinine: "किडनी द्वारा छानकर बाहर निकाला जाने वाला अपशिष्ट; किडनी धीमी होने पर यह बढ़ता है।",
  bun: "प्रोटीन का अपशिष्ट जो किडनी साफ करती है; पानी की कमी या किडनी पर दबाव से बढ़ सकता है।",
  urea: "किडनी द्वारा फिल्टर किया जाने वाला नाइट्रोजन अपशिष्ट।",
  uric_acid: "ज़्यादा होने पर जोड़ों में दर्द (गाउट) और किडनी स्टोन का खतरा बढ़ता है।",
  sodium: "शरीर में पानी, नसों और ब्लड प्रेशर को संतुलित रखने वाला ज़रूरी इलेक्ट्रोलाइट।",
  potassium: "दिल की धड़कन के लिए ज़रूरी इलेक्ट्रोलाइट; बीपी की दवाइयों के साथ इस पर ध्यान देना ज़रूरी है।",
  tsh: "थायरॉयड का मुख्य नियंत्रण हार्मोन — ज़्यादा TSH अक्सर कम सक्रिय थायरॉयड (हाइपोथायरॉयडिज़्म) का संकेत देता है।",
  ft3: "शरीर के मेटाबॉलिज़्म को चलाने वाला सक्रिय थायरॉयड हार्मोन।",
  ft4: "शरीर के ऊतकों के लिए उपलब्ध मुख्य थायरॉयड हार्मोन।",
  vit_d: "हड्डियों, मांसपेशियों और रोग-प्रतिरोधक क्षमता का विटामिन (<20 कमी; 20–29 अपर्याप्त)।",
  vit_b12: "नसों, ऊर्जा और खून के लिए बेहद ज़रूरी विटामिन (शाकाहारी आहार और Metformin लेने वालों में अक्सर कम होता है)।",
  ferritin: "शरीर में जमा आयरन का भंडार — हीमोग्लोबिन गिरने से पहले ही यह कम होने लगता है।",
};

const BIOMARKER_MEANINGS_GU: Record<string, string> = {
  hb: "લોહીમાં ઓક્સિજન પહોંચાડતું પ્રોટીન; ઓછું હોય તો લોહીની ઉણપ (એનિમિયા) અને થાક લાગે છે.",
  wbc: "ચેપ સામે લડતા શ્વેતકણો; વધારે હોય તો સામાન્ય રીતે ઇન્ફેક્શન કે સોજાનો સંકેત હોય છે.",
  platelets: "લોહી ગંઠાવામાં મદદ કરતા કણો (વાયરલ તાવ અને ડેન્ગ્યુમાં આનું ધ્યાન રાખવું ખૂબ જરૂરી છે).",
  rbc: "શરીરમાં ઓક્સિજન પહોંચાડતા કુલ લાલ રક્તકણોની સંખ્યા.",
  pcv: "તમારા કુલ લોહીમાં લાલ રક્તકણોનું ટકાવારી પ્રમાણ.",
  mcv: "લાલ રક્તકણોનું સરેરાશ કદ (ઓછું = આયર્નની ઉણપનો સંકેત; વધારે = વિટામિન B12 ની ઉણપનો સંકેત).",
  mch: "દરેક લાલ રક્તકણમાં રહેલા હિમોગ્લોબિનની સરેરાશ માત્રા.",
  mchc: "લાલ રક્તકણોની અંદર હિમોગ્લોબિનની ઘનતા.",
  hba1c: "છેલ્લા 3 મહિનાનું સરેરાશ બ્લડ શુગર (5.7–6.4% પ્રી-ડાયાબિટીસ; ≥6.5% ડાયાબિટીસ રેન્જ).",
  fbs: "8–12 કલાક ભૂખ્યા રહ્યા પછી સવારનું બ્લડ શુગર (100–125 બોર્ડરલાઇન; ≥126 ડાયાબિટીસ રેન્જ).",
  ppbs: "જમ્યાના 2 કલાક પછીનું બ્લડ શુગર (સામાન્ય 140 mg/dL થી ઓછું હોય છે).",
  total_chol: "લોહીમાં ફરતું કુલ કોલેસ્ટ્રોલ (200 mg/dL થી ઓછું હોવું સારું ગણાય છે).",
  triglycerides: "લોહીની ચરબી, જે મીઠાઈ/કાર્બોહાઇડ્રેટ અને ફેટી લિવર સાથે સીધી જોડાયેલી છે.",
  hdl: "સારું કોલેસ્ટ્રોલ જે નસોને સાફ રાખવામાં મદદ કરે છે (વધારે હોય તે સારું).",
  ldl: "ખરાબ કોલેસ્ટ્રોલ જે નસોમાં જમા થઈ શકે છે (100 mg/dL થી ઓછું હોવું ઉત્તમ છે).",
  vldl: "ટ્રાઇગ્લિસરાઇડ લઈ જતું કોલેસ્ટ્રોલ.",
  bilirubin_total: "લિવર દ્વારા સાફ થતું પીળું તત્વ; વધારે હોય તો કમળો થઈ શકે છે.",
  sgot: "લિવર અને સ્નાયુઓનું એન્ઝાઇમ; લિવરમાં સોજો કે ભાર હોય ત્યારે વધે છે.",
  sgpt: "લિવરનું સૌથી મુખ્ય એન્ઝાઇમ; ફેટી લિવર અથવા દવાઓના ભારથી વધી શકે છે.",
  alp: "પિત્તનળી અને હાડકાંની પ્રવૃત્તિ સાથે જોડાયેલું એન્ઝાઇમ.",
  albumin: "લિવર દ્વારા બનતું મહત્વનું પ્રોટીન જે શરીરમાં પ્રવાહીનું સંતુલન જાળવે છે.",
  creatinine: "કિડની દ્વારા ગાળીને બહાર કાઢવામાં આવતો કચરો; કિડનીની કામગીરી ધીમી પડે ત્યારે આ વધે છે.",
  bun: "પ્રોટીનનો કચરો જે કિડની સાફ કરે છે; પાણીની ઉણપ કે કિડની પર ભાર હોય ત્યારે વધે છે.",
  urea: "કિડની દ્વારા ગાળવામાં આવતો નાઇટ્રોજન કચરો.",
  uric_acid: "વધારે હોય તો સાંધામાં દુખાવો (ગાઉટ) અને કિડનીમાં પથરી થવાનું જોખમ વધે છે.",
  sodium: "શરીરમાં પાણી, નસો અને બ્લડ પ્રેશરનું સંતુલન જાળવતું જરૂરી ક્ષાર.",
  potassium: "હૃદયના ધબકારા માટે અત્યંત જરૂરી ક્ષાર; બીપીની દવાઓ સાથે આનું ધ્યાન રાખવું જરૂરી છે.",
  tsh: "થાઇરોઇડનું મુખ્ય નિયંત્રણ હોર્મોન — વધારે TSH સામાન્ય રીતે ધીમા થાઇરોઇડ (હાઇપોથાઇરોઇડિઝમ) નો સંકેત આપે છે.",
  ft3: "શરીરની ચયાપચય ક્રિયા ચલાવતું સક્રિય થાઇરોઇડ હોર્મોન.",
  ft4: "શરીરના કોષો માટે ઉપલબ્ધ મુખ્ય થાઇરોઇડ હોર્મોન.",
  vit_d: "હાડકાં, સ્નાયુ અને રોગપ્રતિકારક શક્તિ માટેનું વિટામિન (<20 ઉણપ; 20–29 અપૂરતું).",
  vit_b12: "નસો, શક્તિ અને લોહી માટે ખૂબ જરૂરી વિટામિન (શાકાહારી ખોરાક અને Metformin લેનારાઓમાં ઘણી વાર ઓછું હોય છે).",
  ferritin: "શરીરમાં સંગ્રહાયેલો આયર્નનો જથ્થો — હિમોગ્લોબિન ઘટે તે પહેલાં જ આ ઓછું થવા લાગે છે.",
};

export function getLocalizedBiomarkerMeaning(
  id: string,
  englishFallback: string,
  language: LanguageCode
): string {
  if (language === "hi") {
    return BIOMARKER_MEANINGS_HI[id] ?? LAB_UI_COPY.hi.otherDefaultMeaning;
  }
  if (language === "gu") {
    return BIOMARKER_MEANINGS_GU[id] ?? LAB_UI_COPY.gu.otherDefaultMeaning;
  }
  return englishFallback;
}
