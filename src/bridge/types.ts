// Copyright (c) 2025 Lucas Vazzoller Marangoni (Noust.app). All rights reserved.

export const DEFAULT_BRIDGE_PORT = 8421;
export const DEFAULT_BRIDGE_HOST = '127.0.0.1';

/**
 * Supported real-time actions dispatched from MCP to connected Noust client.
 */
export type McpActionType =
    | 'get_status'
    | 'get_note'
    | 'get_document'
    | 'get_objective'
    | 'list_objectives'
    | 'search_workspace'
    | 'create_note'
    | 'update_note'
    | 'move_note'
    | 'delete_note'
    | 'focus_note'
    | 'focus_document'
    | 'create_objective'
    | 'update_objective'
    | 'delete_objective'
    | 'create_document'
    | 'update_document'
    | 'delete_document'
    | 'list_flags'
    | 'create_flag'
    | 'update_flag'
    | 'delete_flag'
    | 'list_intel_links'
    | 'add_intel_link'
    | 'remove_intel_link'
    | 'list_topologies'
    | 'get_topology'
    | 'create_topology'
    | 'update_topology'
    | 'delete_topology'
    | 'focus_topology';

/**
 * Handshake payload sent by the browser client upon connection.
 */
export interface ClientHelloPayload {
    type: 'client:hello';
    workspaceId: string;
    workspaceName: string;
    folderName?: string;
    activeDomainId?: string | number | null;
    token?: string;
}

/**
 * Notification payload sent by browser when active workspace changes.
 */
export interface ClientWorkspaceChangedPayload {
    type: 'client:workspace_changed';
    workspaceId: string;
    workspaceName: string;
    folderName?: string;
    activeDomainId?: string | number | null;
}

/**
 * Handshake response sent by BridgeServer to client.
 */
export interface ServerHelloPayload {
    type: 'server:hello';
    status: 'connected';
    workspacePath: string;
    serverVersion: string;
}

/**
 * Envelope for action requests sent from BridgeServer to browser client.
 */
export interface BridgeActionRequest<T = unknown> {
    id: string;
    action: McpActionType;
    payload: T;
}

/**
 * Envelope for action responses sent from browser client back to BridgeServer.
 */
export interface BridgeActionResponse<R = unknown> {
    id: string;
    success: boolean;
    result?: R;
    error?: string;
}

/**
 * Generic incoming message from browser client.
 */
export type ClientMessage =
    | ClientHelloPayload
    | ClientWorkspaceChangedPayload
    | BridgeActionResponse;

/**
 * Action Payloads & Results
 */

export interface CreateNotePayload {
    title?: string;
    content?: string;
    domainId?: string | number;
    anchorId?: string | number;
    side?: 'left' | 'right' | 'above' | 'below';
    alignment?: 'start' | 'center' | 'end';
    x?: number;
    y?: number;
    width?: number;
    height?: number;
    focus?: boolean;
}

export interface CreateNoteResult {
    noteId: string | number;
    title: string;
    domainId: string | number;
    humanRef?: string;
    x?: number;
    y?: number;
    width?: number;
    height?: number;
}

export interface UpdateNotePayload {
    noteId: string | number;
    title?: string;
    content?: string;
    append?: string;
    width?: number;
    height?: number;
    domainId?: string | number;
}

export interface UpdateNoteResult {
    noteId: string | number;
    updated: boolean;
    width?: number;
    height?: number;
}

export interface MoveNotePayload {
    noteId: string | number;
    anchorId?: string | number;
    side?: 'left' | 'right' | 'above' | 'below';
    alignment?: 'start' | 'center' | 'end';
    x?: number;
    y?: number;
    domainId?: string | number;
}

export interface MoveNoteResult {
    noteId: string | number;
    moved: boolean;
    x: number;
    y: number;
    shiftedCount?: number;
}

export interface DeleteNotePayload {
    noteId: string | number;
    domainId?: string | number;
}

export interface DeleteNoteResult {
    noteId: string | number;
    deleted: boolean;
}

export interface FocusNotePayload {
    noteId: string | number;
}

export interface FocusNoteResult {
    noteId: string | number;
    focused: boolean;
}

export interface FocusDocumentPayload {
    docId: string | number;
}

export interface FocusDocumentResult {
    docId: string | number;
    focused: boolean;
}

export interface GetStatusResult {
    connected: boolean;
    workspaceId: string;
    workspaceName: string;
    activeDomainId?: string | number | null;
    domains: Array<{
        id: string | number;
        title: string;
        noteCount: number;
    }>;
    totalNotes: number;
    totalDocuments: number;
}

export interface CreateObjectivePayload {
    title: string;
    description?: string;
    linkedNoteIds?: (string | number)[];
    flagIds?: string[];
    inPath?: boolean;
    deadline?: string;
    priority?: boolean;
    domainId?: string | number;
}

export interface CreateObjectiveResult {
    objectiveId: string | number;
    title: string;
    domainId: string | number;
    linkedNoteIds: (string | number)[];
    inPath: boolean;
}

export interface UpdateObjectivePayload {
    objectiveId: string | number;
    title?: string;
    description?: string;
    appendDescription?: string;
    done?: boolean;
    toggleDone?: boolean;
    deadline?: string;
    priority?: boolean;
    inPath?: boolean;
    flagIds?: string[];
    linkedNoteIds?: (string | number)[];
    linkNoteIds?: (string | number)[];
    unlinkNoteIds?: (string | number)[];
    domainId?: string | number;
}

export interface UpdateObjectiveResult {
    objectiveId: string | number;
    updated: boolean;
    done?: boolean;
    inPath?: boolean;
}

export interface DeleteObjectivePayload {
    objectiveId: string | number;
    domainId?: string | number;
}

export interface DeleteObjectiveResult {
    objectiveId: string | number;
    deleted: boolean;
}

export interface CreateDocumentPayload {
    title?: string;
    content?: string;
    folderId?: string;
    focus?: boolean;
}

export interface CreateDocumentResult {
    docId: string | number;
    title: string;
    folderId?: string;
    focused: boolean;
}

export interface UpdateDocumentPayload {
    docId: string | number;
    title?: string;
    content?: string;
    append?: string;
}

export interface UpdateDocumentResult {
    docId: string | number;
    updated: boolean;
}

export interface DeleteDocumentPayload {
    docId: string | number;
}

export interface DeleteDocumentResult {
    docId: string | number;
    deleted: boolean;
}

export interface McpFlagItem {
    id: string;
    label: string;
    color: string;
    order: number;
    domainId?: string | number;
}

export interface ListFlagsPayload {
    domainId?: string | number;
}

export interface ListFlagsResult {
    flags: McpFlagItem[];
    domainId: string | number | null;
}

export interface CreateFlagPayload {
    label: string;
    color?: string;
    domainId?: string | number;
}

export interface CreateFlagResult {
    flagId: string;
    label: string;
    color: string;
    domainId: string | number;
    alreadyExists?: boolean;
}

export interface UpdateFlagPayload {
    flagId: string;
    label?: string;
    color?: string;
    domainId?: string | number;
}

export interface UpdateFlagResult {
    flagId: string;
    label: string;
    color: string;
    domainId: string | number;
    updated: boolean;
}

export interface DeleteFlagPayload {
    flagId: string;
    domainId?: string | number;
}

export interface DeleteFlagResult {
    flagId: string;
    deleted: boolean;
}

export interface GetNotePayload {
    noteId: string | number;
}

export interface GetDocumentPayload {
    docId: string | number;
}

export interface GetObjectivePayload {
    objectiveId?: string | number;
}

export interface ListObjectivesPayload {
    domainId?: string | number;
}

export interface SearchWorkspacePayload {
    query: string;
    scope?: 'all' | 'notes' | 'documents' | 'objectives';
    limit?: number;
    offset?: number;
}

export interface SearchWorkspaceResult {
    query: string;
    scope: string;
    totalMatches: number;
    limit: number;
    offset: number;
    hasMore: boolean;
    results: {
        notes: Array<Record<string, unknown>>;
        documents: Array<Record<string, unknown>>;
        objectives: Array<Record<string, unknown>>;
    };
}

export interface McpIntelOriginItem {
    edgeId: string;
    sourceId: string;
    targetId: string;
    kind: 'note' | 'cluster' | 'missing';
    displayRef: string;
    qualifiedRef: string;
    localRef: string;
    title: string;
    domainId?: string;
    createdVia?: 'drag' | 'mention';
}

export interface ListIntelLinksPayload {
    noteId: string | number;
}

export interface ListIntelLinksResult {
    noteId: string | number;
    origins: McpIntelOriginItem[];
}

export interface AddIntelLinkPayload {
    targetNoteId: string | number;
    sourceIds: Array<string | number>;
}

export interface AddIntelLinkResult {
    targetNoteId: string | number;
    added: string[];
    skipped: string[];
}

export interface RemoveIntelLinkPayload {
    targetNoteId: string | number;
    sourceIds: Array<string | number>;
}

export interface RemoveIntelLinkResult {
    targetNoteId: string | number;
    removed: string[];
    notFound: string[];
}

export type McpTopologyLayoutMode = 'horizontal' | 'vertical' | 'clustered' | 'radial';
export type McpTopologyNodeShape = 'card' | 'circle' | 'octagon';
export type McpTopologyHandleSide = 'top' | 'right' | 'bottom' | 'left';
export type McpTopologyRelativeSide = 'left' | 'right' | 'above' | 'below';

export interface McpTopologyLabelSpec {
    id?: string;
    key?: string;
    label: string;
    color: string;
}

export interface McpTopologyClusterSpec {
    id?: string;
    key?: string;
    title: string;
    color: string;
    collapsed?: boolean;
    linkedNoteIds?: string[];
}

export interface McpTopologyNodeSpec {
    id?: string;
    key?: string;
    title?: string;
    type?: string;
    shape?: McpTopologyNodeShape;
    clusterId?: string | null;
    labelIds?: string[];
    linkedNoteIds?: string[];
    representedNoteId?: string | null;
    pinned?: boolean;
    x?: number;
    y?: number;
    relativeTo?: {
        anchorNodeId: string;
        side: McpTopologyRelativeSide;
        gap?: number;
    };
}

export interface McpTopologyEdgeSpec {
    id?: string;
    sourceNodeId: string;
    targetNodeId: string;
    label?: string;
    sourceHandle?: McpTopologyHandleSide;
    targetHandle?: McpTopologyHandleSide;
}

export interface ListTopologiesPayload {}

export interface McpTopologySummary {
    id: string;
    title: string;
    nodeCount: number;
    edgeCount: number;
    clusterCount: number;
    labelCount: number;
    legendVisible: boolean;
}

export interface ListTopologiesResult {
    activeTopologyId: string | null;
    diagrams: McpTopologySummary[];
}

export interface GetTopologyPayload {
    diagramId: string;
}

export interface CreateTopologyPayload {
    title: string;
    layout?: McpTopologyLayoutMode;
    legendVisible?: boolean;
    labels?: McpTopologyLabelSpec[];
    clusters?: McpTopologyClusterSpec[];
    nodes?: McpTopologyNodeSpec[];
    edges?: McpTopologyEdgeSpec[];
    focus?: boolean;
}

export interface UpdateTopologyPayload {
    diagramId: string;
    title?: string;
    legendVisible?: boolean;
    upsertLabels?: McpTopologyLabelSpec[];
    deleteLabelIds?: string[];
    upsertClusters?: McpTopologyClusterSpec[];
    deleteClusterIds?: string[];
    upsertNodes?: McpTopologyNodeSpec[];
    deleteNodeIds?: string[];
    upsertEdges?: McpTopologyEdgeSpec[];
    deleteEdgeIds?: string[];
    autoLayout?: McpTopologyLayoutMode;
}

export interface DeleteTopologyPayload {
    diagramId: string;
}

export interface DeleteTopologyResult {
    diagramId: string;
    deleted: boolean;
}

export interface FocusTopologyPayload {
    diagramId: string;
}

export interface FocusTopologyResult {
    diagramId: string;
    title: string;
    focused: boolean;
}

