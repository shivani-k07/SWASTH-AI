// Bundled demo patients — zero network, bulletproof demo (Phase 8).
// Each has transcript + cachedHistory fallback when LLM unreachable.

import type { History } from "@/lib/extract/schema";

export type DemoPatient = {
  id: string;
  label: string;
  transcript: string;
  cachedHistory: History;
};

export const DEMO_PATIENTS: DemoPatient[] = [
  {
    id: "P1",
    label: "Ramesh · Barmer (Marwari-accented Hindi)",
    transcript:
      "Teen din se pet mein jalan hai, raat ko zyada hoti hai, aur chakkar bhi aate hain. Ghano kharab lagche khaane se ke baad, pehle se ghat che.",
    cachedHistory: {
      language_mix: { hindi: 0.2, hinglish: 0.5, marwari: 0.3, english: 0.0 },
      complaints: [
        {
          symptom_en: "heartburn",
          verbatim_quote: "pet mein jalan hai",
          quote_lang: "hinglish",
          onset_en: null,
          onset_quote: null,
          duration_en: "3 days",
          duration_quote: "Teen din se",
          severity_en: null,
          severity_quote: null,
          pattern_en: "worse at night",
          pattern_quote: "raat ko zyada hoti hai",
          negated: false,
          confidence: "high",
        },
      ],
      associated_symptoms: [],
      medications: [],
      allergies: { mentioned: false, items: [] },
      past_history_en: null,
      past_history_quote: null,
      red_flags: [{ flag_en: "dizziness", verbatim_quote: "chakkar bhi aate hain" }],
      unmapped_important_quotes: ["Ghano kharab lagche khaane se ke baad"],
    },
  },
  {
    id: "P2",
    label: "Sunita · Hinglish (urban OPD)",
    transcript:
      "Doctor, mujhe do hafte se khansi hai, subah subah zyada aati hai. Thoda bukhar bhi tha pehle week, 99-100. Chest mein pain nahi hai, but gala bahut kharab ho gaya hai. Benadryl li thi raat ko, thodi aram mila. Allergy nahi hai kisi cheez ki.",
    cachedHistory: {
      language_mix: { hindi: 0.15, hinglish: 0.7, marwari: 0.0, english: 0.15 },
      complaints: [
        {
          symptom_en: "cough",
          verbatim_quote: "khansi hai",
          quote_lang: "hinglish",
          onset_en: null,
          onset_quote: null,
          duration_en: "2 weeks",
          duration_quote: "do hafte se",
          severity_en: null,
          severity_quote: null,
          pattern_en: "worse in the morning",
          pattern_quote: "subah subah zyada aati hai",
          negated: false,
          confidence: "high",
        },
        {
          symptom_en: "chest pain",
          verbatim_quote: "Chest mein pain nahi hai",
          quote_lang: "hinglish",
          onset_en: null,
          onset_quote: null,
          duration_en: null,
          duration_quote: null,
          severity_en: null,
          severity_quote: null,
          pattern_en: null,
          pattern_quote: null,
          negated: true,
          confidence: "high",
        },
      ],
      associated_symptoms: [
        { symptom_en: "fever", verbatim_quote: "Thoda bukhar bhi tha pehle week", quote_lang: "hinglish", negated: false, confidence: "medium" },
        { symptom_en: "sore throat", verbatim_quote: "gala bahut kharab ho gaya hai", quote_lang: "hinglish", negated: false, confidence: "high" },
      ],
      medications: [
        { name_en: "Benadryl", verbatim_quote: "Benadryl li thi raat ko", dose_en: null, frequency_en: "at night", confidence: "high" },
      ],
      allergies: { mentioned: true, items: [] },
      past_history_en: null,
      past_history_quote: null,
      red_flags: [],
      unmapped_important_quotes: ["99-100", "thodi aram mila"],
    },
  },
  {
    id: "P3",
    label: "Kana Ram · Marwari (hard case)",
    transcript: "म्हारे पेट मांय जलण होवै है, रात रे वक्त घणो होवै है। खावै से बाद भरमावट आवट है। दवाई लीवै से ठंडक मिलवै।",
    cachedHistory: {
      language_mix: { hindi: 0.15, hinglish: 0.0, marwari: 0.8, english: 0.05 },
      complaints: [
        {
          symptom_en: "heartburn",
          verbatim_quote: "पेट मांय जलण होवै है",
          quote_lang: "marwari",
          onset_en: null,
          onset_quote: null,
          duration_en: null,
          duration_quote: null,
          severity_en: null,
          severity_quote: null,
          pattern_en: "worse at night",
          pattern_quote: "रात रे वक्त घणो होवै है",
          negated: false,
          confidence: "high",
        },
      ],
      associated_symptoms: [],
      medications: [],
      allergies: { mentioned: false, items: [] },
      past_history_en: "relief with medication",
      past_history_quote: "दवाई लीवै से ठंडक मिलवै",
      red_flags: [{ flag_en: "dizziness", verbatim_quote: "भरमावट आवट है" }],
      unmapped_important_quotes: ["खावै से बाद"],
    },
  },
];

export const EXTRA_DEMO_IDS = ["D", "E", "F"] as const;
