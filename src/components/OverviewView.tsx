import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Flame,
} from 'lucide-react';
import type {
  BuildingConfig,
  Extinguisher,
  ExtinguisherType,
  Floor,
  InspectionLevel,
} from '../types/extinguisher';
import {
  EXTINGUISHER_TYPES,
  INSPECTION_LEVELS,
  daysUntil,
  formatDateBR,
  formatRelativeDue,
  getDateStatus,
  getExtinguisherOverallStatus,
  getStatusLabel,
  getStatusTextClass,
} from '../utils/compliance';

interface OverviewViewProps {
  config: BuildingConfig;
  floors: Floor[];
  extinguishers: Extinguisher[];
  onOpenInspectModal: (extinguisher: Extinguisher, suggestedLevel?: InspectionLevel) => void;
  onSelectFloor: (floorId: string) => void;
  onNavigateInventory: (statusFilter?: 'all' | 'vencido' | 'atencao' | 'em_dia') => void;
  onAddExtinguisher: () => void;
}

interface PriorityAlert {
  extinguisher: Extinguisher;
  floorName: string;
  level: InspectionLevel;
  dueDate: string;
  diffDays: number;
  isBlocked: boolean;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  config,
  floors,
  extinguishers,
  onOpenInspectModal,
  onSelectFloor,
  onNavigateInventory,
  onAddExtinguisher,
}) => {
  const floorMap = new Map(floors.map((f) => [f.id, f]));

  const totalCount = extinguishers.length;
  const statuses = extinguishers.map((e) => getExtinguisherOverallStatus(e));
  const compliantCount = statuses.filter((s) => s === 'em_dia').length;
  const warningCount = statuses.filter((s) => s === 'atencao').length;
  const overdueCount = statuses.filter((s) => s === 'vencido' || s === 'reprovado').length;
  const complianceRate = totalCount > 0 ? Math.round((compliantCount / totalCount) * 100) : 100;

  // Level-specific breakdown across all extinguishers
  const levelStats = ([1, 2, 3] as InspectionLevel[]).map((lvl) => {
    const warnThreshold = lvl === 1 ? 7 : lvl === 2 ? 30 : 60;
    let ok = 0;
    let attention = 0;
    let overdue = 0;

    extinguishers.forEach((ext) => {
      const dateStr =
        lvl === 1 ? ext.nextLevel1Date : lvl === 2 ? ext.nextLevel2Date : ext.nextLevel3Date;
      const st = getDateStatus(dateStr, warnThreshold);
      if (st === 'em_dia') ok++;
      else if (st === 'atencao') attention++;
      else overdue++;
    });

    return {
      level: lvl,
      meta: INSPECTION_LEVELS[lvl],
      ok,
      attention,
      overdue,
    };
  });

  // Priority queue: items overdue or due soon across any of the 3 levels
  const priorityAlerts: PriorityAlert[] = [];
  extinguishers.forEach((ext) => {
    const floorName = floorMap.get(ext.floorId)?.name ?? 'Andar não definido';
    if (ext.blockedOrDamaged) {
      priorityAlerts.push({
        extinguisher: ext,
        floorName,
        level: 1,
        dueDate: ext.nextLevel1Date,
        diffDays: -999,
        isBlocked: true,
      });
      return;
    }

    const checks: { level: InspectionLevel; date: string; threshold: number }[] = [
      { level: 1, date: ext.nextLevel1Date, threshold: 7 },
      { level: 2, date: ext.nextLevel2Date, threshold: 30 },
      { level: 3, date: ext.nextLevel3Date, threshold: 60 },
    ];

    checks.forEach((c) => {
      const diff = daysUntil(c.date);
      if (diff <= c.threshold) {
        priorityAlerts.push({
          extinguisher: ext,
          floorName,
          level: c.level,
          dueDate: c.date,
          diffDays: diff,
          isBlocked: false,
        });
      }
    });
  });

  priorityAlerts.sort((a, b) => a.diffDays - b.diffDays);

  // Breakdown by Extinguisher Type
  const typeCounts = (Object.keys(EXTINGUISHER_TYPES) as ExtinguisherType[])
    .map((typeKey) => {
      const list = extinguishers.filter((e) => e.type === typeKey);
      return {
        meta: EXTINGUISHER_TYPES[typeKey],
        count: list.length,
        issues: list.filter((e) => getExtinguisherOverallStatus(e) !== 'em_dia').length,
      };
    })
    .filter((item) => item.count > 0);

  // Breakdown by Floor (sorted top to bottom)
  const sortedFloors = [...floors].sort((a, b) => b.order - a.order);
  const floorRows = sortedFloors.map((floor) => {
    const units = extinguishers.filter((e) => e.floorId === floor.id);
    const overdue = units.filter((e) => {
      const s = getExtinguisherOverallStatus(e);
      return s === 'vencido' || s === 'reprovado';
    }).length;
    const attention = units.filter((e) => getExtinguisherOverallStatus(e) === 'atencao').length;
    const typesSummary = Array.from(
      new Set(units.map((u) => EXTINGUISHER_TYPES[u.type].shortLabel))
    ).join(', ');

    return {
      floor,
      count: units.length,
      overdue,
      attention,
      typesSummary,
    };
  });

  if (totalCount === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-12 text-center max-w-2xl mx-auto mt-8">
        <div className="w-12 h-12 rounded-lg bg-red-50 text-red-700 flex items-center justify-center mx-auto mb-4">
          <Flame className="w-6 h-6" />
        </div>
        <h2 className="text-lg font-semibold text-slate-900">
          Nenhum extintor cadastrado neste prédio
        </h2>
        <p className="text-sm text-slate-600 mt-2 max-w-md mx-auto leading-relaxed">
          Cadastre os extintores por andar e tipo de agente extintor para acompanhar os prazos de
          inspeção nos Níveis 1, 2 e 3.
        </p>
        <button
          onClick={onAddExtinguisher}
          className="mt-6 px-4 py-2 bg-red-700 hover:bg-red-800 text-white text-sm font-medium rounded-md transition-colors whitespace-nowrap"
        >
          Cadastrar Primeiro Extintor
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* KPI Summary Strip */}
      <section aria-label="Indicadores Gerais">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <button
            type="button"
            onClick={() => onNavigateInventory('all')}
            className="text-left bg-white border border-slate-200 rounded-lg p-5 hover:border-slate-300 transition-colors"
          >
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Total de Extintores</span>
              <Flame className="w-4 h-4 text-slate-400" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-semibold text-slate-900 tabular-nums">
                {totalCount}
              </span>
              <span className="text-xs text-slate-500 tabular-nums">
                em {floors.length} andares
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigateInventory('em_dia')}
            className="text-left bg-white border border-slate-200 rounded-lg p-5 hover:border-slate-300 transition-colors"
          >
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Conformidade Geral</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-semibold text-slate-900 tabular-nums">
                {complianceRate}%
              </span>
              <span className="text-xs text-emerald-700 font-medium tabular-nums">
                {compliantCount} em dia
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigateInventory('atencao')}
            className="text-left bg-white border border-slate-200 rounded-lg p-5 hover:border-slate-300 transition-colors"
          >
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Vence em Breve</span>
              <Clock className="w-4 h-4 text-amber-600" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-semibold text-slate-900 tabular-nums">
                {warningCount}
              </span>
              <span className="text-xs text-amber-700 font-medium">
                {warningCount === 1 ? 'unidade requer atenção' : 'unidades requerem atenção'}
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigateInventory('vencido')}
            className="text-left bg-white border border-slate-200 rounded-lg p-5 hover:border-slate-300 transition-colors"
          >
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Vencidos / Ação Urgente</span>
              <AlertTriangle className="w-4 h-4 text-red-600" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span
                className={`text-2xl font-semibold tabular-nums ${
                  overdueCount > 0 ? 'text-red-700' : 'text-slate-900'
                }`}
              >
                {overdueCount}
              </span>
              <span className="text-xs text-slate-500">
                AVCB até {formatDateBR(config.avcbExpiration)}
              </span>
            </div>
          </button>
        </div>
      </section>

      {/* 3 Levels of Inspection Section */}
      <section aria-label="Os 3 Níveis de Inspeção">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Controle pelos 3 Níveis de Inspeção (NBR 12962)
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Acompanhe separadamente a inspeção visual no local, a recarga anual obrigatória e o
              teste hidrostático quinquenal.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {levelStats.map((item) => (
            <div
              key={item.level}
              className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                  <span className="font-mono font-medium text-slate-700">
                    Nível {item.level}
                  </span>
                  <span>{item.meta.frequencyLabel}</span>
                </div>
                <h3 className="text-sm font-semibold text-slate-900 mt-1.5">
                  {item.meta.title.replace(/^Nível \d — /, '')}
                </h3>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                  {item.meta.description}
                </p>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-xs tabular-nums">
                <div className="flex items-center gap-3">
                  <span className="text-emerald-700 font-medium">{item.ok} em dia</span>
                  {item.attention > 0 && (
                    <>
                      <span className="text-slate-300" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-amber-700 font-medium">{item.attention} breve</span>
                    </>
                  )}
                  {item.overdue > 0 && (
                    <>
                      <span className="text-slate-300" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-red-700 font-semibold">{item.overdue} vencidos</span>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Main Split: Priority Queue + Floors/Types Summary */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Priority Action Queue */}
        <section className="xl:col-span-7 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Fila Prioritária de Inspeções e Recargas
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Itens vencidos ou com vencimento próximo em qualquer um dos 3 níveis
              </p>
            </div>
            <span className="text-xs font-medium text-slate-600 tabular-nums whitespace-nowrap">
              {priorityAlerts.length} {priorityAlerts.length === 1 ? 'pendência' : 'pendências'}
            </span>
          </div>

          {priorityAlerts.length === 0 ? (
            <div className="p-10 text-center">
              <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto mb-2" />
              <p className="text-sm font-medium text-slate-900">
                Todas as inspeções estão dentro do prazo
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Nenhum extintor com Nível 1, Nível 2 ou Nível 3 vencido ou próximo do vencimento.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {priorityAlerts.slice(0, 8).map((alert) => {
                const typeMeta = EXTINGUISHER_TYPES[alert.extinguisher.type];
                const isOverdue = alert.isBlocked || alert.diffDays < 0;

                return (
                  <div
                    key={`${alert.extinguisher.id}-lvl-${alert.level}`}
                    className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs font-semibold text-slate-900">
                          {alert.extinguisher.code}
                        </span>
                        <span className="text-slate-300" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-xs font-medium text-slate-700">
                          {alert.floorName}
                        </span>
                        <span className="text-slate-300" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-xs text-slate-600">
                          {typeMeta.shortLabel} ({alert.extinguisher.capacity})
                        </span>
                      </div>
                      <div className="mt-1 flex items-center gap-2 text-xs text-slate-500 flex-wrap">
                        <span>{alert.extinguisher.location}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-medium text-slate-700">
                          Nível {alert.level} (
                          {alert.level === 1
                            ? 'Visual'
                            : alert.level === 2
                              ? 'Recarga Anual'
                              : 'Hidrostático'}
                          )
                        </span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={`font-medium tabular-nums ${
                            isOverdue ? 'text-red-700' : 'text-amber-700'
                          }`}
                        >
                          {alert.isBlocked
                            ? 'Marcado para manutenção urgente'
                            : `${formatDateBR(alert.dueDate)} (${formatRelativeDue(alert.dueDate)})`}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onOpenInspectModal(alert.extinguisher, alert.level)}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-900 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap shrink-0"
                    >
                      <ClipboardCheck className="w-3.5 h-3.5 text-red-700" />
                      Registrar Nível {alert.level}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Right Column: Floors + Types Breakdown */}
        <div className="xl:col-span-5 space-y-6">
          {/* Distribution by Floor */}
          <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Building2 className="w-4 h-4 text-slate-500" />
                <h2 className="text-sm font-semibold text-slate-900">Situação por Andar</h2>
              </div>
              <span className="text-xs text-slate-500">Clique para abrir o andar</span>
            </div>
            <div className="divide-y divide-slate-100">
              {floorRows.map(({ floor, count, overdue, attention, typesSummary }) => (
                <button
                  key={floor.id}
                  type="button"
                  onClick={() => onSelectFloor(floor.id)}
                  className="w-full px-5 py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-50 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs text-slate-500 w-7 shrink-0">
                        {floor.code}
                      </span>
                      <span className="text-sm font-medium text-slate-900 truncate">
                        {floor.name}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 pl-9 truncate mt-0.5">
                      {count === 0
                        ? 'Sem extintores cadastrados'
                        : `Tipos: ${typesSummary}`}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0 text-xs tabular-nums">
                    <span className="text-slate-700 font-medium">
                      {count} {count === 1 ? 'un.' : 'un.'}
                    </span>
                    {overdue > 0 ? (
                      <span className="text-red-700 font-semibold">{overdue} venc.</span>
                    ) : attention > 0 ? (
                      <span className="text-amber-700 font-medium">{attention} breve</span>
                    ) : count > 0 ? (
                      <span className="text-emerald-700 font-medium">Em dia</span>
                    ) : null}
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                  </div>
                </button>
              ))}
            </div>
          </section>

          {/* Distribution by Extinguisher Type */}
          <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200">
              <h2 className="text-sm font-semibold text-slate-900">Tipos de Agente Extintor</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Identificação por classe de fogo atendida no edifício
              </p>
            </div>
            <div className="divide-y divide-slate-100">
              {typeCounts.map(({ meta, count, issues }) => (
                <div
                  key={meta.code}
                  className="px-5 py-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-block px-2 py-0.5 text-[11px] font-mono font-semibold border rounded ${meta.accentBg} ${meta.accentText} ${meta.accentBorder}`}
                      >
                        {meta.shortLabel}
                      </span>
                      <span className="text-sm font-medium text-slate-900 truncate">
                        {meta.name}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1 truncate">
                      {meta.fireClasses} · {meta.recommendedUse}
                    </p>
                  </div>
                  <div className="text-right shrink-0 tabular-nums">
                    <div className="text-sm font-semibold text-slate-900">{count}</div>
                    <div
                      className={`text-xs ${
                        issues > 0 ? getStatusTextClass('vencido') : 'text-slate-500'
                      }`}
                    >
                      {issues > 0 ? `${issues} pendente(s)` : getStatusLabel('em_dia')}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
