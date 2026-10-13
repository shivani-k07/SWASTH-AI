import { z } from "zod";

export const LanguageMixSchema = z.object({
  hindi: z.number().min(0).max(1),
  hinglish: z.number().min(0).max(1),
  marwari: z.number().min(0).max(1),
  english: z.number().min(0).max(1),
});

export const ComplaintSchema = z.object({
  symptom_en: z.string().min(1),
  verbatim_quote: z.string().min(1),
  quote_lang: z.enum(["hindi", "hinglish", "marwari", "english"]),
  onset_en: z.string().nullable(),
  onset_quote: z.string().nullable(),
  duration_en: z.string().nullable(),
  duration_quote: z.string().nullable(),
  severity_en: z.string().nullable(),
  severity_quote: z.string().nullable(),
  pattern_en: z.string().nullable(),
  pattern_quote: z.string().nullable(),
  negated: z.boolean(),
  confidence: z.enum(["high", "medium", "low"]),
});

export const AssociatedSymptomSchema = z.object({
  symptom_en: z.string().min(1),
  verbatim_quote: z.string().min(1),
  quote_lang: z.enum(["hindi", "hinglish", "marwari", "english"]),
  negated: z.boolean(),
  confidence: z.enum(["high", "medium", "low"]),
});

export const MedicationSchema = z.object({
  name_en: z.string().min(1),
  verbatim_quote: z.string().min(1),
  dose_en: z.string().nullable(),
  frequency_en: z.string().nullable(),
  confidence: z.enum(["high", "medium", "low"]),
});

export const AllergyItemSchema = z.object({
  name_en: z.string().min(1),
  verbatim_quote: z.string().min(1),
  reaction_en: z.string().nullable(),
});

export const AllergiesSchema = z.object({
  mentioned: z.boolean(),
  items: z.array(AllergyItemSchema),
});

export const RedFlagSchema = z.object({
  flag_en: z.string().min(1),
  verbatim_quote: z.string().min(1),
});

export const HistorySchema = z.object({
  language_mix: LanguageMixSchema,
  complaints: z.array(ComplaintSchema),
  associated_symptoms: z.array(AssociatedSymptomSchema),
  medications: z.array(MedicationSchema),
  allergies: AllergiesSchema,
  past_history_en: z.string().nullable(),
  past_history_quote: z.string().nullable(),
  red_flags: z.array(RedFlagSchema),
  unmapped_important_quotes: z.array(z.string()),
});

export type History = z.infer<typeof HistorySchema>;
export type Complaint = z.infer<typeof ComplaintSchema>;
export type AssociatedSymptom = z.infer<typeof AssociatedSymptomSchema>;
export type Medication = z.infer<typeof MedicationSchema>;
export type AllergyItem = z.infer<typeof AllergyItemSchema>;
export type Allergies = z.infer<typeof AllergiesSchema>;
export type RedFlag = z.infer<typeof RedFlagSchema>;
export type LanguageMix = z.infer<typeof LanguageMixSchema>;
