/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import {
  Building2,
  ClipboardCheck,
  Download,
  Flame,
  History,
  Layers,
  LayoutDashboard,
  Menu,
  Plus,
  Settings,
  Table2,
  X,
} from 'lucide-react';
import { BuildingFloorsModal } from './components/BuildingFloorsModal';
import { ExtinguisherModal } from './components/ExtinguisherModal';
import { FloorsView } from './components/FloorsView';
import { InspectionModal } from './components/InspectionModal';
import { InspectionsHistoryView } from './components/InspectionsHistoryView';
import { InventoryView } from './components/InventoryView';
import { OverviewView } from './components/OverviewView';
import { createInitialAppState } from './data/initialData';
import type {
  AppState,
  BuildingConfig,
  Extinguisher,
  Floor,
  InspectionLevel,
  InspectionRecord,
} from './types/extinguisher';
import { addDaysISO, addYearsISO } from './utils/compliance';
import {
  exportExtinguishersCSV,
  loadAppState,
  saveAppState,
} from './utils/storage';

type NavTab = 'overview' | 'floors' | 'inventory' | 'history';

export default function App() {
  const [appState, setAppState] = useState<AppState>(() => loadAppState());
  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [selectedFloorId, setSelectedFloorId] = useState<string>(
    () => appState.floors[0]?.id ?? ''
  );
  const [inventoryStatusFilter, setInventoryStatusFilter] = useState<
    'all' | 'vencido' | 'atencao' | 'em_dia'
  >('all');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Modals state
  const [extModalOpen, setExtModalOpen] = useState(false);
  const [editingExtinguisher, setEditingExtinguisher] = useState<Extinguisher | null>(null);
  const [defaultModalFloorId, setDefaultModalFloorId] = useState<string | undefined>(
    undefined
  );

  const [inspectModalOpen, setInspectModalOpen] = useState(false);
  const [inspectTarget, setInspectTarget] = useState<Extinguisher | null>(null);
  const [inspectSuggestedLevel, setInspectSuggestedLevel] = useState<InspectionLevel>(1);

  const [configModalOpen, setConfigModalOpen] = useState(false);

  useEffect(() => {
    saveAppState(appState);
  }, [appState]);

  const handleOpenAddExtinguisher = (floorId?: string) => {
    setEditingExtinguisher(null);
    setDefaultModalFloorId(floorId);
    setExtModalOpen(true);
  };

  const handleOpenEditExtinguisher = (ext: Extinguisher) => {
    setEditingExtinguisher(ext);
    setDefaultModalFloorId(undefined);
    setExtModalOpen(true);
  };

  const handleSaveExtinguisher = (ext: Extinguisher) => {
    setAppState((prev) => {
      const exists = prev.extinguishers.some((item) => item.id === ext.id);
      const updated = exists
        ? prev.extinguishers.map((item) => (item.id === ext.id ? ext : item))
        : [...prev.extinguishers, ext];
      return { ...prev, extinguishers: updated };
    });
  };

  const handleDeleteExtinguisher = (id: string) => {
    setAppState((prev) => ({
      ...prev,
      extinguishers: prev.extinguishers.filter((item) => item.id !== id),
    }));
  };

  const handleOpenInspect = (
    ext: Extinguisher | null,
    suggestedLevel: InspectionLevel = 1
  ) => {
    setInspectTarget(ext);
    setInspectSuggestedLevel(suggestedLevel);
    setInspectModalOpen(true);
  };

  const handleRecordInspection = (record: InspectionRecord) => {
    setAppState((prev) => {
      const freqDays = prev.config.level1FrequencyDays;
      const updatedExtinguishers = prev.extinguishers.map((ext) => {
        if (ext.id !== record.extinguisherId) return ext;

        if (record.outcome === 'reprovado') {
          return {
            ...ext,
            blockedOrDamaged: true,
            lastLevel1Date: record.level === 1 ? record.date : ext.lastLevel1Date,
          };
        }

        const nextExt = {
          ...ext,
          blockedOrDamaged: false,
        };

        if (record.level === 1) {
          nextExt.lastLevel1Date = record.date;
          nextExt.nextLevel1Date = addDaysISO(record.date, freqDays);
        } else if (record.level === 2) {
          nextExt.lastLevel1Date = record.date;
          nextExt.nextLevel1Date = addDaysISO(record.date, freqDays);
          nextExt.lastLevel2Date = record.date;
          nextExt.nextLevel2Date = addYearsISO(record.date, 1);
          if (record.newInmetroSeal) nextExt.inmetroSeal = record.newInmetroSeal;
          if (record.ringYear) nextExt.ringYear = record.ringYear;
        } else if (record.level === 3) {
          // Level 3 includes full hydrostatic test + refill + visual check
          nextExt.lastLevel1Date = record.date;
          nextExt.nextLevel1Date = addDaysISO(record.date, freqDays);
          nextExt.lastLevel2Date = record.date;
          nextExt.nextLevel2Date = addYearsISO(record.date, 1);
          nextExt.lastLevel3Date = record.date;
          nextExt.nextLevel3Date = addYearsISO(record.date, 5);
          if (record.newInmetroSeal) nextExt.inmetroSeal = record.newInmetroSeal;
          if (record.ringYear) nextExt.ringYear = record.ringYear;
        }

        return nextExt;
      });

      return {
        ...prev,
        extinguishers: updatedExtinguishers,
        inspections: [record, ...prev.inspections],
      };
    });
  };

  const handleSaveConfig = (config: BuildingConfig) => {
    setAppState((prev) => ({ ...prev, config }));
  };

  const handleAddFloor = (floor: Floor) => {
    setAppState((prev) => ({
      ...prev,
      floors: [...prev.floors, floor],
    }));
  };

  const handleDeleteFloor = (floorId: string) => {
    setAppState((prev) => ({
      ...prev,
      floors: prev.floors.filter((f) => f.id !== floorId),
    }));
    if (selectedFloorId === floorId) {
      const remaining = appState.floors.filter((f) => f.id !== floorId);
      setSelectedFloorId(remaining[0]?.id ?? '');
    }
  };

  const handleResetDemoData = () => {
    const fresh = createInitialAppState();
    setAppState(fresh);
    setSelectedFloorId(fresh.floors[0]?.id ?? '');
  };

  const navItems: { id: NavTab; label: string; icon: React.ReactNode }[] = [
    {
      id: 'overview',
      label: 'Visão Geral',
      icon: <LayoutDashboard className="w-4 h-4" />,
    },
    {
      id: 'floors',
      label: 'Mapa por Andar',
      icon: <Layers className="w-4 h-4" />,
    },
    {
      id: 'inventory',
      label: 'Inventário Completo',
      icon: <Table2 className="w-4 h-4" />,
    },
    {
      id: 'history',
      label: 'Histórico de Inspeções',
      icon: <History className="w-4 h-4" />,
    },
  ];

  const tabTitles: Record<NavTab, string> = {
    overview: 'Visão Geral e Prazos Anuais',
    floors: 'Identificação por Andar e Tipo',
    inventory: 'Inventário Geral de Extintores',
    history: 'Histórico nos 3 Níveis de Inspeção',
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 bg-white border-r border-slate-200 no-print">
        <div className="h-14 px-5 border-b border-slate-200 flex items-center gap-2.5">
          <div className="w-7 h-7 rounded bg-red-700 text-white flex items-center justify-center shrink-0">
            <Flame className="w-4 h-4" />
          </div>
          <span className="text-sm font-bold tracking-tight text-slate-900 whitespace-nowrap truncate">
            Controle de Extintores
          </span>
        </div>

        <div className="p-4 flex-1 flex flex-col justify-between overflow-y-auto">
          <div className="space-y-6">
            <div>
              <div className="px-2.5 mb-2 text-xs font-medium text-slate-400">
                Navegação
              </div>
              <nav className="space-y-1">
                {navItems.map((item) => {
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveTab(item.id);
                        if (item.id === 'inventory') setInventoryStatusFilter('all');
                      }}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                        isActive
                          ? 'bg-slate-900 text-white'
                          : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                      }`}
                    >
                      {item.icon}
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>

            <div className="pt-4 border-t border-slate-100 px-2.5 space-y-2">
              <div className="text-xs font-medium text-slate-400">Edificação</div>
              <div className="text-xs font-semibold text-slate-900 leading-snug">
                {appState.config.buildingName}
              </div>
              <div className="text-xs text-slate-500">
                AVCB: <span className="font-mono">{appState.config.avcbNumber}</span>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 space-y-1">
            <button
              type="button"
              onClick={() => setConfigModalOpen(true)}
              className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-md transition-colors"
            >
              <Settings className="w-4 h-4 text-slate-500" />
              Prédio e Andares
            </button>
            <button
              type="button"
              onClick={() =>
                exportExtinguishersCSV(
                  appState.extinguishers,
                  appState.floors,
                  appState.config.buildingName
                )
              }
              className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-md transition-colors"
            >
              <Download className="w-4 h-4 text-slate-500" />
              Exportar Planilha CSV
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex no-print">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-64 max-w-xs bg-white h-full border-r border-slate-200 flex flex-col z-10">
            <div className="h-14 px-4 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded bg-red-700 text-white flex items-center justify-center">
                  <Flame className="w-4 h-4" />
                </div>
                <span className="text-sm font-bold text-slate-900">Extintores</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Fechar menu"
                className="p-1.5 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 flex-1 space-y-2">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-sm font-medium rounded-md ${
                    activeTab === item.id
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              ))}
              <div className="pt-4 mt-4 border-t border-slate-200 space-y-1">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setConfigModalOpen(true);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-md"
                >
                  <Settings className="w-4 h-4" />
                  Prédio e Andares
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 md:pl-64 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="h-14 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-30 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Abrir menu"
              className="md:hidden p-1.5 text-slate-600 hover:text-slate-900 rounded-md"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <Building2 className="w-4 h-4 text-slate-400 hidden sm:block shrink-0" />
              <span className="text-slate-500 hidden sm:inline truncate max-w-[200px]">
                {appState.config.buildingName}
              </span>
              <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
                /
              </span>
              <h1 className="font-semibold text-slate-900 truncate">
                {tabTitles[activeTab]}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => handleOpenAddExtinguisher()}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              Novo Extintor
            </button>
            <button
              type="button"
              onClick={() =>
                handleOpenInspect(appState.extinguishers[0] ?? null, 1)
              }
              disabled={appState.extinguishers.length === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-red-700 hover:bg-red-800 disabled:opacity-50 rounded-md transition-colors whitespace-nowrap"
            >
              <ClipboardCheck className="w-3.5 h-3.5" />
              Registrar Inspeção
            </button>
          </div>
        </header>

        {/* Viewport Content */}
        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          {activeTab === 'overview' && (
            <OverviewView
              config={appState.config}
              floors={appState.floors}
              extinguishers={appState.extinguishers}
              onOpenInspectModal={(ext, lvl) => handleOpenInspect(ext, lvl)}
              onSelectFloor={(floorId) => {
                setSelectedFloorId(floorId);
                setActiveTab('floors');
              }}
              onNavigateInventory={(filter) => {
                setInventoryStatusFilter(filter ?? 'all');
                setActiveTab('inventory');
              }}
              onAddExtinguisher={() => handleOpenAddExtinguisher()}
            />
          )}

          {activeTab === 'floors' && (
            <FloorsView
              floors={appState.floors}
              extinguishers={appState.extinguishers}
              selectedFloorId={selectedFloorId}
              onSelectFloor={setSelectedFloorId}
              onOpenInspectModal={(ext, lvl) => handleOpenInspect(ext, lvl)}
              onEditExtinguisher={handleOpenEditExtinguisher}
              onAddExtinguisherOnFloor={(floorId) => handleOpenAddExtinguisher(floorId)}
              onOpenManageFloors={() => setConfigModalOpen(true)}
            />
          )}

          {activeTab === 'inventory' && (
            <InventoryView
              floors={appState.floors}
              extinguishers={appState.extinguishers}
              initialStatusFilter={inventoryStatusFilter}
              onOpenInspectModal={(ext, lvl) => handleOpenInspect(ext, lvl)}
              onEditExtinguisher={handleOpenEditExtinguisher}
              onDeleteExtinguisher={handleDeleteExtinguisher}
              onAddExtinguisher={() => handleOpenAddExtinguisher()}
            />
          )}

          {activeTab === 'history' && (
            <InspectionsHistoryView inspections={appState.inspections} />
          )}
        </main>
      </div>

      {/* Modals */}
      <ExtinguisherModal
        isOpen={extModalOpen}
        editingExtinguisher={editingExtinguisher}
        defaultFloorId={defaultModalFloorId}
        floors={appState.floors}
        level1FrequencyDays={appState.config.level1FrequencyDays}
        onClose={() => setExtModalOpen(false)}
        onSave={handleSaveExtinguisher}
      />

      <InspectionModal
        isOpen={inspectModalOpen}
        extinguisher={inspectTarget}
        extinguishers={appState.extinguishers}
        floors={appState.floors}
        initialLevel={inspectSuggestedLevel}
        onClose={() => setInspectModalOpen(false)}
        onSubmit={handleRecordInspection}
      />

      <BuildingFloorsModal
        isOpen={configModalOpen}
        config={appState.config}
        floors={appState.floors}
        extinguishers={appState.extinguishers}
        onClose={() => setConfigModalOpen(false)}
        onSaveConfig={handleSaveConfig}
        onAddFloor={handleAddFloor}
        onDeleteFloor={handleDeleteFloor}
        onResetDemoData={handleResetDemoData}
      />
    </div>
  );
}
