import { createInitialAppState } from '../data/initialData';
import type { AppState, Extinguisher, Floor, InspectionRecord } from '../types/extinguisher';
import {
  EXTINGUISHER_TYPES,
  formatDateBR,
  getExtinguisherOverallStatus,
  getStatusLabel,
} from './compliance';

const STORAGE_KEY = 'controle_extintores_predial_v2';

export function loadAppState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = createInitialAppState();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw) as AppState;
    if (
      !parsed ||
      !Array.isArray(parsed.floors) ||
      !Array.isArray(parsed.extinguishers) ||
      !Array.isArray(parsed.inspections) ||
      !parsed.config
    ) {
      return createInitialAppState();
    }
    return parsed;
  } catch {
    return createInitialAppState();
  }
}

export function saveAppState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors silently
  }
}

export function exportExtinguishersCSV(
  extinguishers: Extinguisher[],
  floors: Floor[],
  buildingName: string
): void {
  const floorMap = new Map(floors.map((f) => [f.id, f.name]));
  const headers = [
    'Codigo',
    'Andar',
    'Localizacao',
    'Tipo',
    'Classes_Fogo',
    'Capacidade',
    'Numero_Serie',
    'Selo_INMETRO',
    'Ano_Anel',
    'Ultima_Nivel_1',
    'Proxima_Nivel_1',
    'Ultima_Nivel_2_Anual',
    'Proxima_Nivel_2_Anual',
    'Ultimo_Nivel_3_Hidrostatico',
    'Proximo_Nivel_3_Hidrostatico',
    'Situacao',
  ];

  const escape = (val: string | number | undefined) => {
    const str = String(val ?? '');
    if (str.includes(';') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = extinguishers.map((ext) => {
    const meta = EXTINGUISHER_TYPES[ext.type];
    const status = getStatusLabel(getExtinguisherOverallStatus(ext));
    return [
      ext.code,
      floorMap.get(ext.floorId) ?? ext.floorId,
      ext.location,
      meta.name,
      meta.fireClasses,
      ext.capacity,
      ext.serialNumber,
      ext.inmetroSeal,
      ext.ringYear,
      formatDateBR(ext.lastLevel1Date),
      formatDateBR(ext.nextLevel1Date),
      formatDateBR(ext.lastLevel2Date),
      formatDateBR(ext.nextLevel2Date),
      formatDateBR(ext.lastLevel3Date),
      formatDateBR(ext.nextLevel3Date),
      status,
    ]
      .map(escape)
      .join(';');
  });

  const csvContent = '\uFEFF' + [headers.join(';'), ...rows].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const slug = buildingName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  link.href = url;
  link.download = `extintores-${slug || 'predio'}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportInspectionsCSV(inspections: InspectionRecord[]): void {
  const headers = [
    'Data',
    'Codigo_Extintor',
    'Andar',
    'Tipo',
    'Nivel_Inspecao',
    'Resultado',
    'Responsavel',
    'Empresa_Credenciada',
    'Selo_INMETRO',
    'Ano_Anel',
    'Observacoes',
  ];

  const escape = (val: string | number | undefined) => {
    const str = String(val ?? '');
    if (str.includes(';') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = inspections.map((insp) => {
    const meta = EXTINGUISHER_TYPES[insp.extinguisherType];
    const outcomeMap = {
      aprovado: 'Aprovado',
      ressalva: 'Aprovado com ressalva',
      reprovado: 'Reprovado',
    };
    return [
      formatDateBR(insp.date),
      insp.extinguisherCode,
      insp.floorName,
      meta.name,
      `Nível ${insp.level}`,
      outcomeMap[insp.outcome],
      insp.inspector,
      insp.company ?? '',
      insp.newInmetroSeal ?? '',
      insp.ringYear ?? '',
      insp.notes,
    ]
      .map(escape)
      .join(';');
  });

  const csvContent = '\uFEFF' + [headers.join(';'), ...rows].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'historico-inspecoes-extintores.csv';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
