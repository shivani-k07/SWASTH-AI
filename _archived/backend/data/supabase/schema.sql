-- SwasthAI Supabase schema
create extension if not exists "uuid-ossp";

create table if not exists cases (
  id uuid primary key default uuid_generate_v4(),
  patient_phone text,
  language text default 'hi-IN',
  audio_url text,
  transcript text,
  translated_transcript text,
  symptoms jsonb default '[]'::jsonb,
  patient_profile jsonb default '{}'::jsonb,
  urgency text,
  urgency_reason text,
  red_flags jsonb default '[]'::jsonb,
  follow_up_questions jsonb default '[]'::jsonb,
  follow_up_answers jsonb default '{}'::jsonb,
  differentials jsonb default '[]'::jsonb,
  recommended_action text,
  home_remedy text,
  disclaimer text,
  icmr_citations jsonb default '[]'::jsonb,
  response_text text,
  assigned_doctor_id uuid,
  status text default 'pending',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index if not exists cases_status_idx on cases (status);
create index if not exists cases_urgency_idx on cases (urgency);
create index if not exists cases_created_at_idx on cases (created_at desc);

-- Real-time: add table to supabase_realtime publication
alter publication supabase_realtime add table cases;

-- Doctors table
create table if not exists doctors (
  id uuid primary key default uuid_generate_v4(),
  name text,
  specialty text,
  phone text,
  available boolean default true
);
