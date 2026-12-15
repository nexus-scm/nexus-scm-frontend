import React, { useEffect, useRef, useState } from 'react';
import {
  GitBranch,
  Link2,
  Lock,
  Pause,
  Play,
  Plus,
  Save,
  Trash2,
  Zap,
} from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Tabs } from '../../components/common/Tabs';
import type { WorkflowCanvasEdge, WorkflowCanvasNode } from '../../types/domain';
import { useApp } from '../../app/AppContext';

const NODE_WIDTH = 220;
const NODE_HEIGHT = 86;

const NODE_STYLES: Record<WorkflowCanvasNode['type'], { label: string; border: string; header: string }> = {
  TRIGGER: {
    label: 'Kafka Trigger',
    border: 'border-brand-primary/50',
    header: 'text-brand-primary dark:text-dark-primary',
  },
  CONDITION: {
    label: 'Condition Gate',
    border: 'border-amber-500/50',
    header: 'text-[#9A5500] dark:text-amber-400',
  },
  APPROVAL: {
    label: 'Human Approval',
    border: 'border-violet-500/50',
    header: 'text-violet-700 dark:text-violet-300',
  },
  ACTION: {
    label: 'Automated Action',
    border: 'border-emerald-500/50',
    header: 'text-[#137333] dark:text-emerald-400',
  },
};

function bumpSemverMinor(ver: string): string {
  const match = ver.match(/^v?(\d+)\.(\d+)$/);
  if (!match) return 'v1.1';
  return `v${match[1]}.${Number(match[2]) + 1}`;
}

export const WorkflowsPage: React.FC = () => {
  const {
    workflows,
    workflowGraph,
    workflowVersion,
    hasPermission,
    toggleWorkflowRule,
    saveWorkflowGraph,
    simulateWorkflowGraph,
    notify,
  } = useApp();

  const canManage = hasPermission('WORKFLOW.MANAGE');

  const [tab, setTab] = useState<'CANVAS' | 'REGISTRY'>('CANVAS');
  const [version, setVersion] = useState(workflowVersion || 'v2.5');
  const [nodes, setNodes] = useState<WorkflowCanvasNode[]>(workflowGraph.nodes);
  const [edges, setEdges] = useState<WorkflowCanvasEdge[]>(workflowGraph.edges);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(workflowGraph.nodes[0]?.id ?? null);
  const [connectTargetId, setConnectTargetId] = useState<string>('');
  const [connectLabel, setConnectLabel] = useState<string>('next');
  const [activeSimNodeId, setActiveSimNodeId] = useState<string | null>(null);
  const [isSimulating, setIsSimulating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const canvasRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{ id: string; offsetX: number; offsetY: number } | null>(null);

  useEffect(() => {
    setNodes(workflowGraph.nodes);
    setEdges(workflowGraph.edges);
    setSelectedNodeId((prev) =>
      prev && workflowGraph.nodes.some((n) => n.id === prev) ? prev : (workflowGraph.nodes[0]?.id ?? null)
    );
  }, [workflowGraph]);

  useEffect(() => {
    if (workflowVersion) setVersion(workflowVersion);
  }, [workflowVersion]);

  const selectedNode = nodes.find((n) => n.id === selectedNodeId) ?? null;

  const handlePointerDownNode = (e: React.PointerEvent, node: WorkflowCanvasNode) => {
    if (!canManage) {
      setSelectedNodeId(node.id);
      return;
    }
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    setSelectedNodeId(node.id);
    dragRef.current = {
      id: node.id,
      offsetX: e.clientX - rect.left - node.x,
      offsetY: e.clientY - rect.top - node.y,
    };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMoveNode = (e: React.PointerEvent) => {
    if (!dragRef.current || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const nx = Math.max(12, Math.min(rect.width - NODE_WIDTH - 12, e.clientX - rect.left - dragRef.current.offsetX));
    const ny = Math.max(12, Math.min(rect.height - NODE_HEIGHT - 12, e.clientY - rect.top - dragRef.current.offsetY));
    const targetId = dragRef.current.id;
    setNodes((prev) => prev.map((n) => (n.id === targetId ? { ...n, x: Math.round(nx), y: Math.round(ny) } : n)));
  };

  const handlePointerUpNode = () => {
    dragRef.current = null;
  };

  const addNode = (type: WorkflowCanvasNode['type']) => {
    if (!canManage) return;
    const id = `n-${Date.now()}`;
    const newNode: WorkflowCanvasNode = {
      id,
      type,
      title:
        type === 'TRIGGER'
          ? 'New Kafka Topic'
          : type === 'CONDITION'
          ? 'SLA / Value Check'
          : type === 'APPROVAL'
          ? 'Ops Manager Gate'
          : 'Dispatch / Notify',
      subtitle: type === 'TRIGGER' ? 'nexus.ims.inventory.v1' : 'Automation Step',
      config: type === 'CONDITION' ? 'available <= reorderPoint' : 'Execute downstream handler',
      x: 100 + ((nodes.length * 48) % 520),
      y: 60 + ((nodes.length * 36) % 220),
    };
    setNodes((prev) => [...prev, newNode]);
    setSelectedNodeId(id);
  };

  const deleteSelectedNode = () => {
    if (!selectedNodeId || !canManage) return;
    setNodes((prev) => prev.filter((n) => n.id !== selectedNodeId));
    setEdges((prev) => prev.filter((e) => e.from !== selectedNodeId && e.to !== selectedNodeId));
    setSelectedNodeId(null);
  };

  const addEdgeFromSelected = () => {
    if (!selectedNodeId || !connectTargetId || selectedNodeId === connectTargetId || !canManage) return;
    const exists = edges.some((e) => e.from === selectedNodeId && e.to === connectTargetId);
    if (exists) return;
    setEdges((prev) => [
      ...prev,
      { id: `e-${Date.now()}`, from: selectedNodeId, to: connectTargetId, label: connectLabel.trim() || 'next' },
    ]);
    setConnectTargetId('');
  };

  const runSimulation = async () => {
    if (nodes.length === 0 || isSimulating) return;
    setIsSimulating(true);
    const serverPath = await simulateWorkflowGraph();
    const orderedIds = serverPath.length > 0 ? serverPath : nodes.map((n) => n.id);
    orderedIds.forEach((nid, idx) => {
      window.setTimeout(() => {
        setActiveSimNodeId(nid);
        if (idx === orderedIds.length - 1) {
          window.setTimeout(() => {
            setActiveSimNodeId(null);
            setIsSimulating(false);
            notify('Workflow Trace Passed', `Simulated Kafka event traversed ${orderedIds.length} nodes cleanly.`, 'success');
          }, 650);
        }
      }, idx * 520);
    });
  };

  const handleSavePublish = async () => {
    if (!canManage || isSaving) return;
    setIsSaving(true);
    const next = bumpSemverMinor(version);
    const ok = await saveWorkflowGraph({ nodes, edges }, next);
    setIsSaving(false);
    if (ok) {
      setVersion(next);
      notify('Workflow Canvas Published', `Saved topology (${nodes.length} nodes) & published ${next}.`, 'success');
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Visual Workflow Automation Engine"
        subtitle="Drag-and-drop Kafka event topology builder with live path simulation, human approval gates, and rules registry"
        breadcrumbs={[{ label: 'Intelligence & Automation' }, { label: 'Workflow Engine' }]}
        actions={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={runSimulation}
              disabled={isSimulating || nodes.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium hover:bg-light-surface-container-low disabled:opacity-40 whitespace-nowrap"
            >
              <Zap className="w-3.5 h-3.5 text-brand-primary" />
              {isSimulating ? 'Simulating...' : 'Test Run Event'}
            </button>
            <button
              type="button"
              disabled={!canManage || isSaving}
              onClick={handleSavePublish}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-brand-primary text-white text-xs font-medium hover:bg-brand-secondary disabled:opacity-40 whitespace-nowrap"
            >
              {canManage ? <Save className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
              {isSaving ? 'Publishing...' : `Save & Publish ${version}`}
            </button>
          </div>
        }
      />

      <Tabs
        activeTab={tab}
        onChange={(id) => setTab(id as 'CANVAS' | 'REGISTRY')}
        tabs={[
          { id: 'CANVAS', label: 'Visual Drag-and-Drop Canvas', count: nodes.length },
          { id: 'REGISTRY', label: 'Deployed Rules Registry', count: workflows.length },
        ]}
      />

      {tab === 'CANVAS' ? (
        <div className="grid grid-cols-1 xl:grid-cols-4 gap-5">
          {/* Interactive Node Canvas */}
          <div className="xl:col-span-3 bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-lg overflow-hidden flex flex-col">
            <div className="px-4 py-2.5 border-b border-light-outline-variant dark:border-dark-outline-variant flex flex-wrap items-center justify-between gap-2 bg-light-surface-container-low dark:bg-dark-surface-container-low">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-semibold text-light-on-surface-variant mr-1">Add Node:</span>
                {(['TRIGGER', 'CONDITION', 'APPROVAL', 'ACTION'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    disabled={!canManage}
                    onClick={() => addNode(t)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-xs font-medium hover:border-brand-primary disabled:opacity-40 whitespace-nowrap"
                  >
                    <Plus className="w-3 h-3" /> {NODE_STYLES[t].label}
                  </button>
                ))}
              </div>
              <span className="text-[11px] text-light-on-surface-variant">
                Drag nodes to reposition · Click any node to edit or connect edges
              </span>
            </div>

            <div className="overflow-x-auto">
              <div
                ref={canvasRef}
                className="relative min-w-[980px] h-[430px] select-none bg-light-surface dark:bg-dark-surface"
                style={{
                  backgroundImage: 'radial-gradient(circle, rgba(100,116,139,0.22) 1px, transparent 1px)',
                  backgroundSize: '20px 20px',
                }}
              >
                {/* SVG Bezier Edge Connectors */}
                <svg className="absolute inset-0 w-full h-full pointer-events-none">
                  <defs>
                    <marker id="wf-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                      <path d="M 0 1 L 10 5 L 0 9 z" fill="#64748B" />
                    </marker>
                  </defs>
                  {edges.map((edge) => {
                    const from = nodes.find((n) => n.id === edge.from);
                    const to = nodes.find((n) => n.id === edge.to);
                    if (!from || !to) return null;
                    const x1 = from.x + NODE_WIDTH;
                    const y1 = from.y + NODE_HEIGHT / 2;
                    const x2 = to.x;
                    const y2 = to.y + NODE_HEIGHT / 2;
                    const midX = (x1 + x2) / 2;
                    const pathD = `M ${x1} ${y1} C ${midX} ${y1}, ${midX} ${y2}, ${x2} ${y2}`;
                    const isLit = activeSimNodeId === edge.to || activeSimNodeId === edge.from;
                    return (
                      <g key={edge.id}>
                        <path
                          d={pathD}
                          fill="none"
                          stroke={isLit ? '#1A73E8' : '#94A3B8'}
                          strokeWidth={isLit ? 2.5 : 1.75}
                          markerEnd="url(#wf-arrow)"
                        />
                        {edge.label && (
                          <text
                            x={midX}
                            y={(y1 + y2) / 2 - 6}
                            textAnchor="middle"
                            className="fill-slate-500 dark:fill-slate-400 font-mono text-[10px]"
                          >
                            {edge.label}
                          </text>
                        )}
                      </g>
                    );
                  })}
                </svg>

                {/* Draggable Nodes */}
                {nodes.map((node) => {
                  const style = NODE_STYLES[node.type];
                  const isSelected = selectedNodeId === node.id;
                  const isSimLit = activeSimNodeId === node.id;
                  return (
                    <div
                      key={node.id}
                      onPointerDown={(e) => handlePointerDownNode(e, node)}
                      onPointerMove={handlePointerMoveNode}
                      onPointerUp={handlePointerUpNode}
                      style={{
                        left: node.x,
                        top: node.y,
                        width: NODE_WIDTH,
                        height: NODE_HEIGHT,
                      }}
                      className={`absolute rounded-lg border p-3 bg-light-surface-container-lowest dark:bg-dark-surface-container shadow-sm ${
                        canManage ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'
                      } ${style.border} ${
                        isSimLit
                          ? 'ring-2 ring-brand-primary shadow-md'
                          : isSelected
                          ? 'ring-2 ring-brand-primary/70'
                          : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className={`text-[10px] font-semibold ${style.header}`}>{style.label}</span>
                        <GitBranch className="w-3 h-3 text-light-on-surface-variant" />
                      </div>
                      <div className="font-semibold text-xs truncate mt-0.5">{node.title}</div>
                      <div className="font-mono text-[10px] text-light-on-surface-variant truncate mt-1">
                        {node.config}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Node Inspector & Edge Connector Panel */}
          <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-4 space-y-4">
            <div className="pb-2 border-b border-light-outline-variant dark:border-dark-outline-variant">
              <h3 className="font-headline text-sm font-semibold">Node Inspector</h3>
              <p className="text-xs text-light-on-surface-variant">Configure selected block &amp; outgoing links</p>
            </div>

            {!selectedNode ? (
              <p className="text-xs text-light-on-surface-variant">Click any node on the canvas to inspect or edit.</p>
            ) : (
              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-medium mb-1">Node Title</label>
                  <input
                    disabled={!canManage}
                    value={selectedNode.title}
                    onChange={(e) =>
                      setNodes((prev) => prev.map((n) => (n.id === selectedNode.id ? { ...n, title: e.target.value } : n)))
                    }
                    className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">Kafka Topic / Subtype</label>
                  <input
                    disabled={!canManage}
                    value={selectedNode.subtitle}
                    onChange={(e) =>
                      setNodes((prev) => prev.map((n) => (n.id === selectedNode.id ? { ...n, subtitle: e.target.value } : n)))
                    }
                    className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-2.5 py-1.5 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">Rule Expression / Payload</label>
                  <textarea
                    rows={2}
                    disabled={!canManage}
                    value={selectedNode.config}
                    onChange={(e) =>
                      setNodes((prev) => prev.map((n) => (n.id === selectedNode.id ? { ...n, config: e.target.value } : n)))
                    }
                    className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-2.5 py-1.5 font-mono"
                  />
                </div>

                {/* Connect Edge Control */}
                <div className="pt-2 border-t border-light-outline-variant dark:border-dark-outline-variant space-y-2">
                  <div className="font-semibold flex items-center gap-1">
                    <Link2 className="w-3.5 h-3.5 text-brand-primary" /> Connect To Node
                  </div>
                  <select
                    disabled={!canManage}
                    value={connectTargetId}
                    onChange={(e) => setConnectTargetId(e.target.value)}
                    className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-2 py-1.5"
                  >
                    <option value="">Select destination node...</option>
                    {nodes
                      .filter((n) => n.id !== selectedNode.id)
                      .map((n) => (
                        <option key={n.id} value={n.id}>
                          {n.title}
                        </option>
                      ))}
                  </select>
                  <div className="flex gap-1.5">
                    <input
                      disabled={!canManage}
                      value={connectLabel}
                      onChange={(e) => setConnectLabel(e.target.value)}
                      placeholder="Edge label"
                      className="flex-1 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-2 py-1 font-mono"
                    />
                    <button
                      type="button"
                      disabled={!canManage || !connectTargetId}
                      onClick={addEdgeFromSelected}
                      className="px-2.5 py-1 rounded-md bg-brand-primary text-white font-medium disabled:opacity-40 whitespace-nowrap"
                    >
                      Link
                    </button>
                  </div>
                </div>

                <div className="pt-2 border-t border-light-outline-variant dark:border-dark-outline-variant">
                  <button
                    type="button"
                    disabled={!canManage}
                    onClick={deleteSelectedNode}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md border border-error/40 text-error font-medium hover:bg-error-container/50 disabled:opacity-40"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Remove Node
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-lg overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead className="bg-light-surface-container-low dark:bg-dark-surface-container-low text-xs font-semibold text-light-on-surface-variant border-b border-light-outline-variant dark:border-dark-outline-variant">
              <tr>
                <th className="px-4 py-2.5">Rule Name</th>
                <th className="px-4 py-2.5">Event Topic</th>
                <th className="px-4 py-2.5">Condition</th>
                <th className="px-4 py-2.5">Action</th>
                <th className="px-4 py-2.5 text-right">Runs</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5 text-right">Control</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
              {workflows.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-3 font-medium">{r.name}</td>
                  <td className="px-4 py-3 font-mono text-xs text-brand-primary dark:text-dark-primary whitespace-nowrap">{r.trigger}</td>
                  <td className="px-4 py-3 font-mono text-xs">{r.condition}</td>
                  <td className="px-4 py-3 text-xs">{r.action}</td>
                  <td className="px-4 py-3 text-right tabular-nums text-xs">{r.executions}</td>
                  <td className="px-4 py-3"><StatusBadge status={r.status} /></td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      disabled={!canManage}
                      onClick={async () => {
                        const ok = await toggleWorkflowRule(r.id);
                        if (ok) {
                          notify('Rule Updated', `${r.name} is now ${r.status === 'PUBLISHED' ? 'PAUSED' : 'PUBLISHED'}.`, 'info');
                        }
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium hover:bg-light-surface-container-low disabled:opacity-40 whitespace-nowrap"
                    >
                      {r.status === 'PUBLISHED' ? <><Pause className="w-3 h-3" /> Pause</> : <><Play className="w-3 h-3" /> Enable</>}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
