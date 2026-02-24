import { useEffect, useState, useCallback, useMemo } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  type Node,
  type Edge,
  Position,
  MarkerType,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import dagre from 'dagre';
import { useAppStore } from '../store/app.ts';
import { fetchIssues } from '../api/issues.ts';
import { getStatusColor, STATUS_LABELS } from '../utils/status.ts';
import type { Issue } from '../types/issue.ts';

const NODE_WIDTH = 200;
const NODE_HEIGHT = 60;

function getLayoutedElements(nodes: Node[], edges: Edge[]) {
  const g = new dagre.graphlib.Graph();
  g.setDefaultEdgeLabel(() => ({}));
  g.setGraph({ rankdir: 'TB', nodesep: 30, ranksep: 60 });

  nodes.forEach((node) => {
    g.setNode(node.id, { width: NODE_WIDTH, height: NODE_HEIGHT });
  });
  edges.forEach((edge) => {
    g.setEdge(edge.source, edge.target);
  });

  dagre.layout(g);

  const layoutedNodes = nodes.map((node) => {
    const pos = g.node(node.id);
    return {
      ...node,
      position: { x: pos.x - NODE_WIDTH / 2, y: pos.y - NODE_HEIGHT / 2 },
      targetPosition: Position.Top,
      sourcePosition: Position.Bottom,
    };
  });

  return { nodes: layoutedNodes, edges };
}

export function TreePage() {
  const { navigateToIssue } = useAppStore();
  const [allIssues, setAllIssues] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const result = await fetchIssues({ limit: 500 });
        setAllIssues(result.issues);
      } catch {
        // ignore
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const { nodes, edges } = useMemo(() => {
    const nodes: Node[] = allIssues.map((issue) => ({
      id: issue.id,
      data: {
        label: (
          <div
            className="text-left cursor-pointer"
            style={{ padding: '4px 8px' }}
          >
            <div className="flex items-center gap-1.5 mb-0.5">
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: getStatusColor(issue.status) }}
              />
              <span className="text-[11px] font-mono" style={{ color: 'var(--color-text-tertiary)' }}>#{issue.id}</span>
              <span className="text-[11px]" style={{ color: 'var(--color-text-tertiary)' }}>{STATUS_LABELS[issue.status]}</span>
            </div>
            <p className="text-[12px] truncate leading-tight" style={{ color: 'var(--color-text-primary)' }}>{issue.title}</p>
            {issue.agentType && (
              <span className="text-[10px]" style={{ color: 'var(--color-text-tertiary)' }}>{issue.agentType}</span>
            )}
          </div>
        ),
      },
      position: { x: 0, y: 0 },
      style: {
        width: NODE_WIDTH,
        background: 'var(--color-surface)',
        border: `1px solid ${getStatusColor(issue.status)}33`,
        borderRadius: '8px',
        padding: 0,
      },
    }));

    const issueIds = new Set(allIssues.map((i) => i.id));
    const edges: Edge[] = allIssues
      .filter((i) => i.parentId && issueIds.has(i.parentId))
      .map((i) => ({
        id: `e-${i.parentId}-${i.id}`,
        source: i.parentId!,
        target: i.id,
        type: 'smoothstep',
        markerEnd: { type: MarkerType.ArrowClosed, color: '#5e6ad2' },
        style: { stroke: '#5e6ad244', strokeWidth: 1.5 },
      }));

    if (nodes.length === 0) return { nodes: [], edges: [] };
    return getLayoutedElements(nodes, edges);
  }, [allIssues]);

  const onNodeClick = useCallback(
    (_: React.MouseEvent, node: Node) => {
      navigateToIssue(node.id);
    },
    [navigateToIssue]
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="w-5 h-5 border-2 border-(--color-accent) border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (allIssues.length === 0) {
    return (
      <div className="flex items-center justify-center h-full text-(--color-text-tertiary) text-sm">
        No issues to display
      </div>
    );
  }

  return (
    <div className="h-full w-full">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodeClick={onNodeClick}
        fitView
        fitViewOptions={{ padding: 0.2 }}
        proOptions={{ hideAttribution: true }}
      >
        <Background color="#26262e" gap={20} />
        <Controls className="react-flow__controls" />
      </ReactFlow>
    </div>
  );
}
