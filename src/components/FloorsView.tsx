import React, { useMemo, useState } from 'react';
import {
  Building2,
  ClipboardCheck,
  Edit3,
  Layers,
  MapPin,
  Plus,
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
  formatRelativeDue,
  getDateStatus,
  getExtinguisherOverallStatus,
  getStatusLabel,
  getStatusTextClass,
} from '../utils/compliance';

interface FloorsViewProps {
  floors: Floor[];
  extinguishers: Extinguisher[];
  selectedFloorId: string;
  onSelectFloor: (floorId: string) => void;
  onOpenInspectModal: (extinguisher: Extinguisher, suggestedLevel?: InspectionLevel) => void;
  onEditExtinguisher: (extinguisher: Extinguisher) => void;
  onAddExtinguisherOnFloor: (floorId: string) => void;
  onOpenManageFloors: () => void;
}

export const FloorsView: React.FC<FloorsViewProps> = ({
  floors,
  extinguishers,
  selectedFloorId,
  onSelectFloor,
  onOpenInspectModal,
  onEditExtinguisher,
  onAddExtinguisherOnFloor,
  onOpenManageFloors,
}) => {
  const [typeFilter, setTypeFilter] = useState<'ALL' | ExtinguisherType>('ALL');

  const sortedFloors = useMemo(
    () => [...floors].sort((a, b) => b.order - a.order),
    [floors]
  );

  const activeFloor =
    sortedFloors.find((f) => f.id === selectedFloorId) ?? sortedFloors[0] ?? null;

  const floorExtinguishers = useMemo(() => {
    if (!activeFloor) return [];
    return extinguishers
      .filter((e) => e.floorId === activeFloor.id)
      .filter((e) => (typeFilter === 'ALL' ? true : e.type === typeFilter))
      .sort((a, b) => a.code.localeCompare(b.code));
  }, [extinguishers, activeFloor, typeFilter]);

  const availableTypesOnFloor = useMemo(() => {
    if (!activeFloor) return [];
    const onFloor = extinguishers.filter((e) => e.floorId === activeFloor.id);
    return Array.from(new Set(onFloor.map((e) => e.type)));
  }, [extinguishers, activeFloor]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Building Stack: Floor Selector */}
      <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-slate-600" />
            <h2 className="text-sm font-semibold text-slate-900">Andares do Prédio</h2>
          </div>
          <button
            type="button"
            onClick={onOpenManageFloors}
            className="text-xs font-medium text-red-700 hover:text-red-800 whitespace-nowrap"
          >
            Gerenciar andares
          </button>
        </div>

        <div className="divide-y divide-slate-100">
          {sortedFloors.map((floor) => {
            const units = extinguishers.filter((e) => e.floorId === floor.id);
            const hasOverdue = units.some((e) => {
              const s = getExtinguisherOverallStatus(e);
              return s === 'vencido' || s === 'reprovado';
            });
            const hasAttention = units.some(
              (e) => getExtinguisherOverallStatus(e) === 'atencao'
            );
            const isSelected = activeFloor?.id === floor.id;

            const typesList = Array.from(
              new Set(units.map((u) => EXTINGUISHER_TYPES[u.type].shortLabel))
            );

            return (
              <button
                key={floor.id}
                type="button"
                onClick={() => {
                  onSelectFloor(floor.id);
                  setTypeFilter('ALL');
                }}
                className={`w-full px-4 py-3.5 text-left transition-colors flex items-center justify-between gap-3 ${
                  isSelected
                    ? 'bg-slate-900 text-white'
                    : 'bg-white text-slate-900 hover:bg-slate-50'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`font-mono text-xs font-semibold px-1.5 py-0.5 rounded ${
                        isSelected
                          ? 'bg-slate-800 text-slate-200'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {floor.code}
                    </span>
                    <span className="text-sm font-medium truncate">{floor.name}</span>
                  </div>
                  <div
                    className={`mt-1 text-xs pl-9 truncate ${
                      isSelected ? 'text-slate-300' : 'text-slate-500'
                    }`}
                  >
                    {units.length === 0
                      ? 'Nenhum extintor'
                      : `${units.length} ${units.length === 1 ? 'extintor' : 'extintores'} · ${typesList.join(', ')}`}
                  </div>
                </div>

                <div className="shrink-0 text-xs font-medium tabular-nums">
                  {units.length === 0 ? null : hasOverdue ? (
                    <span className={isSelected ? 'text-red-300' : 'text-red-700'}>
                      Vencido
                    </span>
                  ) : hasAttention ? (
                    <span className={isSelected ? 'text-amber-300' : 'text-amber-700'}>
                      Atenção
                    </span>
                  ) : (
                    <span className={isSelected ? 'text-emerald-300' : 'text-emerald-700'}>
                      Em dia
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </aside>

      {/* Right Panel: Selected Floor Details */}
      <section className="lg:col-span-8 space-y-4">
        {activeFloor ? (
          <>
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <Building2 className="w-3.5 h-3.5" />
                    <span>Identificação por Pavimento</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">Código {activeFloor.code}</span>
                  </div>
                  <h2 className="text-lg font-semibold text-slate-900 mt-1">
                    {activeFloor.name}
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={() => onAddExtinguisherOnFloor(activeFloor.id)}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-red-700 hover:bg-red-800 text-white text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  Adicionar neste andar
                </button>
              </div>

              {/* Type Filter Bar */}
              {availableTypesOnFloor.length > 0 && (
                <div className="mt-4 pt-4 border-t border-slate-100 flex items-center gap-1.5 flex-wrap">
                  <span className="text-xs text-slate-500 mr-1">Filtrar tipo:</span>
                  <button
                    type="button"
                    onClick={() => setTypeFilter('ALL')}
                    className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                      typeFilter === 'ALL'
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    Todos ({extinguishers.filter((e) => e.floorId === activeFloor.id).length})
                  </button>
                  {availableTypesOnFloor.map((t) => {
                    const meta = EXTINGUISHER_TYPES[t];
                    const count = extinguishers.filter(
                      (e) => e.floorId === activeFloor.id && e.type === t
                    ).length;
                    return (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setTypeFilter(t)}
                        className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                          typeFilter === t
                            ? 'bg-slate-900 text-white'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        {meta.shortLabel} ({count})
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {floorExtinguishers.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-lg p-10 text-center">
                <p className="text-sm font-medium text-slate-900">
                  Nenhum extintor encontrado em {activeFloor.name}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Adicione um extintor para mapear o ponto exato, o tipo de agente e os prazos de
                  inspeção deste pavimento.
                </p>
                <button
                  type="button"
                  onClick={() => onAddExtinguisherOnFloor(activeFloor.id)}
                  className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium rounded-md transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Cadastrar Extintor em {activeFloor.code}
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {floorExtinguishers.map((ext) => {
                  const typeMeta = EXTINGUISHER_TYPES[ext.type];
                  const overall = getExtinguisherOverallStatus(ext);
                  const s1 = getDateStatus(ext.nextLevel1Date, 7);
                  const s2 = getDateStatus(ext.nextLevel2Date, 30);
                  const s3 = getDateStatus(ext.nextLevel3Date, 60);

                  return (
                    <article
                      key={ext.id}
                      className="bg-white border border-slate-200 rounded-lg p-5"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2.5 flex-wrap">
                            <span className="font-mono text-sm font-semibold text-slate-900">
                              {ext.code}
                            </span>
                            <span
                              className={`px-2 py-0.5 text-xs font-mono font-semibold border rounded ${typeMeta.accentBg} ${typeMeta.accentText} ${typeMeta.accentBorder}`}
                            >
                              {typeMeta.shortLabel}
                            </span>
                            <span className="text-sm font-medium text-slate-800">
                              {typeMeta.name} ({ext.capacity})
                            </span>
                            <span className="text-slate-300" aria-hidden="true">
                              ·
                            </span>
                            <span className={`text-xs font-semibold ${getStatusTextClass(overall)}`}>
                              {getStatusLabel(overall)}
                            </span>
                          </div>

                          <div className="mt-2 flex items-center gap-2 text-xs text-slate-600 flex-wrap">
                            <span className="inline-flex items-center gap-1 font-medium text-slate-800">
                              <MapPin className="w-3.5 h-3.5 text-slate-400" />
                              {ext.location}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{typeMeta.fireClasses}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono">Série: {ext.serialNumber}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono">
                              Selo: {ext.inmetroSeal} (Anel {ext.ringYear})
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono">
                              Fab.:{' '}
                              {ext.manufactureDate
                                ? formatDateBR(ext.manufactureDate)
                                : ext.manufactureYear}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => onEditExtinguisher(ext)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            Editar
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenInspectModal(ext)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-red-700 hover:bg-red-800 rounded-md transition-colors whitespace-nowrap"
                          >
                            <ClipboardCheck className="w-3.5 h-3.5" />
                            Inspecionar
                          </button>
                        </div>
                      </div>

                      {/* 3 Inspection Levels Status Strip */}
                      <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                        <div>
                          <div className="flex items-center justify-between text-slate-500">
                            <span>Nível 1 · Inspeção Visual</span>
                            <button
                              type="button"
                              onClick={() => onOpenInspectModal(ext, 1)}
                              className="text-red-700 hover:underline font-medium"
                            >
                              Fazer N1
                            </button>
                          </div>
                          <div className="mt-1 font-mono font-medium text-slate-900 tabular-nums">
                            Próx: {formatDateBR(ext.nextLevel1Date)}
                          </div>
                          <div
                            className={`mt-0.5 tabular-nums ${
                              s1 === 'vencido'
                                ? 'text-red-700 font-semibold'
                                : s1 === 'atencao'
                                  ? 'text-amber-700 font-medium'
                                  : 'text-slate-500'
                            }`}
                          >
                            {formatRelativeDue(ext.nextLevel1Date)} (última:{' '}
                            {formatDateBR(ext.lastLevel1Date)})
                          </div>
                        </div>

                        <div>
                          <div className="flex items-center justify-between text-slate-500">
                            <span>Nível 2 · Recarga Anual</span>
                            <button
                              type="button"
                              onClick={() => onOpenInspectModal(ext, 2)}
                              className="text-red-700 hover:underline font-medium"
                            >
                              Fazer N2
                            </button>
                          </div>
                          <div className="mt-1 font-mono font-medium text-slate-900 tabular-nums">
                            Próx: {formatDateBR(ext.nextLevel2Date)}
                          </div>
                          <div
                            className={`mt-0.5 tabular-nums ${
                              s2 === 'vencido'
                                ? 'text-red-700 font-semibold'
                                : s2 === 'atencao'
                                  ? 'text-amber-700 font-medium'
                                  : 'text-slate-500'
                            }`}
                          >
                            {formatRelativeDue(ext.nextLevel2Date)} (última:{' '}
                            {formatDateBR(ext.lastLevel2Date)})
                          </div>
                        </div>

                        <div>
                          <div className="flex items-center justify-between text-slate-500">
                            <span>Nível 3 · Hidrostático (5a)</span>
                            <button
                              type="button"
                              onClick={() => onOpenInspectModal(ext, 3)}
                              className="text-red-700 hover:underline font-medium"
                            >
                              Fazer N3
                            </button>
                          </div>
                          <div className="mt-1 font-mono font-medium text-slate-900 tabular-nums">
                            Próx: {formatDateBR(ext.nextLevel3Date)}
                          </div>
                          <div
                            className={`mt-0.5 tabular-nums ${
                              s3 === 'vencido'
                                ? 'text-red-700 font-semibold'
                                : s3 === 'atencao'
                                  ? 'text-amber-700 font-medium'
                                  : 'text-slate-500'
                            }`}
                          >
                            {formatRelativeDue(ext.nextLevel3Date)} (último:{' '}
                            {formatDateBR(ext.lastLevel3Date)})
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </>
        ) : (
          <div className="bg-white border border-slate-200 rounded-lg p-10 text-center">
            <p className="text-sm text-slate-700">Nenhum andar configurado.</p>
            <button
              type="button"
              onClick={onOpenManageFloors}
              className="mt-3 px-3.5 py-2 bg-slate-900 text-white text-xs font-medium rounded-md"
            >
              Cadastrar Andares
            </button>
          </div>
        )}
      </section>
    </div>
  );
};
