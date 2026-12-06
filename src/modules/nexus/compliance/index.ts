import { NEXUS_18_ENGINES } from '../core/engineRegistry';

export const NEXUS_COMPLIANCE_ENGINE = NEXUS_18_ENGINES.find(e => e.slug === 'compliance')!;
export const NEXUS_COMPLIANCE_FRAMEWORKS = [
  'Ley 1581 de 2012 (Protección de Datos Personales y Sensibles en Salud)',
  'Resolución 2335 de 2023 (Procedimientos y Soportes de Autorización / Relación IPS-Pagadores)',
  'Resolución 2275 de 2023 (Soportes RIPS y Validación Transaccional)',
] as const;
