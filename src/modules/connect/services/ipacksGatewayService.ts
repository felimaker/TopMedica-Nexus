// ============================================================================
// TopMedica Connect — Servicio de Gestión Gráfica para TopMedica iPacks
// Administra la topología visual e intuitiva entre:
//   [Ecógrafo (ej. Philips iE33)] <-> [Gateway Windows iPacks]
//   <-> [Punto Concreto en TopMedica / PACS] <-> [Visor Interno o Externo]
// ============================================================================

import { supabase } from '../../../lib/supabase';

export type IPacksOperatingMode =
  | 'Standalone'
  | 'Gateway'
  | 'TopMedicaConnected'
  | 'Enterprise';

export type IPacksMatchStatus =
  | 'Matched'
  | 'PossibleMatch'
  | 'Unmatched'
  | 'Duplicate'
  | 'Conflict';

export interface IPacksGatewayNode {
  id: string;
  tenant_id: string;
  branch_id: string | null;
  branch_name: string;
  name: string;
  gateway_code: string;
  operating_mode: IPacksOperatingMode;
  local_ip: string;
  local_ae_title: string;
  dicom_port: number;
  orthanc_local_port: number;
  orthanc_status: 'online' | 'offline';
  service_status: 'online' | 'offline_resilient' | 'stopped';
  version: string;
  // Punto concreto de conexión en TopMedica o destino requerido
  target_endpoint_type: 'topmedica_cardiology' | 'topmedica_imaging_general' | 'external_pacs_dicomweb';
  target_endpoint_label: string;
  target_dicomweb_url: string;
  // Configuración de Visor DICOM (Integrado y/o Externo)
  builtin_viewer_enabled: boolean;
  external_viewer_enabled: boolean;
  external_viewer_name: string;
  external_viewer_url_template: string;
  // Contadores operativos
  studies_received: number;
  active_worklist_count: number;
  pending_sync_count: number;
  synced_count: number;
  last_heartbeat_at: string;
}

export interface IPacksConnectedUltrasound {
  id: string;
  gateway_id: string;
  name: string;
  manufacturer: string;
  model: string;
  room_label: string;
  ip_address: string;
  ae_title: string;
  port: number;
  modality: 'US' | 'ECG' | 'XA' | 'CT';
  online: boolean;
  last_cecho_ms: number;
  supports_mwl: boolean;
  supports_cstore: boolean;
  supports_dicom_sr: boolean;
  studies_today: number;
}

export interface IPacksWorklistOrderItem {
  id: string;
  gateway_id: string;
  assigned_device_id: string;
  assigned_device_ae: string;
  accession_number: string;
  patient_id_doc: string;
  patient_name: string;
  birth_date: string;
  sex: 'M' | 'F';
  cups_code: string;
  procedure_name: string;
  modality: string;
  scheduled_at: string;
  mwl_status: 'published' | 'queried_by_modality' | 'in_progress' | 'completed';
  payer_name?: string;
  clinical_order_number?: string;
  authorization_number?: string;
  nexus_audit_code?: string;
  gate_stage?: 'pending_verification' | 'ready_for_confirmation' | 'approved_in_mwl';
}

export interface IPacksReceivedStudyItem {
  id: string;
  gateway_id: string;
  source_device_name: string;
  source_ae_title: string;
  study_instance_uid: string;
  accession_number: string;
  patient_id_doc: string;
  patient_name: string;
  modality: string;
  series_count: number;
  instances_count: number;
  received_at: string;
  match_status: IPacksMatchStatus;
  match_detail: string;
  sync_status: 'synced' | 'queued_offline' | 'retrying';
  target_destination: string;
}

const LS_IPACKS_GATEWAYS = 'tm_ipacks_gateways_v1';
const LS_IPACKS_DEVICES = 'tm_ipacks_devices_v1';
const LS_IPACKS_WORKLIST = 'tm_ipacks_worklist_v1';
const LS_IPACKS_STUDIES = 'tm_ipacks_studies_v1';

export const TOPMEDICA_CONCRETE_ENDPOINTS: Array<{
  type: IPacksGatewayNode['target_endpoint_type'];
  label: string;
  description: string;
}> = [
  {
    type: 'topmedica_cardiology',
    label: 'TopMedica · Cardiología (Imágenes Cardíacas + CardioBrain Resultados)',
    description: 'Publica cine loops en el Visor Cardíaco e inyecta mediciones DICOM SR directo al editor de Ecocardiografía.',
  },
  {
    type: 'topmedica_imaging_general',
    label: 'TopMedica · Cloud PACS General (Archivo Multisede)',
    description: 'Almacena y concilia estudios DICOM en el repositorio general de imágenes de la institución.',
  },
  {
    type: 'external_pacs_dicomweb',
    label: 'Servidor PACS / RIS Externo Compatible (DICOMweb / C-STORE)',
    description: 'Modo Gateway abierto hacia un servidor Orthanc, dcm4chee o PACS hospitalario externo.',
  },
];

function seedInitialTopology(tenantId: string, branchId: string | null, branchName: string) {
  const gwId = 'gw-ipacks-main-01';
  const devIe33Id = 'dev-philips-ie33-01';
  const devVividId = 'dev-ge-vivid-02';
  const baseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined) || 'https://kqxtotuqjcprxkdrgcyy.supabase.co';

  const gateways: IPacksGatewayNode[] = [
    {
      id: gwId,
      tenant_id: tenantId,
      branch_id: branchId,
      branch_name: branchName || 'Sede Principal',
      name: 'TopMedica iPacks · Sala Ecocardiografía',
      gateway_code: 'IPACKS_LOCAL',
      operating_mode: 'TopMedicaConnected',
      local_ip: '192.168.10.10',
      local_ae_title: 'IPACKS_LOCAL',
      dicom_port: 4242,
      orthanc_local_port: 8042,
      orthanc_status: 'online',
      service_status: 'online',
      version: 'v0.1.0',
      target_endpoint_type: 'topmedica_cardiology',
      target_endpoint_label: `${branchName || 'Sede Principal'} → Cardiología · Imágenes & CardioBrain`,
      target_dicomweb_url: `${baseUrl.replace(/\/+$/, '')}/functions/v1/connect-bridge`,
      builtin_viewer_enabled: true,
      external_viewer_enabled: true,
      external_viewer_name: 'OHIF / Orthanc Stone WebViewer',
      external_viewer_url_template: 'http://127.0.0.1:8042/stone-webviewer/index.html?study={StudyInstanceUID}',
      studies_received: 128,
      active_worklist_count: 4,
      pending_sync_count: 1,
      synced_count: 127,
      last_heartbeat_at: new Date().toISOString(),
    },
  ];

  const devices: IPacksConnectedUltrasound[] = [
    {
      id: devIe33Id,
      gateway_id: gwId,
      name: 'Philips iE33 · Ecocardiografía 1',
      manufacturer: 'Philips Healthcare',
      model: 'iE33 Echocardiograph',
      room_label: 'Consultorio Eco 01',
      ip_address: '192.168.10.20',
      ae_title: 'IE33_ECO01',
      port: 104,
      modality: 'US',
      online: true,
      last_cecho_ms: 9,
      supports_mwl: true,
      supports_cstore: true,
      supports_dicom_sr: true,
      studies_today: 14,
    },
    {
      id: devVividId,
      gateway_id: gwId,
      name: 'GE Vivid E95 · Eco Stress 2',
      manufacturer: 'GE Healthcare',
      model: 'Vivid E95',
      room_label: 'Sala Eco Estrés 02',
      ip_address: '192.168.10.21',
      ae_title: 'VIVID_ECO02',
      port: 104,
      modality: 'US',
      online: true,
      last_cecho_ms: 12,
      supports_mwl: true,
      supports_cstore: true,
      supports_dicom_sr: true,
      studies_today: 8,
    },
  ];

  const now = Date.now();
  const worklist: IPacksWorklistOrderItem[] = [
    {
      id: 'mwl-01',
      gateway_id: gwId,
      assigned_device_id: devIe33Id,
      assigned_device_ae: 'IE33_ECO01',
      accession_number: 'ACC-2026-0841',
      patient_id_doc: 'CC 1085294102',
      patient_name: 'DELGADO^MARIA^FERNANDA',
      birth_date: '1968-04-19',
      sex: 'F',
      cups_code: '881202',
      procedure_name: 'Ecocardiograma Transtorácico Modo M, 2D y Doppler Color',
      modality: 'US',
      scheduled_at: new Date(now + 10 * 60000).toISOString(),
      mwl_status: 'queried_by_modality',
      payer_name: 'EPS Sanitas',
      clinical_order_number: 'ORD-SAN-99412',
      authorization_number: 'AUT-SAN-2026-884120',
      nexus_audit_code: 'NX-VER-884120',
      gate_stage: 'approved_in_mwl',
    },
    {
      id: 'mwl-02',
      gateway_id: gwId,
      assigned_device_id: devIe33Id,
      assigned_device_ae: 'IE33_ECO01',
      accession_number: 'ACC-2026-0842',
      patient_id_doc: 'CC 79451882',
      patient_name: 'BENAVIDES^CARLOS^ARTURO',
      birth_date: '1959-11-03',
      sex: 'M',
      cups_code: '881202',
      procedure_name: 'Ecocardiograma Transtorácico Completo',
      modality: 'US',
      scheduled_at: new Date(now + 30 * 60000).toISOString(),
      mwl_status: 'published',
      payer_name: 'Nueva EPS',
      clinical_order_number: 'ORD-NEPS-44210',
      authorization_number: '',
      nexus_audit_code: 'NX-PND-0842',
      gate_stage: 'pending_verification',
    },
    {
      id: 'mwl-03',
      gateway_id: gwId,
      assigned_device_id: devIe33Id,
      assigned_device_ae: 'IE33_ECO01',
      accession_number: 'ACC-2026-0845',
      patient_id_doc: 'CC 52891044',
      patient_name: 'PANTOJA^LUCIA^ELENA',
      birth_date: '1974-07-22',
      sex: 'F',
      cups_code: '881203',
      procedure_name: 'Ecocardiograma Transesofágico',
      modality: 'US',
      scheduled_at: new Date(now + 55 * 60000).toISOString(),
      mwl_status: 'published',
      payer_name: 'Emssanar EPS',
      clinical_order_number: 'ORD-EMS-77103',
      authorization_number: 'AUT-EMS-2026-11902',
      nexus_audit_code: 'NX-OBS-0845',
      gate_stage: 'pending_verification',
    },
    {
      id: 'mwl-04',
      gateway_id: gwId,
      assigned_device_id: devVividId,
      assigned_device_ae: 'VIVID_ECO02',
      accession_number: 'ACC-2026-0849',
      patient_id_doc: 'CC 98384210',
      patient_name: 'ROSERO^JORGE^ENRIQUE',
      birth_date: '1963-02-14',
      sex: 'M',
      cups_code: '881205',
      procedure_name: 'Ecocardiograma de Estrés Farmacológico / Ejercicio',
      modality: 'US',
      scheduled_at: new Date(now + 20 * 60000).toISOString(),
      mwl_status: 'queried_by_modality',
      payer_name: 'EPS Sura · Póliza',
      clinical_order_number: 'ORD-SUR-55901',
      authorization_number: 'AUT-SUR-2026-990311',
      nexus_audit_code: 'NX-VER-990311',
      gate_stage: 'approved_in_mwl',
    },
  ];

  const studies: IPacksReceivedStudyItem[] = [
    {
      id: 'std-ipk-01',
      gateway_id: gwId,
      source_device_name: 'Philips iE33 · Ecocardiografía 1',
      source_ae_title: 'IE33_ECO01',
      study_instance_uid: '1.2.840.113619.2.25.4.20261203.100841',
      accession_number: 'ACC-2026-0838',
      patient_id_doc: 'CC 36991204',
      patient_name: 'MUÑOZ^TERESA^DE^JESUS',
      modality: 'US + SR',
      series_count: 6,
      instances_count: 54,
      received_at: new Date(now - 18 * 60000).toISOString(),
      match_status: 'Matched',
      match_detail: 'Accession (0008,0050) + PatientID (0010,0020) + BirthDate verificados.',
      sync_status: 'synced',
      target_destination: 'Cardiología · Imágenes & CardioBrain',
    },
    {
      id: 'std-ipk-02',
      gateway_id: gwId,
      source_device_name: 'Philips iE33 · Ecocardiografía 1',
      source_ae_title: 'IE33_ECO01',
      study_instance_uid: '1.2.840.113619.2.25.4.20261203.100840',
      accession_number: 'SIN-ACC-URGENCIA',
      patient_id_doc: 'CC 1085311900',
      patient_name: 'NARVAEZ^ANDRES^FELIPE',
      modality: 'US',
      series_count: 4,
      instances_count: 38,
      received_at: new Date(now - 7 * 60000).toISOString(),
      match_status: 'PossibleMatch',
      match_detail: 'Coincide PatientID en Admisiones hoy; falta AccessionNumber (requiere confirmación humana).',
      sync_status: 'queued_offline',
      target_destination: 'Cola Conciliación Cardiología',
    },
  ];

  return { gateways, devices, worklist, studies };
}

function readOrSeed<T>(key: string, tenantId: string, fallback: T[]): T[] {
  try {
    const raw = localStorage.getItem(`${key}_${tenantId}`);
    if (raw) {
      const parsed = JSON.parse(raw) as T[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
    localStorage.setItem(`${key}_${tenantId}`, JSON.stringify(fallback));
    return fallback;
  } catch {
    return fallback;
  }
}

function saveList<T>(key: string, tenantId: string, list: T[]): void {
  try {
    localStorage.setItem(`${key}_${tenantId}`, JSON.stringify(list));
  } catch {
    // Ignorar límites de almacenamiento en navegador
  }
}

export async function loadIPacksTopologySnapshot(params: {
  tenantId: string;
  branchId: string | null;
  branchName: string;
}): Promise<{
  gateways: IPacksGatewayNode[];
  devices: IPacksConnectedUltrasound[];
  worklist: IPacksWorklistOrderItem[];
  studies: IPacksReceivedStudyItem[];
}> {
  const seeded = seedInitialTopology(params.tenantId, params.branchId, params.branchName);
  const gateways = readOrSeed(LS_IPACKS_GATEWAYS, params.tenantId, seeded.gateways);
  const devices = readOrSeed(LS_IPACKS_DEVICES, params.tenantId, seeded.devices);
  let worklist = readOrSeed(LS_IPACKS_WORKLIST, params.tenantId, seeded.worklist);
  const studies = readOrSeed(LS_IPACKS_STUDIES, params.tenantId, seeded.studies);

  // Si existen órdenes reales publicadas en imaging_orders de Supabase, enriquecer la Worklist mostrada
  const { data: realOrders } = await supabase
    .from('imaging_orders')
    .select('id, accession_number, modality, worklist_status, created_at, patients(first_name, last_name, document_number, birth_date, sex), procedures(cups_code, name)')
    .eq('tenant_id', params.tenantId)
    .order('created_at', { ascending: false })
    .limit(10);

  if (Array.isArray(realOrders) && realOrders.length > 0 && gateways[0] && devices[0]) {
    const mappedReal: IPacksWorklistOrderItem[] = realOrders.map(row => {
      const pat = (row.patients as unknown as {
        first_name?: string;
        last_name?: string;
        document_number?: string;
        birth_date?: string;
        sex?: 'M' | 'F';
      } | null) || null;
      const proc = (row.procedures as unknown as { cups_code?: string; name?: string } | null) || null;
      return {
        id: `real-${String(row.id)}`,
        gateway_id: gateways[0].id,
        assigned_device_id: devices[0].id,
        assigned_device_ae: devices[0].ae_title,
        accession_number: String(row.accession_number || 'ACC-REAL'),
        patient_id_doc: pat?.document_number ? `CC ${pat.document_number}` : 'CC PENDIENTE',
        patient_name: pat ? `${(pat.last_name || '').toUpperCase()}^${(pat.first_name || '').toUpperCase()}` : 'PACIENTE^TOPMEDICA',
        birth_date: pat?.birth_date || '1970-01-01',
        sex: pat?.sex === 'F' ? 'F' : 'M',
        cups_code: proc?.cups_code || '881202',
        procedure_name: proc?.name || 'Ecocardiograma Transtorácico',
        modality: String(row.modality || 'US'),
        scheduled_at: String(row.created_at || new Date().toISOString()),
        mwl_status: row.worklist_status === 'completed' ? 'completed' : 'published',
        gate_stage:
          row.worklist_status === 'published' || row.worklist_status === 'completed'
            ? 'approved_in_mwl'
            : 'pending_verification',
      };
    });

    const existingIds = new Set(worklist.map(w => w.accession_number));
    worklist = [...mappedReal.filter(m => !existingIds.has(m.accession_number)), ...worklist];
  }

  return { gateways, devices, worklist, studies };
}

export function saveIPacksGateways(tenantId: string, gateways: IPacksGatewayNode[]): void {
  saveList(LS_IPACKS_GATEWAYS, tenantId, gateways);
}

export function saveIPacksDevices(tenantId: string, devices: IPacksConnectedUltrasound[]): void {
  saveList(LS_IPACKS_DEVICES, tenantId, devices);
}

export function saveIPacksWorklist(tenantId: string, worklist: IPacksWorklistOrderItem[]): void {
  saveList(LS_IPACKS_WORKLIST, tenantId, worklist);
}

export function saveIPacksStudies(tenantId: string, studies: IPacksReceivedStudyItem[]): void {
  saveList(LS_IPACKS_STUDIES, tenantId, studies);
}
