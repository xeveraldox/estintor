import React, { useMemo, useState } from 'react';
import {
  ClipboardCheck,
  Edit3,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import type {
  Extinguisher,
  ExtinguisherType,
  Floor,
  InspectionLevel,
} from '../types/extinguisher';
import {
  EXTINGUISHER_TYPES,
  formatDateBR,
  getDateStatus,
  getExtinguisherOverallStatus,
  getStatusLabel,
  getStatusTextClass,
} from '../utils/compliance';

interface InventoryViewProps {
  floors: Floor[];
  extinguishers: Extinguisher[];
  initialStatusFilter?: 'all' | 'vencido' | 'atencao' | 'em_dia';
  onOpenInspectModal: (extinguisher: Extinguisher, suggestedLevel?: InspectionLevel) => void;
  onEditExtinguisher: (extinguisher: Extinguisher) => void;
  onDeleteExtinguisher: (id: string) => void;
  onAddExtinguisher: () => void;
}

export const InventoryView: React.FC<InventoryViewProps> = ({
  floors,
  extinguishers,
  initialStatusFilter = 'all',
  onOpenInspectModal,
  onEditExtinguisher,
  onDeleteExtinguisher,
  onAddExtinguisher,
}) => {
  const [search, setSearch] = useState('');
  const [floorFilter, setFloorFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState<'ALL' | ExtinguisherType>('ALL');
  const [statusFilter, setStatusFilter] = useState<'all' | 'vencido' | 'atencao' | 'em_dia'>(
    initialStatusFilter
  );
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const floorMap = useMemo(() => new Map(floors.map((f) => [f.id, f])), [floors]);
  const sortedFloors = useMemo(
    () => [...floors].sort((a, b) => b.order - a.order),
    [floors]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return extinguishers
      .filter((ext) => {
        if (floorFilter !== 'ALL' && ext.floorId !== floorFilter) return false;
        if (typeFilter !== 'ALL' && ext.type !== typeFilter) return false;
        if (statusFilter !== 'all') {
          const st = getExtinguisherOverallStatus(ext);
          if (statusFilter === 'vencido') {
            if (st !== 'vencido' && st !== 'reprovado') return false;
          } else if (st !== statusFilter) {
            return false;
          }
        }
        if (!q) return true;
        const floorName = floorMap.get(ext.floorId)?.name.toLowerCase() ?? '';
        return (
          ext.code.toLowerCase().includes(q) ||
          ext.location.toLowerCase().includes(q) ||
          ext.serialNumber.toLowerCase().includes(q) ||
          ext.inmetroSeal.toLowerCase().includes(q) ||
          floorName.includes(q) ||
          EXTINGUISHER_TYPES[ext.type].name.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const fa = floorMap.get(a.floorId)?.order ?? 0;
        const fb = floorMap.get(b.floorId)?.order ?? 0;
        if (fa !== fb) return fb - fa;
        return a.code.localeCompare(b.code);
      });
  }, [extinguishers, floorFilter, typeFilter, statusFilter, search, floorMap]);

  return (
    <div className="space-y-4">
      {/* Toolbar & Filters */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por código, andar, localização, série ou selo..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-600/20 focus:border-red-700"
            />
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <select
              aria-label="Filtrar por andar"
              value={floorFilter}
              onChange={(e) => setFloorFilter(e.target.value)}
              className="px-3 py-2 text-xs font-medium bg-white border border-slate-300 rounded-md text-slate-700 focus:outline-none focus:border-red-700"
            >
              <option value="ALL">Todos os andares</option>
              {sortedFloors.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Filtrar por tipo de extintor"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as 'ALL' | ExtinguisherType)}
              className="px-3 py-2 text-xs font-medium bg-white border border-slate-300 rounded-md text-slate-700 focus:outline-none focus:border-red-700"
            >
              <option value="ALL">Todos os tipos</option>
              {(Object.keys(EXTINGUISHER_TYPES) as ExtinguisherType[]).map((key) => (
                <option key={key} value={key}>
                  {EXTINGUISHER_TYPES[key].shortLabel} — {EXTINGUISHER_TYPES[key].name}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={onAddExtinguisher}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-red-700 hover:bg-red-800 text-white rounded-md transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Novo Extintor
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 flex-wrap pt-2 border-t border-slate-100">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md">
            {(
              [
                { id: 'all', label: 'Todos' },
                { id: 'vencido', label: 'Vencidos' },
                { id: 'atencao', label: 'Vence em breve' },
                { id: 'em_dia', label: 'Em dia' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  statusFilter === tab.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <span className="text-xs text-slate-500 tabular-nums">
            Exibindo {filtered.length} de {extinguishers.length} extintores
          </span>
        </div>
      </div>

      {/* High-Density Inventory Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-slate-900">
              Nenhum extintor corresponde aos filtros atuais
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Ajuste a busca ou limpe os filtros para visualizar todos os equipamentos.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4 whitespace-nowrap">Código / Série</th>
                  <th className="py-3 px-4 whitespace-nowrap">Andar e Localização</th>
                  <th className="py-3 px-4 whitespace-nowrap">Tipo / Capacidade</th>
                  <th className="py-3 px-4 whitespace-nowrap">Nível 1 (Visual)</th>
                  <th className="py-3 px-4 whitespace-nowrap">Nível 2 (Anual)</th>
                  <th className="py-3 px-4 whitespace-nowrap">Nível 3 (5 Anos)</th>
                  <th className="py-3 px-4 whitespace-nowrap">Situação</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap no-print">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((ext) => {
                  const floor = floorMap.get(ext.floorId);
                  const typeMeta = EXTINGUISHER_TYPES[ext.type];
                  const overall = getExtinguisherOverallStatus(ext);
                  const s1 = getDateStatus(ext.nextLevel1Date, 7);
                  const s2 = getDateStatus(ext.nextLevel2Date, 30);
                  const s3 = getDateStatus(ext.nextLevel3Date, 60);

                  return (
                    <tr key={ext.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 align-top">
                        <div className="font-mono text-xs font-semibold text-slate-900">
                          {ext.code}
                        </div>
                        <div className="font-mono text-xs text-slate-500 mt-0.5">
                          {ext.serialNumber}
                        </div>
                      </td>

                      <td className="py-3 px-4 align-top">
                        <div className="text-xs font-semibold text-slate-900">
                          {floor?.name ?? 'Não definido'}
                        </div>
                        <div className="text-xs text-slate-600 mt-0.5">{ext.location}</div>
                      </td>

                      <td className="py-3 px-4 align-top">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`px-1.5 py-0.5 text-[11px] font-mono font-semibold border rounded ${typeMeta.accentBg} ${typeMeta.accentText} ${typeMeta.accentBorder}`}
                          >
                            {typeMeta.shortLabel}
                          </span>
                          <span className="text-xs font-medium text-slate-800">
                            {ext.capacity}
                          </span>
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          {typeMeta.fireClasses} · Anel {ext.ringYear}
                        </div>
                      </td>

                      <td className="py-3 px-4 align-top font-mono text-xs tabular-nums">
                        <div
                          className={
                            s1 === 'vencido'
                              ? 'text-red-700 font-semibold'
                              : s1 === 'atencao'
                                ? 'text-amber-700 font-medium'
                                : 'text-slate-900'
                          }
                        >
                          {formatDateBR(ext.nextLevel1Date)}
                        </div>
                        <div className="text-slate-400 text-[11px] mt-0.5">
                          Últ: {formatDateBR(ext.lastLevel1Date)}
                        </div>
                      </td>

                      <td className="py-3 px-4 align-top font-mono text-xs tabular-nums">
                        <div
                          className={
                            s2 === 'vencido'
                              ? 'text-red-700 font-semibold'
                              : s2 === 'atencao'
                                ? 'text-amber-700 font-medium'
                                : 'text-slate-900'
                          }
                        >
                          {formatDateBR(ext.nextLevel2Date)}
                        </div>
                        <div className="text-slate-400 text-[11px] mt-0.5">
                          Últ: {formatDateBR(ext.lastLevel2Date)}
                        </div>
                      </td>

                      <td className="py-3 px-4 align-top font-mono text-xs tabular-nums">
                        <div
                          className={
                            s3 === 'vencido'
                              ? 'text-red-700 font-semibold'
                              : s3 === 'atencao'
                                ? 'text-amber-700 font-medium'
                                : 'text-slate-900'
                          }
                        >
                          {formatDateBR(ext.nextLevel3Date)}
                        </div>
                        <div className="text-slate-400 text-[11px] mt-0.5">
                          Últ: {formatDateBR(ext.lastLevel3Date)}
                        </div>
                      </td>

                      <td className="py-3 px-4 align-top">
                        <span
                          className={`text-xs font-semibold whitespace-nowrap ${getStatusTextClass(
                            overall
                          )}`}
                        >
                          {getStatusLabel(overall)}
                        </span>
                      </td>

                      <td className="py-3 px-4 align-top text-right no-print">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => onOpenInspectModal(ext)}
                            title="Registrar Inspeção"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded transition-colors whitespace-nowrap"
                          >
                            <ClipboardCheck className="w-3.5 h-3.5 text-red-700" />
                            Inspecionar
                          </button>
                          <button
                            type="button"
                            onClick={() => onEditExtinguisher(ext)}
                            aria-label={`Editar ${ext.code}`}
                            className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded transition-colors"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          {confirmDeleteId === ext.id ? (
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteExtinguisher(ext.id);
                                setConfirmDeleteId(null);
                              }}
                              className="px-2 py-1 text-xs font-medium text-white bg-red-700 hover:bg-red-800 rounded whitespace-nowrap"
                            >
                              Confirmar
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(ext.id)}
                              aria-label={`Excluir ${ext.code}`}
                              className="p-1.5 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
