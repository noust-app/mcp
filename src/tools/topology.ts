// Copyright (c) 2026 Lucas Vazzoller Marangoni (Noust.app). All rights reserved.

import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { WorkspaceReader } from '../workspace/WorkspaceReader.js';
import type { BridgeServer } from '../bridge/BridgeServer.js';
import type {
    CreateTopologyPayload,
    DeleteTopologyPayload,
    DeleteTopologyResult,
    FocusTopologyPayload,
    FocusTopologyResult,
    GetTopologyPayload,
    ListTopologiesPayload,
    ListTopologiesResult,
    UpdateTopologyPayload
} from '../bridge/types.js';

const OFFLINE_MUTATION_MESSAGE =
    'Interactive Topology actions require Noust to be running in your browser with the local WebSocket bridge connected (localhost:8421).\n' +
    'Please verify that Noust is open, Topology is enabled in Settings, File System Sync is configured, and the MCP Bridge is enabled in the Agent panel.';

async function getOfflineErrorMessage(bridge?: BridgeServer): Promise<string> {
    if (bridge) {
        return await bridge.getConnectionDiagnostic();
    }
    return OFFLINE_MUTATION_MESSAGE;
}

const HexColorSchema = z.string().regex(/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/, 'Expected hex color like #3b82f6');
const LayoutModeSchema = z.enum(['horizontal', 'vertical', 'clustered', 'radial']);
const NodeShapeSchema = z.enum(['card', 'circle', 'octagon']);
const HandleSideSchema = z.enum(['top', 'right', 'bottom', 'left']);
const RelativeSideSchema = z.enum(['left', 'right', 'above', 'below']);

const LabelSpecSchema = z.object({
    id: z.string().min(1).optional().describe('Existing label ID when updating; omit to create.'),
    key: z.string().min(1).optional().describe('Short temporary alias so nodes in the same call can reference this label.'),
    label: z.string().min(1).describe('Label text.'),
    color: HexColorSchema.describe('Hex color (e.g. "#3b82f6").')
});

const ClusterSpecSchema = z.object({
    id: z.string().min(1).optional().describe('Existing cluster ID when updating; omit to create.'),
    key: z.string().min(1).optional().describe('Short temporary alias so nodes in the same call can join this cluster.'),
    title: z.string().min(1).describe('Cluster title.'),
    color: HexColorSchema.describe('Hex color for cluster border/background (e.g. "#8b5cf6").'),
    collapsed: z.boolean().optional().describe('Whether the cluster is collapsed.'),
    linkedNoteIds: z.array(z.string().min(1)).optional().describe('Domain-qualified humanIDs (e.g. "1A1") or system IDs of notes linked to this cluster.')
});

const NodeRelativeSchema = z.object({
    anchorNodeId: z.string().min(1).describe('ID, key, or title of the reference node.'),
    side: RelativeSideSchema.describe('Side relative to anchor node: left, right, above, or below.'),
    gap: z.number().min(20).max(600).optional().describe('Optional pixel gap (default 72).')
});

const NodeSpecSchema = z.object({
    id: z.string().min(1).optional().describe('Existing node ID when updating; omit to create.'),
    key: z.string().min(1).optional().describe('Short temporary alias so edges or relative moves in the same call can reference this node.'),
    title: z.string().min(1).optional().describe('Node title (required when creating a new node).'),
    type: z.string().min(1).optional().describe('Semantic node type (e.g. "gateway", "client", "database", "cloud", "actor", "default").'),
    shape: NodeShapeSchema.optional().describe('Visual shape: "card" (160x80), "circle" (100x100), or "octagon" (110x110).'),
    clusterId: z.string().min(1).nullable().optional().describe('Cluster ID/key/title to assign node to, or null to detach from cluster.'),
    labelIds: z.array(z.string().min(1)).max(4).optional().describe('Up to 4 label IDs/keys/names to assign to this node.'),
    linkedNoteIds: z.array(z.string().min(1)).optional().describe('Domain-qualified humanIDs (e.g. "1A1") or system IDs of notes linked to this node.'),
    representedNoteId: z.string().min(1).nullable().optional().describe('Single note represented by this node (unique per diagram), or null to clear.'),
    pinned: z.boolean().optional().describe('Whether node position is pinned.'),
    x: z.number().optional().describe('Optional explicit X coordinate.'),
    y: z.number().optional().describe('Optional explicit Y coordinate.'),
    relativeTo: NodeRelativeSchema.optional().describe('Reposition this node cleanly relative to another node without overlaps.')
});

const EdgeSpecSchema = z.object({
    id: z.string().min(1).optional().describe('Existing edge ID when updating; omit to create.'),
    sourceNodeId: z.string().min(1).describe('Source node ID, key, or title.'),
    targetNodeId: z.string().min(1).describe('Target node ID, key, or title.'),
    label: z.string().optional().describe('Optional connection label (e.g. "HTTPS", "SQL", "Events").'),
    sourceHandle: HandleSideSchema.optional().describe('Optional source handle side (auto-calculated if omitted).'),
    targetHandle: HandleSideSchema.optional().describe('Optional target handle side (auto-calculated if omitted).')
});

/**
 * Registers all Noust Topology MCP tools onto the given server instance.
 */
export function registerTopologyTools(server: McpServer, reader: WorkspaceReader, bridge?: BridgeServer): void {
    // 1. list_topologies
    server.registerTool(
        'list_topologies',
        {
            title: 'List Topology Diagrams',
            description:
                'Lists all Topology diagrams in the workspace with counts of nodes, edges, clusters, labels, and legend visibility.',
            inputSchema: {
                workspace: z.string().optional().describe('Optional target workspace name or ID when multiple browser tabs are connected.')
            }
        },
        async ({ workspace }) => {
            if (bridge && bridge.isConnected()) {
                try {
                    const result = await bridge.dispatchAction<ListTopologiesPayload, ListTopologiesResult>(
                        'list_topologies',
                        {},
                        undefined,
                        workspace
                    );
                    return {
                        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }]
                    };
                } catch (err: unknown) {
                    const msg = err instanceof Error ? err.message : String(err);
                    return { content: [{ type: 'text', text: `Failed to list topologies: ${msg}` }], isError: true };
                }
            }

            try {
                const diagrams = await reader.getTopologies();
                return {
                    content: [{ type: 'text', text: JSON.stringify({ activeTopologyId: null, diagrams }, null, 2) }]
                };
            } catch (err: unknown) {
                const msg = err instanceof Error ? err.message : String(err);
                return { content: [{ type: 'text', text: `Failed to read topologies offline: ${msg}` }], isError: true };
            }
        }
    );

    // 2. get_topology
    server.registerTool(
        'get_topology',
        {
            title: 'Get Topology Diagram Details',
            description:
                'Returns the complete structure of a Topology diagram: nodes (shape, title, coordinates, cluster, labels, linked/represented notes), edges (labels, handles), clusters, labels, and legend.',
            inputSchema: {
                diagramId: z.string().min(1).describe('ID of the Topology diagram to inspect.'),
                workspace: z.string().optional().describe('Optional target workspace name or ID.')
            }
        },
        async ({ diagramId, workspace }) => {
            if (bridge && bridge.isConnected()) {
                try {
                    const result = await bridge.dispatchAction<GetTopologyPayload, Record<string, unknown>>(
                        'get_topology',
                        { diagramId },
                        undefined,
                        workspace
                    );
                    return {
                        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }]
                    };
                } catch (err: unknown) {
                    const msg = err instanceof Error ? err.message : String(err);
                    return { content: [{ type: 'text', text: `Failed to get topology: ${msg}` }], isError: true };
                }
            }

            try {
                const found = await reader.getTopologyById(diagramId);
                if (!found) {
                    return { content: [{ type: 'text', text: `Topology diagram "${diagramId}" not found.` }], isError: true };
                }
                return {
                    content: [{ type: 'text', text: JSON.stringify(found, null, 2) }]
                };
            } catch (err: unknown) {
                const msg = err instanceof Error ? err.message : String(err);
                return { content: [{ type: 'text', text: `Failed to read topology offline: ${msg}` }], isError: true };
            }
        }
    );

    // 3. create_topology
    server.registerTool(
        'create_topology',
        {
            title: 'Create Complete Topology Diagram',
            description:
                'Creates a complete, cleanly aligned, collision-free Topology diagram in a single call. ' +
                'Supports labels (with hex colors, max 4 per node), colored clusters (auto-sized around member nodes), ' +
                'nodes with shapes ("card", "circle", "octagon"), labeled connections with smart handles, linked/represented notes (using domain-qualified humanIDs like "1A1"), ' +
                'legend visibility, and automatic layout ("horizontal", "vertical", "clustered", or "radial"). ' +
                'Assign short "key" strings to labels, clusters, and nodes so edges and assignments can reference them in the same call.',
            inputSchema: {
                title: z.string().min(1).describe('Diagram title.'),
                layout: LayoutModeSchema.optional().describe('Auto-layout algorithm: "horizontal", "vertical", "clustered", or "radial". Defaults to "clustered" if clusters are present, else "horizontal".'),
                legendVisible: z.boolean().optional().describe('Whether to display the diagram legend.'),
                labels: z.array(LabelSpecSchema).optional().describe('Color-coded labels to create for this diagram.'),
                clusters: z.array(ClusterSpecSchema).optional().describe('Colored grouping clusters to create.'),
                nodes: z.array(NodeSpecSchema).optional().describe('Nodes to create (shapes: card, circle, octagon).'),
                edges: z.array(EdgeSpecSchema).optional().describe('Directed/labeled connections between nodes.'),
                focus: z.boolean().optional().describe('If true, immediately opens the newly created diagram in Noust.'),
                workspace: z.string().optional().describe('Optional target workspace name or ID.')
            }
        },
        async ({ title, layout, legendVisible, labels, clusters, nodes, edges, focus, workspace }) => {
            if (!bridge || !bridge.isConnected()) {
                return { content: [{ type: 'text', text: await getOfflineErrorMessage(bridge) }], isError: true };
            }

            try {
                const result = await bridge.dispatchAction<CreateTopologyPayload, Record<string, unknown>>(
                    'create_topology',
                    { title, layout, legendVisible, labels, clusters, nodes, edges, focus },
                    undefined,
                    workspace
                );
                return {
                    content: [{ type: 'text', text: JSON.stringify(result, null, 2) }]
                };
            } catch (err: unknown) {
                const msg = err instanceof Error ? err.message : String(err);
                return { content: [{ type: 'text', text: `Failed to create topology: ${msg}` }], isError: true };
            }
        }
    );

    // 4. update_topology
    server.registerTool(
        'update_topology',
        {
            title: 'Update Topology Diagram',
            description:
                'Applies incremental edits to an existing Topology diagram: rename, toggle legend, create/update/delete labels, clusters, nodes, or edges, ' +
                'change node shapes/colors/cluster membership/linked notes, reposition nodes relative to other nodes, or run autoLayout ("horizontal", "vertical", "clustered", "radial") to re-align the entire diagram.',
            inputSchema: {
                diagramId: z.string().min(1).describe('ID of the Topology diagram to update.'),
                title: z.string().min(1).optional().describe('New diagram title.'),
                legendVisible: z.boolean().optional().describe('Show or hide the legend.'),
                upsertLabels: z.array(LabelSpecSchema).optional().describe('Labels to create (omit id) or update (include id).'),
                deleteLabelIds: z.array(z.string().min(1)).optional().describe('Label IDs to delete (automatically removed from nodes).'),
                upsertClusters: z.array(ClusterSpecSchema).optional().describe('Clusters to create or update.'),
                deleteClusterIds: z.array(z.string().min(1)).optional().describe('Cluster IDs to delete (nodes are kept and detached).'),
                upsertNodes: z.array(NodeSpecSchema).optional().describe('Nodes to create, update, re-shape, re-cluster, link notes, or reposition.'),
                deleteNodeIds: z.array(z.string().min(1)).optional().describe('Node IDs to delete (incident edges are automatically removed).'),
                upsertEdges: z.array(EdgeSpecSchema).optional().describe('Edges to create or update.'),
                deleteEdgeIds: z.array(z.string().min(1)).optional().describe('Edge IDs to delete.'),
                autoLayout: LayoutModeSchema.optional().describe('Optional auto-layout pass to re-organize the entire diagram cleanly.'),
                workspace: z.string().optional().describe('Optional target workspace name or ID.')
            }
        },
        async (args) => {
            if (!bridge || !bridge.isConnected()) {
                return { content: [{ type: 'text', text: await getOfflineErrorMessage(bridge) }], isError: true };
            }

            try {
                const { workspace, ...payload } = args;
                const result = await bridge.dispatchAction<UpdateTopologyPayload, Record<string, unknown>>(
                    'update_topology',
                    payload,
                    undefined,
                    workspace
                );
                return {
                    content: [{ type: 'text', text: JSON.stringify(result, null, 2) }]
                };
            } catch (err: unknown) {
                const msg = err instanceof Error ? err.message : String(err);
                return { content: [{ type: 'text', text: `Failed to update topology: ${msg}` }], isError: true };
            }
        }
    );

    // 5. delete_topology
    server.registerTool(
        'delete_topology',
        {
            title: 'Delete Topology Diagram',
            description: 'Permanently deletes a Topology diagram by ID.',
            inputSchema: {
                diagramId: z.string().min(1).describe('ID of the Topology diagram to delete.'),
                workspace: z.string().optional().describe('Optional target workspace name or ID.')
            }
        },
        async ({ diagramId, workspace }) => {
            if (!bridge || !bridge.isConnected()) {
                return { content: [{ type: 'text', text: await getOfflineErrorMessage(bridge) }], isError: true };
            }

            try {
                const result = await bridge.dispatchAction<DeleteTopologyPayload, DeleteTopologyResult>(
                    'delete_topology',
                    { diagramId },
                    undefined,
                    workspace
                );
                return {
                    content: [{ type: 'text', text: JSON.stringify(result, null, 2) }]
                };
            } catch (err: unknown) {
                const msg = err instanceof Error ? err.message : String(err);
                return { content: [{ type: 'text', text: `Failed to delete topology: ${msg}` }], isError: true };
            }
        }
    );

    // 6. focus_topology
    server.registerTool(
        'focus_topology',
        {
            title: 'Focus Topology Diagram in UI',
            description: 'Opens and focuses an existing Topology diagram in the Noust browser UI.',
            inputSchema: {
                diagramId: z.string().min(1).describe('ID of the Topology diagram to open.'),
                workspace: z.string().optional().describe('Optional target workspace name or ID.')
            }
        },
        async ({ diagramId, workspace }) => {
            if (!bridge || !bridge.isConnected()) {
                return { content: [{ type: 'text', text: await getOfflineErrorMessage(bridge) }], isError: true };
            }

            try {
                const result = await bridge.dispatchAction<FocusTopologyPayload, FocusTopologyResult>(
                    'focus_topology',
                    { diagramId },
                    undefined,
                    workspace
                );
                return {
                    content: [{ type: 'text', text: JSON.stringify(result, null, 2) }]
                };
            } catch (err: unknown) {
                const msg = err instanceof Error ? err.message : String(err);
                return { content: [{ type: 'text', text: `Failed to focus topology: ${msg}` }], isError: true };
            }
        }
    );
}
