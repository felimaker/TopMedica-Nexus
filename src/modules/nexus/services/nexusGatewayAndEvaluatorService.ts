// ============================================================================
// TopMedica Nexus — Servicio de Pasarela Externa (Puerta de Entrada / Salida
// para Saludtools u otros HIS) y Módulo Evaluador (Uno a Uno y por Grupo EPS)
// ============================================================================

export type ExternalPlatformKey =
  | 'saludtools'
  | 'sio_salud'
  | 'servinte'
  | 'his_external'
  | 'manual_evaluator';

export type ValidationVerdict =
  | 'pending'
  | 'approved'
  | 'observed'
  | 'rejected_glosa_risk';

export interface MedicalOrderValidationCheck {
  code: string;
  label: string;
  passed: boolean;
  severity: 'ok' | 'warning' | 'critical';
  detail: string;
}

export interface NexusPatientOrderIntake {
  id: string;
  tenant_id: string;
  source_platform: ExternalPlatformKey;
  external_record_id: string;
  scheduled_date: string; // YYYY-MM-DD (hoy o días futuros para validación previa)
  scheduled_time: string;
  branch_name: string;

  // Datos del paciente
  patient_document_type: string;
  patient_document_number: string;
  patient_first_name: string;
  patient_second_name?: string;
  patient_last_name: string;
  patient_second_last_name?: string;
  patient_birth_date?: string;
  patient_sex?: 'M' | 'F' | 'O';
  patient_phone?: string;
  patient_email?: string;

  // Aseguramiento
  payer_name: string;
  regime: 'contributivo' | 'subsidiado' | 'poliza_prepagada' | 'arl' | 'particular';
  affiliate_category?: string;
  agreement_name?: string;

  // Datos completos de la Orden Médica
  order_number: string;
  order_issued_date: string;
  order_valid_days: number;
  prescriber_name: string;
  prescriber_registry?: string;
  referring_ips?: string;
  diagnosis_cie10: string;
  diagnosis_description?: string;
  clinical_priority: 'routine' | 'priority' | 'emergency';
  cups_code: string;
  procedure_name: string;
  ordered_quantity: number;
  clinical_indication?: string;
  requires_informed_consent: boolean;
  informed_consent_signed: boolean;

  // Autorización y Copago
  authorization_number: string;
  authorization_issued_date?: string;
  authorization_valid_until?: string;
  authorized_branch?: string;
  copayment_amount?: number;

  // Resultado de Validación (Puerta de Salida)
  validation_status: ValidationVerdict;
  validation_score: number;
  validation_checks: MedicalOrderValidationCheck[];
  nexus_audit_code: string;
  reviewer_notes: string;
  validated_at: string | null;
}

export interface OutboundValidationEnvelope {
  schema_version: 'nexus.gateway.out.v1';
  generated_at: string;
  tenant_id: string;
  total_records: number;
  summary: {
    approved: number;
    observed: number;
    rejected_glosa_risk: number;
    pending: number;
  };
  results: Array<{
    external_record_id: string;
    source_platform: ExternalPlatformKey;
    scheduled_date: string;
    patient: {
      document_type: string;
      document_number: string;
      full_name: string;
    };
    payer: {
      name: string;
      regime: string;
    };
    medical_order: {
      order_number: string;
      issued_date: string;
      prescriber_name: string;
      diagnosis_cie10: string;
      cups_code: string;
      procedure_name: string;
      ordered_quantity: number;
    };
    authorization: {
      authorization_number: string | null;
      valid_until: string | null;
    };
    validation: {
      verdict: ValidationVerdict;
      score: number;
      nexus_audit_code: string;
      validated_at: string | null;
      reviewer_notes: string;
      checks: MedicalOrderValidationCheck[];
    };
  }>;
}

const LS_GATEWAY_INTAKES = 'tm_nexus_gateway_intakes_v1';

export const PLATFORM_LABELS: Record<ExternalPlatformKey, string> = {
  saludtools: 'Saludtools (API / Agenda)',
  sio_salud: 'SIO Salud HIS',
  servinte: 'Servinte Clinical',
  his_external: 'Otra Plataforma / JSON Webhook',
  manual_evaluator: 'Evaluador Nexus (Manual / Grupo)',
};

function offsetDateIso(daysFromToday: number): string {
  return new Date(Date.now() + daysFromToday * 86400000).toISOString().slice(0, 10);
}

export function fullNameOf(item: Pick<
  NexusPatientOrderIntake,
  'patient_first_name' | 'patient_second_name' | 'patient_last_name' | 'patient_second_last_name'
>): string {
  return [
    item.patient_first_name,
    item.patient_second_name,
    item.patient_last_name,
    item.patient_second_last_name,
  ]
    .filter(Boolean)
    .join(' ')
    .trim();
}

/**
 * Evalúa exhaustivamente los 7 puntos críticos de un paciente y su orden médica.
 */
export function evaluateMedicalOrderRecord(
  rec: Omit<
    NexusPatientOrderIntake,
    'validation_status' | 'validation_score' | 'validation_checks' | 'nexus_audit_code' | 'validated_at'
  > & {
    validation_status?: ValidationVerdict;
    nexus_audit_code?: string;
    validated_at?: string | null;
  },
): {
  checks: MedicalOrderValidationCheck[];
  score: number;
  suggestedVerdict: Exclude<ValidationVerdict, 'pending'>;
  auditCode: string;
} {
  const refDate = rec.scheduled_date || offsetDateIso(0);
  const isParticular = rec.regime === 'particular';
  const isEmergency = rec.clinical_priority === 'emergency';

  // 1. Identidad completa
  const identityOk = Boolean(
    rec.patient_document_type.trim() &&
      rec.patient_document_number.trim().length >= 5 &&
      rec.patient_first_name.trim() &&
      rec.patient_last_name.trim(),
  );

  // 2. Orden médica y vigencia
  let orderAgeDays = 0;
  if (rec.order_issued_date) {
    const diffMs = new Date(refDate).getTime() - new Date(rec.order_issued_date).getTime();
    orderAgeDays = Math.floor(diffMs / 86400000);
  }
  const maxOrderDays = rec.order_valid_days || 60;
  const hasOrderNum = Boolean(rec.order_number.trim());
  const orderNotExpired = !rec.order_issued_date || (orderAgeDays >= -2 && orderAgeDays <= maxOrderDays);
  const orderOk = isParticular || (hasOrderNum && orderNotExpired && Boolean(rec.prescriber_name.trim()));

  // 3. Pertinencia clínica (CIE-10 + CUPS + Cantidad)
  const cie10Valid = /^[A-Z][0-9]{2,3}[0-9A-Z]?$/i.test(rec.diagnosis_cie10.trim());
  const cupsValid = /^[0-9A-Z]{5,8}$/i.test(rec.cups_code.trim());
  const clinicalCoherenceOk =
    cupsValid && rec.ordered_quantity >= 1 && (isParticular || cie10Valid);

  // 4. Aseguramiento / EPS definida
  const payerOk = isParticular || Boolean(rec.payer_name.trim());

  // 5. Autorización institucional vigente
  const hasAuthNum = Boolean(rec.authorization_number.trim());
  const authNotExpired =
    !rec.authorization_valid_until || rec.authorization_valid_until >= refDate;
  const authOk = isParticular || isEmergency || (hasAuthNum && authNotExpired);

  // 6. Sede / direccionamiento contractual
  const branchMatchOk =
    isParticular ||
    !rec.authorized_branch ||
    !rec.branch_name ||
    rec.authorized_branch.toLowerCase().includes(rec.branch_name.toLowerCase()) ||
    rec.branch_name.toLowerCase().includes(rec.authorized_branch.toLowerCase());

  // 7. Requisitos especiales (Consentimiento informado cuando aplica)
  const consentOk = !rec.requires_informed_consent || rec.informed_consent_signed;

  const checks: MedicalOrderValidationCheck[] = [
    {
      code: 'PATIENT_IDENTITY',
      label: '1. Identificación demográfica del paciente',
      passed: identityOk,
      severity: identityOk ? 'ok' : 'critical',
      detail: identityOk
        ? `${rec.patient_document_type} ${rec.patient_document_number} · Nombre completo válido.`
        : 'Documento o nombres incompletos.',
    },
    {
      code: 'MEDICAL_ORDER_VALIDITY',
      label: '2. Orden médica completa y dentro de vigencia',
      passed: orderOk,
      severity: orderOk ? 'ok' : 'critical',
      detail: isParticular
        ? 'Modalidad particular: orden externa opcional.'
        : !hasOrderNum
        ? 'Falta el número de la orden médica remitida.'
        : !orderNotExpired
        ? `La orden tiene ${orderAgeDays} días de emitida (supera ventana de ${maxOrderDays} días).`
        : !rec.prescriber_name.trim()
        ? 'Falta nombre del profesional que emite la orden médica.'
        : `Orden ${rec.order_number} vigente (${orderAgeDays} días desde emisión) por ${rec.prescriber_name}.`,
    },
    {
      code: 'CLINICAL_CIE10_CUPS',
      label: '3. Coherencia de código CUPS, CIE-10 y cantidad',
      passed: clinicalCoherenceOk,
      severity: clinicalCoherenceOk ? 'ok' : 'warning',
      detail: clinicalCoherenceOk
        ? `CUPS [${rec.cups_code}] (${rec.ordered_quantity} und.) + CIE-10 [${rec.diagnosis_cie10 || 'Particular'}] válidos.`
        : `Verifica formato de CUPS (${rec.cups_code || 'vacío'}) y diagnóstico CIE-10 (${rec.diagnosis_cie10 || 'vacío'}).`,
    },
    {
      code: 'PAYER_ELIGIBILITY',
      label: '4. Entidad responsable de pago y régimen',
      passed: payerOk,
      severity: payerOk ? 'ok' : 'critical',
      detail: payerOk
        ? `${rec.payer_name || 'Particular'} · Régimen ${rec.regime}.`
        : 'No se especificó la EPS o entidad aseguradora.',
    },
    {
      code: 'AUTHORIZATION_ACTIVE',
      label: '5. Autorización institucional vigente para la fecha de cita',
      passed: authOk,
      severity: authOk ? 'ok' : 'critical',
      detail: isParticular
        ? 'Exento de autorización EPS por pago Particular.'
        : isEmergency && !hasAuthNum
        ? 'Atención por Urgencia: habilitada bajo excepción normativa con auditoría posterior.'
        : !hasAuthNum
        ? `Falta número de autorización de ${rec.payer_name} para la cita del ${refDate}.`
        : !authNotExpired
        ? `Riesgo de glosa: autorización ${rec.authorization_number} vence el ${rec.authorization_valid_until} (antes de la cita ${refDate}).`
        : `Autorización ${rec.authorization_number} vigente para la atención del ${refDate}.`,
    },
    {
      code: 'BRANCH_CONTRACT_MATCH',
      label: '6. Direccionamiento de sede / prestador autorizado',
      passed: branchMatchOk,
      severity: branchMatchOk ? 'ok' : 'warning',
      detail: branchMatchOk
        ? `Sede de atención (${rec.branch_name || 'Principal'}) concordante con la autorización.`
        : `La autorización direcciona a "${rec.authorized_branch}" pero la cita es en "${rec.branch_name}".`,
    },
    {
      code: 'SPECIAL_CONSENT_GATE',
      label: '7. Soportes adicionales / Consentimiento informado',
      passed: consentOk,
      severity: consentOk ? 'ok' : 'warning',
      detail: !rec.requires_informed_consent
        ? 'Procedimiento estándar no invasivo (no bloquea por consentimiento previo).'
        : consentOk
        ? 'Consentimiento informado especial registrado.'
        : 'Pendiente firma de consentimiento informado previo al examen.',
    },
  ];

  const passedCount = checks.filter(c => c.passed).length;
  const score = Math.round((passedCount / checks.length) * 100);
  const hasCriticalFailure = checks.some(c => !c.passed && c.severity === 'critical');

  let suggestedVerdict: Exclude<ValidationVerdict, 'pending'> = 'approved';
  if (hasCriticalFailure) {
    suggestedVerdict = !authNotExpired && hasAuthNum ? 'rejected_glosa_risk' : 'observed';
  } else if (passedCount < checks.length) {
    suggestedVerdict = 'observed';
  }

  const prefix =
    suggestedVerdict === 'approved'
      ? 'NX-OK'
      : suggestedVerdict === 'observed'
      ? 'NX-OBS'
      : 'NX-GLO';
  const auditCode = `${prefix}-${rec.patient_document_number.slice(-4)}-${Date.now().toString().slice(-4)}`;

  return { checks, score, suggestedVerdict, auditCode };
}

function seedSaludtoolsIntakes(tenantId: string): NexusPatientOrderIntake[] {
  const today = offsetDateIso(0);
  const tomorrow = offsetDateIso(1);
  const inThreeDays = offsetDateIso(3);
  const issuedRecent = offsetDateIso(-8);
  const issuedExpired = offsetDateIso(-75);
  const validFuture = offsetDateIso(25);
  const validPast = offsetDateIso(-2);

  const rawList: Array<
    Omit<
      NexusPatientOrderIntake,
      'validation_status' | 'validation_score' | 'validation_checks' | 'nexus_audit_code' | 'validated_at'
    >
  > = [
    {
      id: 'st-in-01',
      tenant_id: tenantId,
      source_platform: 'saludtools',
      external_record_id: 'ST-CITA-90411',
      scheduled_date: today,
      scheduled_time: '09:30',
      branch_name: 'Sede Principal',
      patient_document_type: 'CC',
      patient_document_number: '1085312904',
      patient_first_name: 'Laura',
      patient_second_name: 'Sofía',
      patient_last_name: 'Montenegro',
      patient_second_last_name: 'Paz',
      patient_birth_date: '1984-06-14',
      patient_sex: 'F',
      patient_phone: '+573154829100',
      payer_name: 'EPS Sanitas',
      regime: 'contributivo',
      affiliate_category: 'B',
      agreement_name: 'Convenio Cardiología Sanitas',
      order_number: 'ORD-ST-77120',
      order_issued_date: issuedRecent,
      order_valid_days: 60,
      prescriber_name: 'Dr. Andrés Villota',
      prescriber_registry: 'RM-19402',
      referring_ips: 'Centro Médico Sanitas Norte',
      diagnosis_cie10: 'I10X',
      diagnosis_description: 'Hipertensión esencial (primaria)',
      clinical_priority: 'routine',
      cups_code: '881202',
      procedure_name: 'Ecocardiograma Transtorácico Modo M, 2D y Doppler Color',
      ordered_quantity: 1,
      clinical_indication: 'Evaluación de hipertrofia ventricular izquierda y FEVI',
      requires_informed_consent: false,
      informed_consent_signed: true,
      authorization_number: 'AUT-SAN-2026-551902',
      authorization_issued_date: issuedRecent,
      authorization_valid_until: validFuture,
      authorized_branch: 'Sede Principal',
      copayment_amount: 19200,
      reviewer_notes: '',
    },
    {
      id: 'st-in-02',
      tenant_id: tenantId,
      source_platform: 'saludtools',
      external_record_id: 'ST-CITA-90418',
      scheduled_date: tomorrow,
      scheduled_time: '10:15',
      branch_name: 'Sede Principal',
      patient_document_type: 'CC',
      patient_document_number: '79641023',
      patient_first_name: 'Héctor',
      patient_last_name: 'Burbano',
      patient_second_last_name: 'Ortega',
      patient_birth_date: '1962-11-03',
      patient_sex: 'M',
      patient_phone: '+573108912233',
      payer_name: 'Nueva EPS',
      regime: 'contributivo',
      affiliate_category: 'A',
      agreement_name: 'Evento Nueva EPS',
      order_number: 'ORD-NEPS-30912',
      order_issued_date: issuedRecent,
      order_valid_days: 60,
      prescriber_name: 'Dra. Marcela Córdoba',
      prescriber_registry: 'RM-44810',
      referring_ips: 'IPS Primaria Nueva EPS',
      diagnosis_cie10: 'I489',
      diagnosis_description: 'Fibrilación y aleteo auricular',
      clinical_priority: 'priority',
      cups_code: '895001',
      procedure_name: 'Electrocardiografía Dinámica (Holter 24 horas)',
      ordered_quantity: 1,
      clinical_indication: 'Control de respuesta ventricular en FA paroxística',
      requires_informed_consent: false,
      informed_consent_signed: false,
      authorization_number: '',
      authorization_valid_until: '',
      authorized_branch: 'Sede Principal',
      copayment_amount: 4500,
      reviewer_notes: '',
    },
    {
      id: 'st-in-03',
      tenant_id: tenantId,
      source_platform: 'saludtools',
      external_record_id: 'ST-CITA-90435',
      scheduled_date: inThreeDays,
      scheduled_time: '14:00',
      branch_name: 'Sede Principal',
      patient_document_type: 'CC',
      patient_document_number: '52908411',
      patient_first_name: 'Rosa',
      patient_second_name: 'Elvira',
      patient_last_name: 'Chamorro',
      patient_birth_date: '1958-02-22',
      patient_sex: 'F',
      patient_phone: '+573167741029',
      payer_name: 'Emssanar EPS',
      regime: 'subsidiado',
      affiliate_category: 'Nivel 1',
      agreement_name: 'Red Subsidiado Emssanar',
      order_number: 'ORD-EMS-10094',
      order_issued_date: issuedExpired,
      order_valid_days: 60,
      prescriber_name: 'Dr. Camilo Narváez',
      diagnosis_cie10: 'I209',
      diagnosis_description: 'Angina de pecho no especificada',
      clinical_priority: 'priority',
      cups_code: '881205',
      procedure_name: 'Ecocardiograma de Estrés Farmacológico',
      ordered_quantity: 1,
      clinical_indication: 'Descartar isquemia inducible',
      requires_informed_consent: true,
      informed_consent_signed: false,
      authorization_number: 'AUT-EMS-2026-00981',
      authorization_valid_until: validPast,
      authorized_branch: 'Sede Norte',
      copayment_amount: 0,
      reviewer_notes: '',
    },
  ];

  return rawList.map(item => {
    const ev = evaluateMedicalOrderRecord(item);
    return {
      ...item,
      validation_status: 'pending',
      validation_score: ev.score,
      validation_checks: ev.checks,
      nexus_audit_code: ev.auditCode,
      validated_at: null,
    };
  });
}

export function loadGatewayIntakes(tenantId: string): NexusPatientOrderIntake[] {
  const key = `${LS_GATEWAY_INTAKES}_${tenantId}`;
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw) as NexusPatientOrderIntake[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
    const seeded = seedSaludtoolsIntakes(tenantId);
    localStorage.setItem(key, JSON.stringify(seeded));
    return seeded;
  } catch {
    return seedSaludtoolsIntakes(tenantId);
  }
}

export function saveGatewayIntakes(tenantId: string, list: NexusPatientOrderIntake[]): void {
  try {
    localStorage.setItem(`${LS_GATEWAY_INTAKES}_${tenantId}`, JSON.stringify(list));
  } catch {
    // Ignorar límites de almacenamiento
  }
}

export function buildSampleInboundJson(): string {
  const tomorrow = offsetDateIso(1);
  const issued = offsetDateIso(-5);
  const validUntil = offsetDateIso(28);
  const sample = {
    schema_version: 'nexus.gateway.in.v1',
    source_platform: 'saludtools',
    patients: [
      {
        external_record_id: `ST-CITA-${Math.floor(10000 + Math.random() * 89999)}`,
        scheduled_date: tomorrow,
        scheduled_time: '08:30',
        branch_name: 'Sede Principal',
        patient: {
          document_type: 'CC',
          document_number: '1085940211',
          first_name: 'Diana',
          second_name: 'Carolina',
          last_name: 'Revelo',
          second_last_name: 'Gómez',
          birth_date: '1990-09-18',
          sex: 'F',
          phone: '+573125550192',
        },
        payer: {
          name: 'EPS Sura',
          regime: 'poliza_prepagada',
          affiliate_category: 'Póliza Oro',
        },
        medical_order: {
          order_number: 'ORD-SUR-88219',
          issued_date: issued,
          valid_days: 60,
          prescriber_name: 'Dr. Felipe Bastidas',
          prescriber_registry: 'RM-77210',
          diagnosis_cie10: 'I499',
          diagnosis_description: 'Arritmia cardíaca no especificada',
          clinical_priority: 'routine',
          cups_code: '881202',
          procedure_name: 'Ecocardiograma Transtorácico Doppler Color',
          ordered_quantity: 1,
          clinical_indication: 'Palpitaciones en estudio',
          requires_informed_consent: false,
        },
        authorization: {
          authorization_number: 'AUT-SUR-2026-772901',
          valid_until: validUntil,
          authorized_branch: 'Sede Principal',
          copayment_amount: 0,
        },
      },
    ],
  };
  return JSON.stringify(sample, null, 2);
}

/**
 * Puerta de Entrada: procesa un JSON enviado por Saludtools u otra plataforma externa
 * e incorpora los pacientes en la bandeja para validación uno a uno.
 */
export function ingestInboundGatewayJson(
  tenantId: string,
  rawJsonText: string,
  fallbackPlatform: ExternalPlatformKey = 'saludtools',
): { imported: NexusPatientOrderIntake[]; error?: string } {
  try {
    const parsed = JSON.parse(rawJsonText) as Record<string, unknown>;
    const rawItems = Array.isArray(parsed)
      ? parsed
      : Array.isArray(parsed.patients)
      ? (parsed.patients as Record<string, unknown>[])
      : Array.isArray(parsed.items)
      ? (parsed.items as Record<string, unknown>[])
      : [parsed];

    const platform =
      (parsed.source_platform as ExternalPlatformKey | undefined) || fallbackPlatform;

    const imported: NexusPatientOrderIntake[] = rawItems.map((item, idx) => {
      const pat = (item.patient as Record<string, unknown> | undefined) ?? item;
      const pay = (item.payer as Record<string, unknown> | undefined) ?? item;
      const ord = (item.medical_order as Record<string, unknown> | undefined) ?? item;
      const aut = (item.authorization as Record<string, unknown> | undefined) ?? item;

      const draft = {
        id: `gw-in-${Date.now()}-${idx}`,
        tenant_id: tenantId,
        source_platform: platform,
        external_record_id: String(
          item.external_record_id || item.external_id || `EXT-${Date.now()}-${idx + 1}`,
        ),
        scheduled_date: String(item.scheduled_date || offsetDateIso(0)),
        scheduled_time: String(item.scheduled_time || '08:00'),
        branch_name: String(item.branch_name || 'Sede Principal'),
        patient_document_type: String(pat.document_type || 'CC').toUpperCase(),
        patient_document_number: String(pat.document_number || pat.document || '').trim(),
        patient_first_name: String(pat.first_name || 'Paciente').trim(),
        patient_second_name: pat.second_name ? String(pat.second_name).trim() : '',
        patient_last_name: String(pat.last_name || 'Remitido').trim(),
        patient_second_last_name: pat.second_last_name ? String(pat.second_last_name).trim() : '',
        patient_birth_date: pat.birth_date ? String(pat.birth_date) : undefined,
        patient_sex: (pat.sex as 'M' | 'F' | 'O' | undefined) || 'F',
        patient_phone: pat.phone ? String(pat.phone) : '',
        payer_name: String(pay.name || pay.payer_name || 'EPS Externa'),
        regime:
          (pay.regime as NexusPatientOrderIntake['regime'] | undefined) || 'contributivo',
        affiliate_category: pay.affiliate_category ? String(pay.affiliate_category) : '',
        order_number: String(ord.order_number || ''),
        order_issued_date: String(ord.issued_date || offsetDateIso(-3)),
        order_valid_days: Number(ord.valid_days || 60),
        prescriber_name: String(ord.prescriber_name || 'Médico Tratante'),
        prescriber_registry: ord.prescriber_registry ? String(ord.prescriber_registry) : '',
        diagnosis_cie10: String(ord.diagnosis_cie10 || 'I10X').toUpperCase(),
        diagnosis_description: ord.diagnosis_description ? String(ord.diagnosis_description) : '',
        clinical_priority:
          (ord.clinical_priority as NexusPatientOrderIntake['clinical_priority'] | undefined) ||
          'routine',
        cups_code: String(ord.cups_code || '881202'),
        procedure_name: String(ord.procedure_name || 'Procedimiento Médico Remitido'),
        ordered_quantity: Number(ord.ordered_quantity || 1),
        clinical_indication: ord.clinical_indication ? String(ord.clinical_indication) : '',
        requires_informed_consent: Boolean(ord.requires_informed_consent),
        informed_consent_signed: Boolean(ord.informed_consent_signed),
        authorization_number: String(aut.authorization_number || ''),
        authorization_valid_until: aut.valid_until ? String(aut.valid_until) : '',
        authorized_branch: aut.authorized_branch ? String(aut.authorized_branch) : 'Sede Principal',
        copayment_amount: Number(aut.copayment_amount || 0),
        reviewer_notes: '',
      };

      const ev = evaluateMedicalOrderRecord(draft);
      return {
        ...draft,
        validation_status: 'pending',
        validation_score: ev.score,
        validation_checks: ev.checks,
        nexus_audit_code: ev.auditCode,
        validated_at: null,
      };
    });

    const current = loadGatewayIntakes(tenantId);
    const extIds = new Set(imported.map(i => i.external_record_id));
    const merged = [
      ...imported,
      ...current.filter(c => !extIds.has(c.external_record_id)),
    ];
    saveGatewayIntakes(tenantId, merged);
    return { imported };
  } catch (err: unknown) {
    return {
      imported: [],
      error: err instanceof Error ? err.message : 'El texto ingresado no es un JSON válido.',
    };
  }
}

/**
 * Puerta de Salida: construye el JSON oficial de respuesta y resumen para entregar
 * de vuelta a Saludtools u otra plataforma externa.
 */
export function buildOutboundGatewayJson(
  tenantId: string,
  records: NexusPatientOrderIntake[],
): OutboundValidationEnvelope {
  return {
    schema_version: 'nexus.gateway.out.v1',
    generated_at: new Date().toISOString(),
    tenant_id: tenantId,
    total_records: records.length,
    summary: {
      approved: records.filter(r => r.validation_status === 'approved').length,
      observed: records.filter(r => r.validation_status === 'observed').length,
      rejected_glosa_risk: records.filter(r => r.validation_status === 'rejected_glosa_risk').length,
      pending: records.filter(r => r.validation_status === 'pending').length,
    },
    results: records.map(r => ({
      external_record_id: r.external_record_id,
      source_platform: r.source_platform,
      scheduled_date: r.scheduled_date,
      patient: {
        document_type: r.patient_document_type,
        document_number: r.patient_document_number,
        full_name: fullNameOf(r),
      },
      payer: {
        name: r.payer_name,
        regime: r.regime,
      },
      medical_order: {
        order_number: r.order_number,
        issued_date: r.order_issued_date,
        prescriber_name: r.prescriber_name,
        diagnosis_cie10: r.diagnosis_cie10,
        cups_code: r.cups_code,
        procedure_name: r.procedure_name,
        ordered_quantity: r.ordered_quantity,
      },
      authorization: {
        authorization_number: r.authorization_number || null,
        valid_until: r.authorization_valid_until || null,
      },
      validation: {
        verdict: r.validation_status,
        score: r.validation_score,
        nexus_audit_code: r.nexus_audit_code,
        validated_at: r.validated_at,
        reviewer_notes: r.reviewer_notes,
        checks: r.validation_checks,
      },
    })),
  };
}
