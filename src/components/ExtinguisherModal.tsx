import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type {
  Extinguisher,
  ExtinguisherType,
  Floor,
  InspectionLevel,
  Level1FrequencyDays,
} from '../types/extinguisher';
import {
  EXTINGUISHER_TYPES,
  addDaysISO,
  addYearsISO,
  computeLevel3CycleFromManufacture,
  toISODate,
} from '../utils/compliance';

interface ExtinguisherModalProps {
  isOpen: boolean;
  editingExtinguisher: Extinguisher | null;
  defaultFloorId?: string;
  floors: Floor[];
  level1FrequencyDays: Level1FrequencyDays;
  onClose: () => void;
  onSave: (extinguisher: Extinguisher) => void;
}

const CAPACITY_OPTIONS = ['2 kg', '4 kg', '6 kg', '8 kg', '10 L', '12 kg', '20 kg', '50 kg'];

export const ExtinguisherModal: React.FC<ExtinguisherModalProps> = ({
  isOpen,
  editingExtinguisher,
  defaultFloorId,
  floors,
  level1FrequencyDays,
  onClose,
  onSave,
}) => {
  const sortedFloors = [...floors].sort((a, b) => b.order - a.order);
  const today = toISODate(new Date());
  const currentYear = new Date().getFullYear();

  const [code, setCode] = useState('');
  const [type, setType] = useState<ExtinguisherType>('ABC');
  const [capacity, setCapacity] = useState('6 kg');
  const [floorId, setFloorId] = useState(defaultFloorId || sortedFloors[0]?.id || '');
  const [location, setLocation] = useState('');
  const [serialNumber, setSerialNumber] = useState('');
  const [inmetroSeal, setInmetroSeal] = useState('');
  const [ringYear, setRingYear] = useState(currentYear);
  const [manufactureDate, setManufactureDate] = useState(today);
  const [registeredLevel, setRegisteredLevel] = useState<InspectionLevel>(2);
  const [levelExecutionDate, setLevelExecutionDate] = useState(today);

  const [lastLevel1Date, setLastLevel1Date] = useState(today);
  const [nextLevel1Date, setNextLevel1Date] = useState(
    addDaysISO(today, level1FrequencyDays)
  );
  const [lastLevel2Date, setLastLevel2Date] = useState(today);
  const [nextLevel2Date, setNextLevel2Date] = useState(addYearsISO(today, 1));
  const [lastLevel3Date, setLastLevel3Date] = useState(today);
  const [nextLevel3Date, setNextLevel3Date] = useState(addYearsISO(today, 5));
  const [blockedOrDamaged, setBlockedOrDamaged] = useState(false);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  const applySchedule = (
    level: InspectionLevel,
    execDate: string,
    mfgDate: string
  ) => {
    const cycle3 = computeLevel3CycleFromManufacture(mfgDate);

    if (level === 1) {
      setLastLevel1Date(execDate);
      setNextLevel1Date(addDaysISO(execDate, level1FrequencyDays));
      setLastLevel3Date(cycle3.lastCycleDate);
      setNextLevel3Date(cycle3.nextCycleDate);
    } else if (level === 2) {
      // Nível 2 é anual (+1 ano) e também valida a inspeção visual (Nível 1)
      setLastLevel1Date(execDate);
      setNextLevel1Date(addDaysISO(execDate, level1FrequencyDays));
      setLastLevel2Date(execDate);
      setNextLevel2Date(addYearsISO(execDate, 1));
      setLastLevel3Date(cycle3.lastCycleDate);
      setNextLevel3Date(cycle3.nextCycleDate);
    } else {
      // Nível 3: Teste hidrostático (5 em 5 anos) + recarga anual (Nível 2) + visual (Nível 1)
      setLastLevel1Date(execDate);
      setNextLevel1Date(addDaysISO(execDate, level1FrequencyDays));
      setLastLevel2Date(execDate);
      setNextLevel2Date(addYearsISO(execDate, 1));
      setLastLevel3Date(execDate);
      setNextLevel3Date(addYearsISO(execDate, 5));
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (editingExtinguisher) {
      const mfgDate =
        editingExtinguisher.manufactureDate ||
        `${editingExtinguisher.manufactureYear || currentYear}-01-15`;
      setCode(editingExtinguisher.code);
      setType(editingExtinguisher.type);
      setCapacity(editingExtinguisher.capacity);
      setFloorId(editingExtinguisher.floorId);
      setLocation(editingExtinguisher.location);
      setSerialNumber(editingExtinguisher.serialNumber);
      setInmetroSeal(editingExtinguisher.inmetroSeal);
      setRingYear(editingExtinguisher.ringYear);
      setManufactureDate(mfgDate);
      setRegisteredLevel(editingExtinguisher.registeredLevel ?? 2);
      setLevelExecutionDate(editingExtinguisher.lastLevel2Date || today);
      setLastLevel1Date(editingExtinguisher.lastLevel1Date);
      setNextLevel1Date(editingExtinguisher.nextLevel1Date);
      setLastLevel2Date(editingExtinguisher.lastLevel2Date);
      setNextLevel2Date(editingExtinguisher.nextLevel2Date);
      setLastLevel3Date(editingExtinguisher.lastLevel3Date);
      setNextLevel3Date(editingExtinguisher.nextLevel3Date);
      setBlockedOrDamaged(Boolean(editingExtinguisher.blockedOrDamaged));
      setNotes(editingExtinguisher.notes ?? '');
    } else {
      const targetFloorId = defaultFloorId || sortedFloors[0]?.id || '';
      const floorCode = floors.find((f) => f.id === targetFloorId)?.code ?? '01';
      setCode(`EXT-${floorCode}-`);
      setType('ABC');
      setCapacity('6 kg');
      setFloorId(targetFloorId);
      setLocation('');
      setSerialNumber('');
      setInmetroSeal('');
      setRingYear(currentYear);
      setManufactureDate(today);
      setRegisteredLevel(2);
      setLevelExecutionDate(today);
      setLastLevel1Date(today);
      setNextLevel1Date(addDaysISO(today, level1FrequencyDays));
      setLastLevel2Date(today);
      setNextLevel2Date(addYearsISO(today, 1));
      setLastLevel3Date(today);
      setNextLevel3Date(addYearsISO(today, 5));
      setBlockedOrDamaged(false);
      setNotes('');
    }
  }, [isOpen, editingExtinguisher, defaultFloorId]);

  if (!isOpen) return null;

  const cyclePreview = computeLevel3CycleFromManufacture(manufactureDate);
  const derivedMfgYear =
    Number(manufactureDate.split('-')[0]) || currentYear;

  const handleManufactureDateChange = (newMfgDate: string) => {
    setManufactureDate(newMfgDate);
    if (newMfgDate && /^\d{4}-\d{2}-\d{2}$/.test(newMfgDate)) {
      const cycle3 = computeLevel3CycleFromManufacture(newMfgDate);
      if (registeredLevel !== 3) {
        setLastLevel3Date(cycle3.lastCycleDate);
        setNextLevel3Date(cycle3.nextCycleDate);
      }
    }
  };

  const handleSelectRegisteredLevel = (lvl: InspectionLevel) => {
    setRegisteredLevel(lvl);
    applySchedule(lvl, levelExecutionDate, manufactureDate);
  };

  const handleLevelExecutionDateChange = (newDate: string) => {
    setLevelExecutionDate(newDate);
    if (newDate && /^\d{4}-\d{2}-\d{2}$/.test(newDate)) {
      applySchedule(registeredLevel, newDate, manufactureDate);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !floorId || !location.trim()) {
      setError('Preencha o código de identificação, o andar e a localização exata.');
      return;
    }

    onSave({
      id: editingExtinguisher ? editingExtinguisher.id : `ext-${Date.now()}`,
      code: code.trim().toUpperCase(),
      type,
      capacity,
      floorId,
      location: location.trim(),
      serialNumber: serialNumber.trim() || 'Não informado',
      inmetroSeal: inmetroSeal.trim() || 'Pendente',
      ringYear: Number(ringYear) || currentYear,
      manufactureYear: derivedMfgYear,
      manufactureDate,
      registeredLevel,
      lastLevel1Date,
      nextLevel1Date,
      lastLevel2Date,
      nextLevel2Date,
      lastLevel3Date,
      nextLevel3Date,
      blockedOrDamaged,
      notes: notes.trim(),
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ext-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-lg w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 id="ext-modal-title" className="text-base font-semibold text-slate-900">
              {editingExtinguisher
                ? `Editar Extintor ${editingExtinguisher.code}`
                : 'Cadastrar Novo Extintor'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Identifique andar, tipo, data de fabricação e o nível realizado (1, 2 anual ou 3 de 5 em 5 anos)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela"
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5">
          {error && (
            <div className="p-3 text-xs font-medium text-red-800 bg-red-50 border border-red-200 rounded-md">
              {error}
            </div>
          )}

          {/* Identification and Floor */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Código / Etiqueta *
              </label>
              <input
                type="text"
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Ex: EXT-02-01"
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md focus:outline-none focus:border-red-700"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Andar / Pavimento *
              </label>
              <select
                required
                value={floorId}
                onChange={(e) => setFloorId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:border-red-700"
              >
                {sortedFloors.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name} ({f.code})
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Localização Exata no Andar *
              </label>
              <input
                type="text"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Ex: Hall dos Elevadores, Próximo à Escada Leste, Quadro Elétrico"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-red-700"
              />
            </div>
          </div>

          {/* Type and Specs */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Tipo de Agente Extintor *
              </label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as ExtinguisherType)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:border-red-700"
              >
                {(Object.keys(EXTINGUISHER_TYPES) as ExtinguisherType[]).map((key) => {
                  const meta = EXTINGUISHER_TYPES[key];
                  return (
                    <option key={key} value={key}>
                      {meta.shortLabel} — {meta.name} ({meta.fireClasses})
                    </option>
                  );
                })}
              </select>
              <p className="text-[11px] text-slate-500 mt-1">
                Indicação: {EXTINGUISHER_TYPES[type].recommendedUse}
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Capacidade *
              </label>
              <select
                value={capacity}
                onChange={(e) => setCapacity(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:border-red-700"
              >
                {CAPACITY_OPTIONS.map((cap) => (
                  <option key={cap} value={cap}>
                    {cap}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nº de Série do Cilindro
              </label>
              <input
                type="text"
                value={serialNumber}
                onChange={(e) => setSerialNumber(e.target.value)}
                placeholder="Ex: BR-901211"
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md focus:outline-none focus:border-red-700"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Selo INMETRO
              </label>
              <input
                type="text"
                value={inmetroSeal}
                onChange={(e) => setInmetroSeal(e.target.value)}
                placeholder="Ex: INM-912044"
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md focus:outline-none focus:border-red-700"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Ano Anel
                </label>
                <input
                  type="number"
                  value={ringYear}
                  onChange={(e) => setRingYear(Number(e.target.value))}
                  className="w-full px-2.5 py-2 text-sm font-mono border border-slate-300 rounded-md focus:outline-none focus:border-red-700"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Data Fabricação *
                </label>
                <input
                  type="date"
                  required
                  value={manufactureDate}
                  onChange={(e) => handleManufactureDateChange(e.target.value)}
                  className="w-full px-2 py-2 text-xs font-mono border border-slate-300 rounded-md focus:outline-none focus:border-red-700"
                />
              </div>
            </div>
          </div>

          {/* Identify Inspection Level on Registration */}
          <div className="pt-3 border-t border-slate-100 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-semibold text-slate-900">
                  Qual nível de manutenção/inspeção foi realizado?
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Nível 2 vence todo ano (+1 ano). Nível 3 vence de 5 em 5 anos pela data de fabricação ({cyclePreview.milestoneYears.join(' · ')}).
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {(
                [
                  {
                    lvl: 1 as InspectionLevel,
                    title: 'Nível 1',
                    subtitle: 'Inspeção Visual no local',
                  },
                  {
                    lvl: 2 as InspectionLevel,
                    title: 'Nível 2',
                    subtitle: 'Recarga / Manutenção Anual',
                  },
                  {
                    lvl: 3 as InspectionLevel,
                    title: 'Nível 3',
                    subtitle: 'Teste Hidrostático (5 anos)',
                  },
                ]
              ).map((item) => {
                const active = registeredLevel === item.lvl;
                return (
                  <button
                    key={item.lvl}
                    type="button"
                    onClick={() => handleSelectRegisteredLevel(item.lvl)}
                    className={`p-3 text-left rounded-md border transition-colors ${
                      active
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-800 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <div className="text-xs font-mono font-semibold">{item.title}</div>
                    <div
                      className={`text-[11px] mt-0.5 ${
                        active ? 'text-slate-300' : 'text-slate-500'
                      }`}
                    >
                      {item.subtitle}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center bg-slate-50 px-3.5 py-2.5 rounded-md border border-slate-200">
              <div className="text-xs text-slate-700">
                Data em que foi feito o <span className="font-semibold">Nível {registeredLevel}</span>:
              </div>
              <input
                type="date"
                value={levelExecutionDate}
                onChange={(e) => handleLevelExecutionDateChange(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded focus:outline-none focus:border-red-700"
              />
            </div>

            {/* 3 Inspection Levels Dates */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-slate-50 p-3.5 rounded-md border border-slate-200">
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-800">Nível 1 · Visual</div>
                <div>
                  <label className="block text-[11px] text-slate-500">Última inspeção</label>
                  <input
                    type="date"
                    value={lastLevel1Date}
                    onChange={(e) => {
                      const val = e.target.value;
                      setLastLevel1Date(val);
                      if (val) setNextLevel1Date(addDaysISO(val, level1FrequencyDays));
                    }}
                    className="w-full mt-0.5 px-2 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500">Próximo vencimento</label>
                  <input
                    type="date"
                    value={nextLevel1Date}
                    onChange={(e) => setNextLevel1Date(e.target.value)}
                    className="w-full mt-0.5 px-2 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-800">
                  Nível 2 · Recarga Anual
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500">Última recarga</label>
                  <input
                    type="date"
                    value={lastLevel2Date}
                    onChange={(e) => {
                      const val = e.target.value;
                      setLastLevel2Date(val);
                      if (val) setNextLevel2Date(addYearsISO(val, 1));
                    }}
                    className="w-full mt-0.5 px-2 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500">Próximo vencimento</label>
                  <input
                    type="date"
                    value={nextLevel2Date}
                    onChange={(e) => setNextLevel2Date(e.target.value)}
                    className="w-full mt-0.5 px-2 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-800">
                  Nível 3 · Hidrostático (5a)
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500">
                    Base / último teste
                  </label>
                  <input
                    type="date"
                    value={lastLevel3Date}
                    onChange={(e) => {
                      const val = e.target.value;
                      setLastLevel3Date(val);
                      if (val) setNextLevel3Date(addYearsISO(val, 5));
                    }}
                    className="w-full mt-0.5 px-2 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500">
                    Próximo vencimento (5 em 5a)
                  </label>
                  <input
                    type="date"
                    value={nextLevel3Date}
                    onChange={(e) => setNextLevel3Date(e.target.value)}
                    className="w-full mt-0.5 px-2 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              id="blocked-check"
              type="checkbox"
              checked={blockedOrDamaged}
              onChange={(e) => setBlockedOrDamaged(e.target.checked)}
              className="rounded border-slate-300 text-red-700 focus:ring-red-700"
            />
            <label htmlFor="blocked-check" className="text-xs text-slate-700">
              Marcar equipamento como interditado / necessitando manutenção urgente
            </label>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Observações
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Detalhes adicionais sobre suporte, sinalização ou histórico..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-red-700"
            />
          </div>

          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-medium text-white bg-red-700 hover:bg-red-800 rounded-md transition-colors"
            >
              {editingExtinguisher ? 'Salvar Alterações' : 'Cadastrar Extintor'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
