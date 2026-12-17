export type ExtinguisherType =
  | 'AP'      // Água Pressurizada (Classe A)
  | 'PQS_BC'  // Pó Químico Seco BC (Classes B e C)
  | 'ABC'     // Pó Químico ABC (Classes A, B e C)
  | 'CO2'     // Dióxido de Carbono (Classes B e C)
  | 'EM'      // Espuma Mecânica (Classes A e B)
  | 'CLASSE_K'; // Agente Úmido / Cozinhas (Classe K)

export type InspectionLevel = 1 | 2 | 3;

export type InspectionOutcome = 'aprovado' | 'ressalva' | 'reprovado';

export type ComplianceStatus = 'em_dia' | 'atencao' | 'vencido' | 'reprovado';

export type Level1FrequencyDays = 30 | 90 | 180 | 365;

export interface Floor {
  id: string;
  name: string;
  order: number;
  code: string;
}

export interface Extinguisher {
  id: string;
  code: string;
  type: ExtinguisherType;
  capacity: string;
  floorId: string;
  location: string;
  serialNumber: string;
  inmetroSeal: string;
  ringYear: number;
  manufactureYear: number;
  manufactureDate?: string; // YYYY-MM-DD
  registeredLevel?: InspectionLevel;
  lastLevel1Date: string;
  nextLevel1Date: string;
  lastLevel2Date: string;
  nextLevel2Date: string;
  lastLevel3Date: string;
  nextLevel3Date: string;
  blockedOrDamaged?: boolean;
  notes?: string;
}

export interface InspectionChecklistItem {
  id: string;
  label: string;
  checked: boolean;
}

export interface InspectionRecord {
  id: string;
  extinguisherId: string;
  extinguisherCode: string;
  floorName: string;
  extinguisherType: ExtinguisherType;
  level: InspectionLevel;
  date: string;
  inspector: string;
  company?: string;
  newInmetroSeal?: string;
  ringYear?: number;
  outcome: InspectionOutcome;
  checklist: InspectionChecklistItem[];
  notes: string;
}

export interface BuildingConfig {
  buildingName: string;
  address: string;
  avcbNumber: string;
  avcbExpiration: string;
  level1FrequencyDays: Level1FrequencyDays;
}

export interface AppState {
  config: BuildingConfig;
  floors: Floor[];
  extinguishers: Extinguisher[];
  inspections: InspectionRecord[];
}
