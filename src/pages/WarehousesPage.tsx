import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Play } from 'lucide-react';
import { warehouseApi } from '../api/services';
import { extractApiError } from '../api/client';
import type { WarehouseDto, WaveDto } from '../types/api';
import { EmptyState, ErrorBanner, LoadingState, Modal, StatusBadge } from '../components/ui/Components';

export const WarehousesPage: React.FC = () => {
  const [warehouses, setWarehouses] = useState<WarehouseDto[]>([]);
  const [selectedWh, setSelectedWh] = useState<WarehouseDto | null>(null);
  const [waves, setWaves] = useState<WaveDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [zonesCount, setZonesCount] = useState(4);
  const [pickStrategy, setPickStrategy] = useState('FIFO');

  const loadWarehouses = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await warehouseApi.list();
      setWarehouses(res.content);
      if (res.content.length > 0 && !selectedWh) {
        setSelectedWh(res.content[0]);
      }
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  }, [selectedWh]);

  const loadWaves = useCallback(async (whId: string) => {
    try {
      const res = await warehouseApi.listWaves(whId);
      setWaves(res.content);
    } catch (err) {
      setError(extractApiError(err));
    }
  }, []);

  useEffect(() => {
    void loadWarehouses();
  }, [loadWarehouses]);

  useEffect(() => {
    if (selectedWh) void loadWaves(selectedWh.id);
  }, [selectedWh, loadWaves]);

  const handleCreateWarehouse = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await warehouseApi.create({ code, name, zonesCount, pickStrategy });
      setModalOpen(false);
      setCode('');
      setName('');
      await loadWarehouses();
    } catch (err) {
      setError(extractApiError(err));
    }
  };

  const handleCreateWave = async () => {
    if (!selectedWh) return;
    try {
      await warehouseApi.createWave(selectedWh.id, { orderCount: 10 });
      await loadWaves(selectedWh.id);
    } catch (err) {
      setError(extractApiError(err));
    }
  };

  const handleReleaseWave = async (waveId: string) => {
    if (!selectedWh) return;
    try {
      await warehouseApi.releaseWave(selectedWh.id, waveId);
      await loadWaves(selectedWh.id);
    } catch (err) {
      setError(extractApiError(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-white">Warehouse Management (WMS)</h1>
          <p className="text-sm text-slate-400 mt-1">Fulfillment centers, pick strategies, and wave release operations</p>
        </div>
        <button
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-medium text-white"
        >
          <Plus className="w-4 h-4" />
          Add Warehouse
        </button>
      </div>

      {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}

      {loading ? (
        <LoadingState />
      ) : warehouses.length === 0 ? (
        <EmptyState title="No warehouses configured" subtitle="Add a warehouse to manage inventory, GRNs, and picking waves." />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="space-y-3">
            {warehouses.map((w) => (
              <button
                key={w.id}
                onClick={() => setSelectedWh(w)}
                className={`w-full text-left p-4 rounded-xl border transition-colors ${
                  selectedWh?.id === w.id
                    ? 'bg-indigo-600/15 border-indigo-500/40'
                    : 'bg-slate-900 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs text-indigo-300">{w.code}</span>
                  <span className="text-xs text-slate-400">{w.pickStrategy}</span>
                </div>
                <div className="font-medium text-slate-100 mt-1">{w.name}</div>
                <div className="text-xs text-slate-400 mt-1">{w.zonesCount} Zones</div>
              </button>
            ))}
          </div>

          <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-white">
                Picking Waves {selectedWh ? `— ${selectedWh.name}` : ''}
              </h2>
              {selectedWh && (
                <button
                  onClick={() => void handleCreateWave()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Plan Wave
                </button>
              )}
            </div>

            {waves.length === 0 ? (
              <EmptyState title="No picking waves" subtitle="Plan a wave to group allocated orders for picking." />
            ) : (
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-950/60 text-xs uppercase text-slate-400">
                  <tr>
                    <th className="px-4 py-2.5">Wave #</th>
                    <th className="px-4 py-2.5">Orders</th>
                    <th className="px-4 py-2.5">Status</th>
                    <th className="px-4 py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {waves.map((wv) => (
                    <tr key={wv.id}>
                      <td className="px-4 py-2.5 font-mono text-xs text-indigo-300">{wv.waveNumber}</td>
                      <td className="px-4 py-2.5 text-slate-200">{wv.orderCount}</td>
                      <td className="px-4 py-2.5"><StatusBadge value={wv.status} /></td>
                      <td className="px-4 py-2.5 text-right">
                        {wv.status === 'PLANNED' && (
                          <button
                            onClick={() => void handleReleaseWave(wv.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-600/20 text-emerald-300 hover:bg-emerald-600/40 text-xs"
                          >
                            <Play className="w-3 h-3" />
                            Release
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      <Modal open={modalOpen} title="Add Warehouse" onClose={() => setModalOpen(false)}>
        <form onSubmit={handleCreateWarehouse} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Code</label>
              <input required value={code} onChange={(e) => setCode(e.target.value)} placeholder="WH-EAST-01" className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Pick Strategy</label>
              <select value={pickStrategy} onChange={(e) => setPickStrategy(e.target.value)} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm">
                <option value="FIFO">FIFO</option>
                <option value="FEFO">FEFO</option>
                <option value="LIFO">LIFO</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Name</label>
            <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="East Coast Fulfillment Center" className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Zones Count</label>
            <input type="number" min={1} value={zonesCount} onChange={(e) => setZonesCount(Number(e.target.value))} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-lg bg-slate-800 text-xs">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-medium text-white">Create Warehouse</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
