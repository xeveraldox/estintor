import type {
  ComplianceStatus,
  Extinguisher,
  ExtinguisherType,
  InspectionLevel,
} from '../types/extinguisher';

export interface ExtinguisherTypeMeta {
  code: ExtinguisherType;
  shortLabel: string;
  name: string;
  fireClasses: string;
  recommendedUse: string;
  accentText: string;
  accentBg: string;
  accentBorder: string;
}

export const EXTINGUISHER_TYPES: Record<ExtinguisherType, ExtinguisherTypeMeta> = {
  AP: {
    code: 'AP',
    shortLabel: 'AP',
    name: 'Água Pressurizada',
    fireClasses: 'Classe A',
    recommendedUse: 'Papel, madeira, tecidos e resíduos sólidos',
    accentText: 'text-sky-800',
    accentBg: 'bg-sky-50',
    accentBorder: 'border-sky-200',
  },
  PQS_BC: {
    code: 'PQS_BC',
    shortLabel: 'PQS BC',
    name: 'Pó Químico Seco BC',
    fireClasses: 'Classes B e C',
    recommendedUse: 'Líquidos inflamáveis e equipamentos energizados',
    accentText: 'text-amber-800',
    accentBg: 'bg-amber-50',
    accentBorder: 'border-amber-200',
  },
  ABC: {
    code: 'ABC',
    shortLabel: 'ABC',
    name: 'Pó Químico ABC',
    fireClasses: 'Classes A, B e C',
    recommendedUse: 'Multipropósito: sólidos, inflamáveis e elétricos',
    accentText: 'text-indigo-800',
    accentBg: 'bg-indigo-50',
    accentBorder: 'border-indigo-200',
  },
  CO2: {
    code: 'CO2',
    shortLabel: 'CO₂',
    name: 'Dióxido de Carbono',
    fireClasses: 'Classes B e C',
    recommendedUse: 'Quadros elétricos, servidores e salas técnicas',
    accentText: 'text-slate-800',
    accentBg: 'bg-slate-100',
    accentBorder: 'border-slate-300',
  },
  EM: {
    code: 'EM',
    shortLabel: 'Espuma',
    name: 'Espuma Mecânica',
    fireClasses: 'Classes A e B',
    recommendedUse: 'Garagens, combustíveis e materiais sólidos',
    accentText: 'text-teal-800',
    accentBg: 'bg-teal-50',
    accentBorder: 'border-teal-200',
  },
  CLASSE_K: {
    code: 'CLASSE_K',
    shortLabel: 'Classe K',
    name: 'Agente Úmido (Classe K)',
    fireClasses: 'Classe K',
    recommendedUse: 'Cozinhas industriais, óleos e gorduras',
    accentText: 'text-rose-800',
    accentBg: 'bg-rose-50',
    accentBorder: 'border-rose-200',
  },
};

export interface InspectionLevelMeta {
  level: InspectionLevel;
  title: string;
  subtitle: string;
  frequencyLabel: string;
  description: string;
  defaultChecklist: string[];
}

export const INSPECTION_LEVELS: Record<InspectionLevel, InspectionLevelMeta> = {
  1: {
    level: 1,
    title: 'Nível 1 — Inspeção Visual',
    subtitle: 'Verificação periódica no local sem remoção do cilindro',
    frequencyLabel: 'Mensal / Local',
    description:
      'Confere desobstrução, sinalização, lacre intacto, ponteiro do manômetro na faixa verde, mangueira e integridade externa.',
    defaultChecklist: [
      'Acesso desobstruído e suporte de parede/piso firme',
      'Sinalização de parede e piso visível e íntegra',
      'Lacre de inviolabilidade intacto',
      'Ponteiro do manômetro na faixa verde de operação (ou pesagem CO₂)',
      'Mangueira, difusor e válvula sem rachaduras ou obstruções',
      'Rótulo de instruções e quadro de inspeção legíveis',
    ],
  },
  2: {
    level: 2,
    title: 'Nível 2 — Manutenção e Recarga Anual',
    subtitle: 'Manutenção preventiva completa com troca do anel anual',
    frequencyLabel: 'Anual (12 meses)',
    description:
      'Desmontagem completa em oficina credenciada, limpeza interna, recarga do agente extintor, troca do anel de identificação e novo lacre INMETRO.',
    defaultChecklist: [
      'Desmontagem completa e inspeção visual interna do cilindro',
      'Limpeza e verificação de válvula, roscas e tubo sifão',
      'Substituição ou recarga integral do agente extintor',
      'Troca do anel plástico de identificação anual (INMETRO)',
      'Repressurização e ensaio de estanqueidade da válvula',
      'Aplicação de novo lacre e selo de conformidade INMETRO',
    ],
  },
  3: {
    level: 3,
    title: 'Nível 3 — Teste Hidrostático',
    subtitle: 'Ensaio estrutural de alta pressão do recipiente e mangueira',
    frequencyLabel: 'A cada 5 anos',
    description:
      'Desmontagem total, remoção da pintura antiga, ensaio hidrostático sob pressão para comprovar integridade do casco, repintura e recarga.',
    defaultChecklist: [
      'Remoção completa da pintura e inspeção de corrosão no casco',
      'Ensaio hidrostático do cilindro aprovado sem deformação permanente',
      'Ensaio hidrostático da mangueira e conjunto de descarga',
      'Tratamento anticorrosivo e repintura em vermelho segurança',
      'Punção/gravação do ano do ensaio hidrostático no cilindro',
      'Recarga completa, anel anual e novo selo INMETRO',
    ],
  },
};

export function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysISO(baseISO: string, days: number): string {
  const [y, m, d] = baseISO.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return toISODate(dt);
}

export function addYearsISO(baseISO: string, years: number): string {
  const [y, m, d] = baseISO.split('-').map(Number);
  const dt = new Date(y + years, m - 1, d);
  return toISODate(dt);
}

export function computeLevel3CycleFromManufacture(
  manufactureDateISO: string,
  referenceDate: Date = new Date()
): {
  lastCycleDate: string;
  nextCycleDate: string;
  milestoneYears: number[];
} {
  if (!manufactureDateISO || !/^\d{4}-\d{2}-\d{2}$/.test(manufactureDateISO)) {
    const todayISO = toISODate(referenceDate);
    return {
      lastCycleDate: todayISO,
      nextCycleDate: addYearsISO(todayISO, 5),
      milestoneYears: [referenceDate.getFullYear() + 5],
    };
  }

  const todayISO = toISODate(referenceDate);
  const [mfgYear] = manufactureDateISO.split('-').map(Number);

  // Step forward in 5-year increments from manufacture date until finding the upcoming 5-year due date
  let lastCycle = manufactureDateISO;
  let nextCycle = addYearsISO(manufactureDateISO, 5);
  let k = 1;

  while (nextCycle <= todayISO && k < 10) {
    lastCycle = nextCycle;
    k += 1;
    nextCycle = addYearsISO(manufactureDateISO, k * 5);
  }

  return {
    lastCycleDate: lastCycle,
    nextCycleDate: nextCycle,
    milestoneYears: [mfgYear + 5, mfgYear + 10, mfgYear + 15],
  };
}

export function formatDateBR(isoDate: string): string {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return '—';
  const [y, m, d] = isoDate.split('-');
  return `${d}/${m}/${y}`;
}

export function daysUntil(isoDate: string, referenceDate: Date = new Date()): number {
  const [y, m, d] = isoDate.split('-').map(Number);
  const target = new Date(y, m - 1, d);
  const today = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );
  return Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export function getDateStatus(
  dueDateISO: string,
  warningDays = 30
): 'em_dia' | 'atencao' | 'vencido' {
  const diff = daysUntil(dueDateISO);
  if (diff < 0) return 'vencido';
  if (diff <= warningDays) return 'atencao';
  return 'em_dia';
}

export function getExtinguisherOverallStatus(ext: Extinguisher): ComplianceStatus {
  if (ext.blockedOrDamaged) return 'reprovado';

  const s1 = getDateStatus(ext.nextLevel1Date, 7);
  const s2 = getDateStatus(ext.nextLevel2Date, 30);
  const s3 = getDateStatus(ext.nextLevel3Date, 60);

  if (s1 === 'vencido' || s2 === 'vencido' || s3 === 'vencido') {
    return 'vencido';
  }
  if (s1 === 'atencao' || s2 === 'atencao' || s3 === 'atencao') {
    return 'atencao';
  }
  return 'em_dia';
}

export function getStatusLabel(status: ComplianceStatus): string {
  switch (status) {
    case 'em_dia':
      return 'Em dia';
    case 'atencao':
      return 'Vence em breve';
    case 'vencido':
      return 'Vencido';
    case 'reprovado':
      return 'Ação urgente';
  }
}

export function getStatusTextClass(status: ComplianceStatus): string {
  switch (status) {
    case 'em_dia':
      return 'text-emerald-700';
    case 'atencao':
      return 'text-amber-700';
    case 'vencido':
    case 'reprovado':
      return 'text-red-700';
  }
}

export function formatRelativeDue(dueDateISO: string): string {
  const diff = daysUntil(dueDateISO);
  if (diff < -1) return `Atrasado há ${Math.abs(diff)} dias`;
  if (diff === -1) return 'Venceu ontem';
  if (diff === 0) return 'Vence hoje';
  if (diff === 1) return 'Vence amanhã';
  if (diff <= 30) return `Em ${diff} dias`;
  const months = Math.round(diff / 30);
  return `Em ${months} ${months === 1 ? 'mês' : 'meses'}`;
}
