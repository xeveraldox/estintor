import React, { useEffect, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import type {
  BuildingConfig,
  Extinguisher,
  Floor,
  Level1FrequencyDays,
} from '../types/extinguisher';

interface BuildingFloorsModalProps {
  isOpen: boolean;
  config: BuildingConfig;
  floors: Floor[];
  extinguishers: Extinguisher[];
  onClose: () => void;
  onSaveConfig: (config: BuildingConfig) => void;
  onAddFloor: (floor: Floor) => void;
  onDeleteFloor: (floorId: string) => void;
  onResetDemoData: () => void;
}

export const BuildingFloorsModal: React.FC<BuildingFloorsModalProps> = ({
  isOpen,
  config,
  floors,
  extinguishers,
  onClose,
  onSaveConfig,
  onAddFloor,
  onDeleteFloor,
  onResetDemoData,
}) => {
  const [buildingName, setBuildingName] = useState(config.buildingName);
  const [address, setAddress] = useState(config.address);
  const [avcbNumber, setAvcbNumber] = useState(config.avcbNumber);
  const [avcbExpiration, setAvcbExpiration] = useState(config.avcbExpiration);
  const [level1FrequencyDays, setLevel1FrequencyDays] = useState<Level1FrequencyDays>(
    config.level1FrequencyDays
  );

  const [newFloorName, setNewFloorName] = useState('');
  const [newFloorCode, setNewFloorCode] = useState('');
  const [newFloorOrder, setNewFloorOrder] = useState(5);
  const [floorError, setFloorError] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setBuildingName(config.buildingName);
    setAddress(config.address);
    setAvcbNumber(config.avcbNumber);
    setAvcbExpiration(config.avcbExpiration);
    setLevel1FrequencyDays(config.level1FrequencyDays);
    setFloorError('');
    setConfirmReset(false);
  }, [isOpen, config]);

  if (!isOpen) return null;

  const sortedFloors = [...floors].sort((a, b) => b.order - a.order);

  const handleSaveBuilding = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveConfig({
      buildingName: buildingName.trim() || 'Edifício Principal',
      address: address.trim(),
      avcbNumber: avcbNumber.trim(),
      avcbExpiration,
      level1FrequencyDays,
    });
    onClose();
  };

  const handleCreateFloor = () => {
    if (!newFloorName.trim() || !newFloorCode.trim()) {
      setFloorError('Informe o nome e a sigla curta do andar (ex: 5º Andar e 05).');
      return;
    }
    setFloorError('');
    onAddFloor({
      id: `fl-${Date.now()}`,
      name: newFloorName.trim(),
      code: newFloorCode.trim().toUpperCase(),
      order: Number(newFloorOrder) || 0,
    });
    setNewFloorName('');
    setNewFloorCode('');
    setNewFloorOrder((prev) => prev + 1);
  };

  const handleRemoveFloor = (floorId: string) => {
    const count = extinguishers.filter((e) => e.floorId === floorId).length;
    if (count > 0) {
      setFloorError(
        `Não é possível excluir este andar enquanto houver ${count} extintor(es) vinculado(s) a ele.`
      );
      return;
    }
    setFloorError('');
    onDeleteFloor(floorId);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cfg-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-lg w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 id="cfg-modal-title" className="text-base font-semibold text-slate-900">
              Configurações do Prédio e Andares
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Dados do edifício, periodicidade do Nível 1 e estrutura de pavimentos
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

        <div className="p-6 overflow-y-auto space-y-6">
          {/* Building Config Form */}
          <form onSubmit={handleSaveBuilding} className="space-y-4">
            <h3 className="text-xs font-semibold text-slate-900">Identificação do Edifício</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nome do Prédio / Condomínio
                </label>
                <input
                  type="text"
                  value={buildingName}
                  onChange={(e) => setBuildingName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-red-700"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Endereço
                </label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-red-700"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Número do AVCB / CLCB
                </label>
                <input
                  type="text"
                  value={avcbNumber}
                  onChange={(e) => setAvcbNumber(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md focus:outline-none focus:border-red-700"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Validade do AVCB
                </label>
                <input
                  type="date"
                  value={avcbExpiration}
                  onChange={(e) => setAvcbExpiration(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md focus:outline-none focus:border-red-700"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Periodicidade da Inspeção Nível 1 (Visual)
                </label>
                <select
                  value={level1FrequencyDays}
                  onChange={(e) =>
                    setLevel1FrequencyDays(Number(e.target.value) as Level1FrequencyDays)
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:border-red-700"
                >
                  <option value={30}>Mensal (a cada 30 dias — padrão NBR 12962)</option>
                  <option value={90}>Trimestral (a cada 90 dias)</option>
                  <option value={180}>Semestral (a cada 180 dias)</option>
                  <option value={365}>Anual (a cada 365 dias)</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-md transition-colors"
              >
                Salvar Dados do Prédio
              </button>
            </div>
          </form>

          {/* Floors Management */}
          <div className="pt-5 border-t border-slate-200 space-y-4">
            <h3 className="text-xs font-semibold text-slate-900">
              Andares / Pavimentos Cadastrados
            </h3>

            {floorError && (
              <div className="p-2.5 text-xs text-red-800 bg-red-50 border border-red-200 rounded">
                {floorError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end bg-slate-50 p-3 rounded-md border border-slate-200">
              <div className="sm:col-span-5">
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Nome do Andar
                </label>
                <input
                  type="text"
                  value={newFloorName}
                  onChange={(e) => setNewFloorName(e.target.value)}
                  placeholder="Ex: 5º Andar"
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Sigla
                </label>
                <input
                  type="text"
                  value={newFloorCode}
                  onChange={(e) => setNewFloorCode(e.target.value)}
                  placeholder="05"
                  maxLength={5}
                  className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Ordem
                </label>
                <input
                  type="number"
                  value={newFloorOrder}
                  onChange={(e) => setNewFloorOrder(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded"
                />
              </div>
              <div className="sm:col-span-3">
                <button
                  type="button"
                  onClick={handleCreateFloor}
                  className="w-full inline-flex items-center justify-center gap-1 px-3 py-1.5 text-xs font-medium text-white bg-red-700 hover:bg-red-800 rounded transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Adicionar
                </button>
              </div>
            </div>

            <div className="border border-slate-200 rounded-md divide-y divide-slate-100">
              {sortedFloors.map((floor) => {
                const count = extinguishers.filter((e) => e.floorId === floor.id).length;
                return (
                  <div
                    key={floor.id}
                    className="px-3.5 py-2.5 flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono font-semibold text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded w-9 text-center">
                        {floor.code}
                      </span>
                      <span className="font-medium text-slate-900">{floor.name}</span>
                      <span className="text-slate-400">·</span>
                      <span className="text-slate-500 tabular-nums">
                        {count} {count === 1 ? 'extintor' : 'extintores'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveFloor(floor.id)}
                      aria-label={`Remover ${floor.name}`}
                      className="p-1 text-slate-400 hover:text-red-700 rounded"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Local Data Reset */}
          <div className="pt-4 border-t border-slate-200 flex items-center justify-between gap-4">
            <div className="text-xs text-slate-500">
              Os dados são salvos localmente no navegador deste dispositivo.
            </div>
            {confirmReset ? (
              <button
                type="button"
                onClick={() => {
                  onResetDemoData();
                  setConfirmReset(false);
                  onClose();
                }}
                className="px-3 py-1.5 text-xs font-medium text-white bg-red-700 hover:bg-red-800 rounded"
              >
                Confirmar restauração
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="text-xs font-medium text-slate-600 hover:text-red-700 whitespace-nowrap"
              >
                Restaurar dados de exemplo
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
