export type Urgency = "emergency" | "urgent" | "routine";
export type CaseStatus = "pending" | "booked" | "completed";

export interface IcmrCitation {
  id?: string;
  title?: string;
  section?: string;
  source?: string;
  page?: number;
  url?: string;
}

export interface CaseSummary {
  case_id: string;
  patient_phone: string;
  language: string;
  transcript: string;
  translated_transcript?: string;
  symptoms: string[];
  patient_profile?: Record<string, unknown>;
  urgency: Urgency;
  urgency_reason?: string;
  red_flags: string[];
  follow_up_questions: string[];
  follow_up_answers?: Record<string, string>;
  differentials: string[];
  recommended_action: string;
  home_remedy?: string;
  disclaimer?: string;
  icmr_citations: IcmrCitation[];
  response_text: string;
  created_at: string;
  status?: CaseStatus;
  assigned_doctor_id?: string | null;
}

export const URGENCY_LABELS: Record<Urgency, string> = {
  emergency: "Emergency",
  urgent: "Urgent",
  routine: "Routine",
};
