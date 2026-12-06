import { createClient, SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Singleton: reuse the existing client on HMR hot-reload to avoid Multiple GoTrueClient warning.
// SupabaseClient<any,'public',any> matches exactly what createClient(url,key) returns at runtime.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Client = SupabaseClient<any, 'public', any>;
const _g = globalThis as { __topmedica_supabase?: Client };
export const supabase: Client =
  _g.__topmedica_supabase ?? (_g.__topmedica_supabase = createClient(supabaseUrl, supabaseAnonKey));

export interface Tenant {
  id: string;
  name: string;
  slug?: string;
  short_id?: string;
  nit?: string;
  address?: string;
  phone?: string;
  email?: string;
  website?: string;
  city?: string;
  department?: string;
  invoice_prefix?: string;
  rips_code?: string;
  habilitacion_code?: string;
  legal_representative?: string;
  specialty?: string;
  regime?: string;
  logo_horizontal_url?: string;
  logo_square_url?: string;
  show_custom_logo?: boolean;
  theme?: 'light' | 'dark';
  module_settings?: { show_limpieza?: boolean };
  is_active: boolean;
  created_at: string;
}

export interface Subscription {
  id: string;
  tenant_id: string;
  plan: string;
  status: string;
  expires_at?: string;
  created_at: string;
}

export interface Profile {
  id: string;
  first_name: string;
  last_name: string;
  email?: string;
  phone?: string;
  document_type?: string;
  document_number?: string;
  specialty?: string;
  professional_card?: string;
  signature_url?: string;
  avatar_url?: string;
  phone_verified?: boolean;
  email_verified?: boolean;
  must_change_password?: boolean;
  theme?: 'light' | 'dark';
  created_at: string;
}

export interface TenantUser {
  id: string;
  tenant_id: string;
  user_id: string;
  is_active: boolean;
  created_at: string;
}

export interface TenantMember {
  user_id: string;
  role: string;
  is_active: boolean;
  created_at: string;
  profiles: {
    id: string;
    first_name: string;
    last_name: string;
    specialty?: string;
    phone?: string;
  } | null;
  user_roles_list?: { role_id: string; roles: { id: string; name: string } }[];
}

export interface Patient {
  id: string;
  tenant_id: string;
  document_type: string;
  document_number: string;
  first_name: string;
  last_name: string;
  birth_date?: string;
  sex?: string;
  blood_type?: string;
  phone?: string;
  email?: string;
  address?: string;
  city?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  is_active: boolean;
  created_at: string;
}

export interface Appointment {
  id: string;
  tenant_id: string;
  patient_id: string;
  specialist_id?: string;
  cups_code?: string;
  starts_at: string;
  duration_minutes: number;
  status: string;
  room?: string;
  notes?: string;
  created_at: string;
}

export interface ClinicalEpisode {
  id: string;
  tenant_id: string;
  patient_id: string;
  appointment_id?: string;
  episode_number: string;
  status: string;
  cups_code?: string;
  reason_for_visit?: string;
  insurer_name?: string;
  affiliation_type?: string;
  authorization_number?: string;
  copay_amount?: number;
  habeas_data_signed: boolean;
  habeas_data_signed_at?: string;
  informed_consent_signed: boolean;
  informed_consent_signed_at?: string;
  admission_at: string;
  attention_at?: string;
  completed_at?: string;
  weight_kg?: number;
  height_cm?: number;
  blood_pressure_systolic?: number;
  blood_pressure_diastolic?: number;
  heart_rate?: number;
  oxygen_saturation?: number;
  temperature?: number;
  respiratory_rate?: number;
  notes?: string;
  is_signed: boolean;
  created_at: string;
}

export interface CupsCatalog {
  id: string;
  code: string;
  description: string;
  category?: string;
  rips_file?: string;
  requires_consent: boolean;
  duration_minutes?: number;
  is_active: boolean;
}

export interface Branch {
  id: string;
  tenant_id: string;
  name: string;
  address?: string;
  city?: string;
  phone?: string;
  is_active: boolean;
  operating_hours?: Record<string, { open: string; close: string; enabled: boolean }>;
  created_at: string;
  updated_at: string;
}

export interface Procedure {
  id: string;
  tenant_id: string;
  cups_code?: string;
  abbreviation?: string;
  name: string;
  duration_minutes: number;
  requires_consent: boolean;
  color: string;
  is_active: boolean;
  created_at: string;
}

export interface ScheduleBlock {
  id: string;
  tenant_id: string;
  branch_id: string;
  doctor_id: string;
  procedure_id: string;
  block_date: string;
  start_time: string;
  end_time: string;
  slot_duration_minutes: number;
  is_active: boolean;
  notes?: string;
  created_at: string;
}

export interface AppointmentFull extends Appointment {
  branch_id?: string;
  procedure_id?: string;
  slot_start?: string;
  slot_end?: string;
  schedule_block_id?: string;
}

export const DOC_TYPES = [
  { value: 'CC',  label: 'Cédula de ciudadanía' },
  { value: 'TI',  label: 'Tarjeta de identidad' },
  { value: 'CE',  label: 'Cédula de extranjería' },
  { value: 'PA',  label: 'Pasaporte' },
  { value: 'RC',  label: 'Registro civil' },
  { value: 'NIT', label: 'NIT' },
  { value: 'MS',  label: 'Menor sin identificación' },
];

export const BLOOD_TYPES = ['A+','A-','B+','B-','AB+','AB-','O+','O-'];

export const APPOINTMENT_STATUSES: Record<string, { label: string; color: string }> = {
  scheduled:  { label: 'Programada',  color: 'blue' },
  confirmed:  { label: 'Confirmada',  color: 'cyan' },
  attended:   { label: 'Atendida',    color: 'emerald' },
  cancelled:  { label: 'Cancelada',   color: 'red' },
  no_show:    { label: 'No se presentó', color: 'amber' },
};
