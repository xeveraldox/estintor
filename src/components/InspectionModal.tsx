import React, { useEffect, useState } from 'react';
import { CheckSquare, X } from 'lucide-react';
import type {
  Extinguisher,
  Floor,
  InspectionChecklistItem,
  InspectionLevel,
  InspectionOutcome,
  InspectionRecord,
} from '../types/extinguisher';
import {
  EXTINGUISHER_TYPES,
  INSPECTION_LEVELS,
  toISODate,
} from '../utils/compliance';

interface InspectionModalProps {
  isOpen: boolean;
  extinguisher: Extinguisher | null;
  extinguishers: Extinguisher[];
  floors: Floor[];
  initialLevel?: InspectionLevel;
  onClose: () => void;
  onSubmit: (record: InspectionRecord) => void;
}

export const InspectionModal: React.FC<InspectionModalProps> = ({
  isOpen,
  extinguisher,
  extinguishers,
  floors,
  initialLevel = 1,
  onClose,
  onSubmit,
}) => {
  const floorMap = new Map(floors.map((f) => [f.id, f.name]));
  const today = toISODate(new Date());
  const currentYear = new Date().getFullYear();

  const [selectedExtId, setSelectedExtId] = useState('');
  const [level, setLevel] = useState<InspectionLevel>(initialLevel);
  const [date, setDate] = useState(today);
  const [inspector, setInspector] = useState('');
  const [company, setCompany] = useState('');
  const [newInmetroSeal, setNewInmetroSeal] = useState('');
  const [ringYear, setRingYear] = useState(currentYear);
  const [outcome, setOutcome] = useState<InspectionOutcome>('aprovado');
  const [checklist, setChecklist] = useState<InspectionChecklistItem[]>([]);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  const buildChecklistForLevel = (lvl: InspectionLevel): InspectionChecklistItem[] => {
    return INSPECTION_LEVELS[lvl].defaultChecklist.map((label, idx) => ({
      id: `chk-${lvl}-${idx}`,
      label,
      checked: true,
    }));
  };

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    const targetExt = extinguisher ?? extinguishers[0] ?? null;
    setSelectedExtId(targetExt?.id ?? '');
    setLevel(initialLevel);
    setDate(today);
    setInspector('');
    setCompany('');
    setNewInmetroSeal(targetExt?.inmetroSeal ?? '');
    setRingYear(currentYear);
    setOutcome('aprovado');
    setChecklist(buildChecklistForLevel(initialLevel));
    setNotes('');
  }, [isOpen, extinguisher, initialLevel]);

  if (!isOpen) return null;

  const activeExt = extinguishers.find((e) => e.id === selectedExtId) ?? null;
  const levelMeta = INSPECTION_LEVELS[level];

  const handleLevelChange = (newLevel: InspectionLevel) => {
    setLevel(newLevel);
    setChecklist(buildChecklistForLevel(newLevel));
  };

  const handleToggleItem = (id: string) => {
    setChecklist((prev) =>
      prev.map((item) => (item.id === id ? { ...item, checked: !item.checked } : item))
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeExt) {
      setError('Selecione um extintor para registrar a inspeção.');
      return;
    }
    if (!inspector.trim()) {
      setError('Informe o nome do responsável pela inspeção.');
      return;
    }
    if ((level === 2 || level === 3) && !company.trim()) {
      setError('Para Nível 2 ou Nível 3, informe a empresa credenciada executora.');
      return;
    }

    const record: InspectionRecord = {
      id: `insp-${Date.now()}`,
      extinguisherId: activeExt.id,
      extinguisherCode: activeExt.code,
      floorName: floorMap.get(activeExt.floorId) ?? 'Andar não definido',
      extinguisherType: activeExt.type,
      level,
      date,
      inspector: inspector.trim(),
      company: company.trim() || undefined,
      newInmetroSeal: level >= 2 ? newInmetroSeal.trim() || activeExt.inmetroSeal : undefined,
      ringYear: level >= 2 ? Number(ringYear) || currentYear : undefined,
      outcome,
      checklist,
      notes: notes.trim(),
    };

    onSubmit(record);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="insp-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-lg w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 id="insp-modal-title" className="text-base font-semibold text-slate-900">
              Registrar Inspeção de Extintor
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Selecione o nível de manutenção (1, 2 ou 3) e preencha o checklist técnico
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

          {/* Extinguisher Selector */}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Extintor Inspecionado *
            </label>
            <select
              value={selectedExtId}
              onChange={(e) => {
                setSelectedExtId(e.target.value);
                const found = extinguishers.find((item) => item.id === e.target.value);
                if (found) setNewInmetroSeal(found.inmetroSeal);
              }}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:border-red-700"
            >
              {extinguishers.map((ext) => {
                const fName = floorMap.get(ext.floorId) ?? '';
                const tLabel = EXTINGUISHER_TYPES[ext.type].shortLabel;
                return (
                  <option key={ext.id} value={ext.id}>
                    {ext.code} — {fName} · {ext.location} ({tLabel} {ext.capacity})
                  </option>
                );
              })}
            </select>
          </div>

          {/* 3-Level Selector */}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-2">
              Nível de Inspeção / Manutenção *
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {([1, 2, 3] as InspectionLevel[]).map((lvl) => {
                const meta = INSPECTION_LEVELS[lvl];
                const isSelected = level === lvl;
                return (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => handleLevelChange(lvl)}
                    className={`p-3 text-left rounded-md border transition-colors ${
                      isSelected
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-800 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <div className="text-xs font-mono font-semibold">Nível {lvl}</div>
                    <div
                      className={`text-xs font-medium mt-0.5 ${
                        isSelected ? 'text-slate-100' : 'text-slate-900'
                      }`}
                    >
                      {lvl === 1
                        ? 'Inspeção Visual'
                        : lvl === 2
                          ? 'Recarga Anual'
                          : 'Teste Hidrostático'}
                    </div>
                    <div
                      className={`text-[11px] mt-1 ${
                        isSelected ? 'text-slate-300' : 'text-slate-500'
                      }`}
                    >
                      {meta.frequencyLabel}
                    </div>
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-slate-600 mt-2">{levelMeta.description}</p>
          </div>

          {/* Checklist */}
          <div className="bg-slate-50 border border-slate-200 rounded-md p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-900">
                Checklist — Nível {level}
              </span>
              <button
                type="button"
                onClick={() =>
                  setChecklist((prev) => prev.map((item) => ({ ...item, checked: true })))
                }
                className="inline-flex items-center gap-1 text-xs font-medium text-red-700 hover:text-red-800"
              >
                <CheckSquare className="w-3.5 h-3.5" />
                Marcar todos
              </button>
            </div>
            <div className="space-y-2">
              {checklist.map((item) => (
                <label
                  key={item.id}
                  className="flex items-start gap-2.5 text-xs text-slate-800 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={item.checked}
                    onChange={() => handleToggleItem(item.id)}
                    className="mt-0.5 rounded border-slate-300 text-red-700 focus:ring-red-700"
                  />
                  <span>{item.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Inspector, Date, Company & Seal */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Data da Inspeção *
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md focus:outline-none focus:border-red-700"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Resultado *
              </label>
              <select
                value={outcome}
                onChange={(e) => setOutcome(e.target.value as InspectionOutcome)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:border-red-700"
              >
                <option value="aprovado">Aprovado (Renova vencimento)</option>
                <option value="ressalva">Aprovado com ressalva</option>
                <option value="reprovado">Reprovado (Requer manutenção urgente)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Responsável / Brigadista / Técnico *
              </label>
              <input
                type="text"
                required
                value={inspector}
                onChange={(e) => setInspector(e.target.value)}
                placeholder="Ex: Carlos Eduardo"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-red-700"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Empresa Credenciada {level >= 2 ? '*' : '(Opcional)'}
              </label>
              <input
                type="text"
                required={level >= 2}
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="Ex: Chama Segura Extintores Ltda."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-red-700"
              />
            </div>

            {level >= 2 && (
              <>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Novo Selo INMETRO
                  </label>
                  <input
                    type="text"
                    value={newInmetroSeal}
                    onChange={(e) => setNewInmetroSeal(e.target.value)}
                    placeholder="Ex: INM-991204"
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md focus:outline-none focus:border-red-700"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Ano do Anel de Identificação
                  </label>
                  <input
                    type="number"
                    value={ringYear}
                    onChange={(e) => setRingYear(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md focus:outline-none focus:border-red-700"
                  />
                </div>
              </>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Observações da Inspeção
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Anote trocas de peças, estado de sinalização ou recomendações..."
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
              Confirmar Inspeção Nível {level}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
