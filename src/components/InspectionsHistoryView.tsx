import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Download,
  Printer,
  Search,
} from 'lucide-react';
import type { InspectionLevel, InspectionRecord } from '../types/extinguisher';
import { EXTINGUISHER_TYPES, formatDateBR } from '../utils/compliance';
import { exportInspectionsCSV } from '../utils/storage';

interface InspectionsHistoryViewProps {
  inspections: InspectionRecord[];
}

export const InspectionsHistoryView: React.FC<InspectionsHistoryViewProps> = ({
  inspections,
}) => {
  const [levelFilter, setLevelFilter] = useState<'ALL' | InspectionLevel>('ALL');
  const [search, setSearch] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...inspections]
      .sort((a, b) => b.date.localeCompare(a.date))
      .filter((item) => {
        if (levelFilter !== 'ALL' && item.level !== levelFilter) return false;
        if (!q) return true;
        return (
          item.extinguisherCode.toLowerCase().includes(q) ||
          item.floorName.toLowerCase().includes(q) ||
          item.inspector.toLowerCase().includes(q) ||
          (item.company ?? '').toLowerCase().includes(q)
        );
      });
  }, [inspections, levelFilter, search]);

  const outcomeLabel = {
    aprovado: 'Aprovado',
    ressalva: 'Aprovado com ressalva',
    reprovado: 'Reprovado',
  };

  const outcomeColor = {
    aprovado: 'text-emerald-700',
    ressalva: 'text-amber-700',
    reprovado: 'text-red-700',
  };

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-3 flex-wrap flex-1">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar código, andar, inspetor ou empresa..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:border-red-700"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md">
            {(
              [
                { id: 'ALL', label: 'Todos os níveis' },
                { id: 1, label: 'Nível 1' },
                { id: 2, label: 'Nível 2' },
                { id: 3, label: 'Nível 3' },
              ] as const
            ).map((tab) => (
              <button
                key={String(tab.id)}
                type="button"
                onClick={() => setLevelFilter(tab.id)}
                className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  levelFilter === tab.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 no-print">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            Imprimir
          </button>
          <button
            type="button"
            onClick={() => exportInspectionsCSV(filtered)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Exportar CSV
          </button>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-slate-900">
              Nenhuma inspeção registrada para este filtro
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Registre uma inspeção de Nível 1, 2 ou 3 para montar o histórico de auditoria do
              edifício.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filtered.map((item) => {
              const typeMeta = EXTINGUISHER_TYPES[item.extinguisherType];
              const isExpanded = expandedId === item.id;

              return (
                <div key={item.id} className="p-4 hover:bg-slate-50/70 transition-colors">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs text-slate-500 tabular-nums">
                          {formatDateBR(item.date)}
                        </span>
                        <span className="text-slate-300" aria-hidden="true">
                          ·
                        </span>
                        <span className="font-mono text-xs font-semibold text-slate-900">
                          {item.extinguisherCode}
                        </span>
                        <span className="text-slate-300" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-xs font-medium text-slate-800">
                          {item.floorName}
                        </span>
                        <span className="text-slate-300" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-xs text-slate-600">{typeMeta.shortLabel}</span>
                        <span className="text-slate-300" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-xs font-semibold text-slate-900">
                          Nível {item.level} (
                          {item.level === 1
                            ? 'Visual'
                            : item.level === 2
                              ? 'Recarga Anual'
                              : 'Teste Hidrostático'}
                          )
                        </span>
                      </div>

                      <div className="mt-1.5 flex items-center gap-2 text-xs text-slate-600 flex-wrap">
                        <span className={`font-semibold ${outcomeColor[item.outcome]}`}>
                          {outcomeLabel[item.outcome]}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>Resp.: {item.inspector}</span>
                        {item.company && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>Empresa: {item.company}</span>
                          </>
                        )}
                        {item.newInmetroSeal && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono">Selo: {item.newInmetroSeal}</span>
                          </>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : item.id)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900 shrink-0 self-start sm:self-center no-print"
                    >
                      {isExpanded ? 'Ocultar checklist' : 'Ver checklist'}
                      {isExpanded ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>

                  {isExpanded && (
                    <div className="mt-3 pt-3 border-t border-slate-100 text-xs text-slate-700 space-y-2">
                      {item.notes && (
                        <p className="text-slate-600">
                          <span className="font-medium text-slate-800">Observações:</span>{' '}
                          {item.notes}
                        </p>
                      )}
                      {item.checklist.length > 0 && (
                        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                          {item.checklist.map((chk) => (
                            <li key={chk.id} className="flex items-center gap-2">
                              <span
                                className={`font-mono font-semibold ${
                                  chk.checked ? 'text-emerald-700' : 'text-red-700'
                                }`}
                              >
                                {chk.checked ? '[OK]' : '[PEND]'}
                              </span>
                              <span>{chk.label}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
