"use client";

import { useMemo, useCallback, useState, useRef, useEffect } from "react";
import {
  ChevronDown,
  ChevronRight,
  Download,
  FilePlus,
  Folder,
  FolderOpen,
  FolderPlus,
  Pencil,
  Trash2,
} from "lucide-react";
import {
  Button,
  Dialog,
  IconButton,
  Input,
  Menu,
  MenuItem,
  MenuSeparator,
} from "@battlewithbytes/ui";
import { Tree, NodeRendererProps, TreeApi, NodeApi } from "react-arborist";
import { useVFS } from "../lib/vfs/VFSContext";
import type { VFSNode } from "../lib/vfs/types";
import { isDirectory } from "../lib/vfs/types";

interface FileExplorerProps {
  onFileSelect?: (path: string, content: string | Uint8Array) => void;
}

interface TreeNode {
  id: string;
  name: string;
  children?: TreeNode[];
  isFolder: boolean;
  language?: string;
  modified?: boolean;
  editable?: boolean;
}

interface ContextMenuState {
  visible: boolean;
  x: number;
  y: number;
  nodeId: string | null;
  isFolder: boolean;
  isEditable: boolean;
}

// LocalStorage key for persisting expanded state
const EXPANDED_STATE_KEY = "battleforge-explorer-expanded";

// Load expanded state from localStorage
function loadExpandedState(): Record<string, boolean> {
  if (typeof window === "undefined") return {};
  try {
    const saved = localStorage.getItem(EXPANDED_STATE_KEY);
    return saved ? JSON.parse(saved) : {};
  } catch {
    return {};
  }
}

// Save expanded state to localStorage
function saveExpandedState(state: Record<string, boolean>) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(EXPANDED_STATE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage errors
  }
}

// Convert VFS structure to react-arborist format
function vfsToTreeData(node: VFSNode): TreeNode {
  if (isDirectory(node)) {
    return {
      id: node.path,
      name: node.name,
      isFolder: true,
      children: node.children.map(vfsToTreeData),
    };
  }
  return {
    id: node.path,
    name: node.name,
    isFolder: false,
    language: node.language,
    modified: node.modified,
    editable: node.editable,
  };
}

// File icon based on language
function getFileIcon(language?: string) {
  switch (language) {
    case "c":
      return { bg: "#649ad2", label: "C" };
    case "cpp":
      return { bg: "#9b4f96", label: "C++" };
    case "h":
      return { bg: "#00ff9d", label: "H" };
    case "makefile":
      return { bg: "#ff9800", label: "M" };
    case "ld":
      return { bg: "#795548", label: "LD" };
    case "asm":
      return { bg: "#607d8b", label: "S" };
    case "binary":
      return { bg: "#0088ff", label: "B" };
    case "o":
      return { bg: "#666", label: "O" };
    case "elf":
      return { bg: "#c084fc", label: "ELF" };
    default:
      return { bg: "#444", label: "T" };
  }
}

// Custom node renderer with site theming
function Node({ node, style, dragHandle }: NodeRendererProps<TreeNode>) {
  const icon = node.data.isFolder ? null : getFileIcon(node.data.language);
  const isReadOnly = node.data.editable === false;

  return (
    <div
      ref={dragHandle}
      style={style}
      className={`tree-node ${node.isSelected ? "selected" : ""} ${node.data.modified ? "modified" : ""} ${isReadOnly ? "readonly" : ""}`}
      onClick={() => (node.isInternal ? node.toggle() : node.select())}
    >
      {node.data.isFolder ? (
        <>
          <span className="folder-arrow">
            {node.isOpen ? (
              <ChevronDown aria-hidden="true" />
            ) : (
              <ChevronRight aria-hidden="true" />
            )}
          </span>
          <span className="folder-icon">
            {node.isOpen ? (
              <FolderOpen aria-hidden="true" />
            ) : (
              <Folder aria-hidden="true" />
            )}
          </span>
        </>
      ) : (
        <span className="file-icon" style={{ background: icon?.bg }}>
          {icon?.label}
        </span>
      )}
      <span className="node-name">{node.data.name}</span>
      {node.data.modified && <span className="modified-dot" />}
      {isReadOnly && <span className="readonly-badge">R</span>}

      <style jsx>{`
        .tree-node {
          display: flex;
          align-items: center;
          gap: 5px;
          padding: 3px 6px;
          cursor: pointer;
          color: var(--color-ink);
          font-family: var(--font-mono);
          font-size: 0.8rem;
          user-select: none;
          border-radius: var(--radius-control);
          margin: 1px 4px;
        }

        .tree-node:hover {
          background: var(--color-surface-2);
        }

        .tree-node.selected {
          background: var(--color-surface-3);
          color: var(--color-ink);
        }

        .tree-node.modified .node-name {
          font-style: italic;
        }

        .tree-node.readonly {
          opacity: 0.7;
        }

        .folder-arrow {
          display: inline-flex;
          color: var(--color-accent);
          width: 12px;
        }

        .folder-arrow :global(svg),
        .folder-icon :global(svg) {
          width: 12px;
          height: 12px;
        }

        .folder-icon {
          display: inline-flex;
          color: var(--color-ink-muted);
        }

        .file-icon {
          font-size: 0.55rem;
          font-weight: bold;
          padding: 1px 2px;
          border-radius: 2px;
          min-width: 14px;
          text-align: center;
          color: #fff;
          margin-left: 16px;
        }

        .node-name {
          flex: 1;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .modified-dot {
          width: 6px;
          height: 6px;
          background: var(--color-accent);
          border-radius: 50%;
        }

        .readonly-badge {
          font-size: 0.6rem;
          padding: 1px 3px;
          background: var(--color-surface-3);
          border-radius: 2px;
          color: var(--color-ink-muted);
        }
      `}</style>
    </div>
  );
}

// Context Menu component
function ContextMenu({
  state,
  onClose,
  onNewFile,
  onNewFolder,
  onRename,
  onDelete,
  onDownload,
}: {
  state: ContextMenuState;
  onClose: () => void;
  onNewFile: () => void;
  onNewFolder: () => void;
  onRename: () => void;
  onDelete: () => void;
  onDownload: () => void;
}) {
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [onClose]);

  if (!state.visible) return null;

  return (
    <div
      ref={menuRef}
      className="context-menu"
      style={{ position: "fixed", left: state.x, top: state.y, zIndex: 1000 }}
    >
      <Menu>
        <MenuItem icon={<FilePlus aria-hidden="true" />} onClick={onNewFile}>
          New file
        </MenuItem>
        <MenuItem
          icon={<FolderPlus aria-hidden="true" />}
          onClick={onNewFolder}
        >
          New folder
        </MenuItem>
        {state.nodeId && (
          <>
            <MenuSeparator />
            {!state.isFolder && (
              <MenuItem
                icon={<Download aria-hidden="true" />}
                onClick={onDownload}
              >
                Download
              </MenuItem>
            )}
            <MenuItem
              icon={<Pencil aria-hidden="true" />}
              onClick={onRename}
              disabled={!state.isEditable}
            >
              Rename
            </MenuItem>
            <MenuItem
              icon={<Trash2 aria-hidden="true" />}
              tone="danger"
              onClick={onDelete}
              disabled={!state.isEditable}
            >
              Delete
            </MenuItem>
          </>
        )}
      </Menu>
    </div>
  );
}

// Dialog for naming files/folders
function NameInputDialog({
  isOpen,
  title,
  placeholder,
  initialValue,
  onSubmit,
  onCancel,
}: {
  isOpen: boolean;
  title: string;
  placeholder: string;
  initialValue?: string;
  onSubmit: (value: string) => void;
  onCancel: () => void;
}) {
  const [value, setValue] = useState(initialValue || "");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setValue(initialValue || "");
      setTimeout(() => {
        inputRef.current?.focus();
        inputRef.current?.select();
      }, 50);
    }
  }, [isOpen, initialValue]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && value.trim()) {
      onSubmit(value.trim());
    }
  };

  return (
    <Dialog
      open={isOpen}
      onClose={onCancel}
      title={title}
      size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={() => value.trim() && onSubmit(value.trim())}
            disabled={!value.trim()}
          >
            Create
          </Button>
        </>
      }
    >
      <Input
        ref={inputRef}
        type="text"
        aria-label={title}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
      />
    </Dialog>
  );
}

// Rename input component (inline) - Reserved for future use
// eslint-disable-next-line @typescript-eslint/no-unused-vars
function RenameInput({
  initialValue,
  onSubmit,
  onCancel,
}: {
  initialValue: string;
  onSubmit: (value: string) => void;
  onCancel: () => void;
}) {
  const [value, setValue] = useState(initialValue);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      onSubmit(value);
    } else if (e.key === "Escape") {
      onCancel();
    }
  };

  return (
    <Input
      ref={inputRef}
      type="text"
      controlSize="sm"
      aria-label="Rename"
      value={value}
      onChange={(e) => setValue(e.target.value)}
      onKeyDown={handleKeyDown}
      onBlur={() => onSubmit(value)}
      className="rename-input"
    />
  );
}

export function FileExplorer({ onFileSelect }: FileExplorerProps) {
  const {
    state,
    openFile,
    selectFile,
    deleteFile,
    addFile,
    addDirectory,
    getFile,
    renameFile,
    moveFile,
  } = useVFS();

  const treeRef = useRef<TreeApi<TreeNode>>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [treeHeight, setTreeHeight] = useState(400);
  const [expandedState, setExpandedState] = useState<Record<string, boolean>>(
    () => loadExpandedState(),
  );

  const [contextMenu, setContextMenu] = useState<ContextMenuState>({
    visible: false,
    x: 0,
    y: 0,
    nodeId: null,
    isFolder: false,
    isEditable: true,
  });
  // Inline-rename is half-wired: the context menu records which node is being
  // renamed, but `RenameInput` is not mounted in the tree yet, so nothing reads
  // the value back. The setter is kept so the existing menu action still works.
  const [, setRenamingPath] = useState<string | null>(null);

  // Dialog state for new file/folder
  const [newFileDialog, setNewFileDialog] = useState<{
    open: boolean;
    parentPath: string;
  }>({
    open: false,
    parentPath: "/src",
  });
  const [newFolderDialog, setNewFolderDialog] = useState<{
    open: boolean;
    parentPath: string;
  }>({
    open: false,
    parentPath: "/",
  });

  // Measure container height dynamically
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const updateHeight = () => {
      const rect = container.getBoundingClientRect();
      // Subtract header height (approx 45px)
      setTreeHeight(Math.max(200, rect.height - 45));
    };

    updateHeight();

    const resizeObserver = new ResizeObserver(updateHeight);
    resizeObserver.observe(container);

    return () => resizeObserver.disconnect();
  }, []);

  // Handle folder toggle and persist state
  const handleToggle = useCallback((id: string) => {
    setExpandedState((prev) => {
      const newState = { ...prev, [id]: !prev[id] };
      saveExpandedState(newState);
      return newState;
    });
  }, []);

  // Convert VFS to tree data
  const treeData = useMemo(() => {
    return state.root.children.map(vfsToTreeData);
  }, [state.root]);

  const handleSelect = useCallback(
    (nodes: NodeApi<TreeNode>[]) => {
      if (nodes.length === 0) return;
      const node = nodes[0];

      if (!node.data.isFolder) {
        selectFile(node.id);
        openFile(node.id);
        const file = getFile(node.id);
        if (file) {
          onFileSelect?.(node.id, file.content);
        }
      }
    },
    [selectFile, openFile, getFile, onFileSelect],
  );

  // Helper to find a node in the tree by path
  const findNodeInTree = useCallback(
    (nodes: TreeNode[], path: string): TreeNode | null => {
      for (const node of nodes) {
        if (node.id === path) return node;
        if (node.children) {
          const found = findNodeInTree(node.children, path);
          if (found) return found;
        }
      }
      return null;
    },
    [],
  );

  // Get parent directory of a path
  const getParentPath = useCallback((path: string): string => {
    const lastSlash = path.lastIndexOf("/");
    if (lastSlash <= 0) return "/";
    return path.substring(0, lastSlash);
  }, []);

  const handleContextMenu = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();

      // Find the node that was right-clicked
      const target = e.target as HTMLElement;
      const nodeElement = target.closest(".tree-node");
      const nodeId =
        nodeElement?.getAttribute("data-node-id") || state.selectedPath;

      // Get node info if we have a path
      let isFolder = false;
      let isEditable = true;

      if (nodeId) {
        // Use findNodeInTree to properly detect if it's a folder
        const treeNode = findNodeInTree(treeData, nodeId);
        isFolder = treeNode?.isFolder ?? false;
        const file = getFile(nodeId);
        isEditable = file?.editable !== false;
      }

      setContextMenu({
        visible: true,
        x: e.clientX,
        y: e.clientY,
        nodeId,
        isFolder,
        isEditable,
      });
    },
    [state.selectedPath, getFile, treeData, findNodeInTree],
  );

  const closeContextMenu = useCallback(() => {
    setContextMenu((prev) => ({ ...prev, visible: false }));
  }, []);

  const handleNewFile = useCallback(() => {
    let parentPath = "/src";
    if (contextMenu.nodeId) {
      parentPath = contextMenu.isFolder
        ? contextMenu.nodeId
        : getParentPath(contextMenu.nodeId);
    }
    setNewFileDialog({ open: true, parentPath });
    closeContextMenu();
  }, [contextMenu, closeContextMenu, getParentPath]);

  const handleNewFileCreate = useCallback(
    (fileName: string) => {
      const { parentPath } = newFileDialog;
      // Add .c extension if no extension provided
      const finalName = fileName.includes(".") ? fileName : `${fileName}.c`;
      const path = `${parentPath}/${finalName}`;
      addFile(path, "", true);
      selectFile(path);
      openFile(path);
      setNewFileDialog({ open: false, parentPath: "/src" });
    },
    [newFileDialog, addFile, selectFile, openFile],
  );

  const handleNewFolder = useCallback(() => {
    let parentPath = "/";
    if (contextMenu.nodeId) {
      parentPath = contextMenu.isFolder
        ? contextMenu.nodeId
        : getParentPath(contextMenu.nodeId);
    }
    setNewFolderDialog({ open: true, parentPath });
    closeContextMenu();
  }, [contextMenu, closeContextMenu, getParentPath]);

  const handleNewFolderCreate = useCallback(
    (folderName: string) => {
      const { parentPath } = newFolderDialog;
      const path =
        parentPath === "/" ? `/${folderName}` : `${parentPath}/${folderName}`;
      addDirectory(path);
      setNewFolderDialog({ open: false, parentPath: "/" });
    },
    [newFolderDialog, addDirectory],
  );

  const handleRename = useCallback(() => {
    if (contextMenu.nodeId) {
      setRenamingPath(contextMenu.nodeId);
    }
    closeContextMenu();
  }, [contextMenu.nodeId, closeContextMenu]);

  const handleDelete = useCallback(() => {
    if (contextMenu.nodeId) {
      deleteFile(contextMenu.nodeId);
    }
    closeContextMenu();
  }, [contextMenu.nodeId, deleteFile, closeContextMenu]);

  const handleDownload = useCallback(() => {
    if (contextMenu.nodeId && !contextMenu.isFolder) {
      const file = getFile(contextMenu.nodeId);
      if (file) {
        const content = file.content;
        const blob =
          content instanceof Uint8Array
            ? new Blob(
                [
                  content.buffer.slice(
                    content.byteOffset,
                    content.byteOffset + content.byteLength,
                  ) as ArrayBuffer,
                ],
                { type: "application/octet-stream" },
              )
            : new Blob([content], { type: "text/plain" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = file.name;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }
    }
    closeContextMenu();
  }, [contextMenu.nodeId, contextMenu.isFolder, getFile, closeContextMenu]);

  // Submit handler for the not-yet-mounted inline RenameInput (see above).
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- WIP counterpart to RenameInput; kept so the rename feature can be finished without re-deriving it
  const handleRenameSubmit = useCallback(
    (oldPath: string, newName: string) => {
      if (renameFile) {
        renameFile(oldPath, newName);
      }
      setRenamingPath(null);
    },
    [renameFile],
  );

  // Handle drag and drop move
  const handleMove = useCallback(
    (args: { dragIds: string[]; parentId: string | null; index: number }) => {
      const { dragIds, parentId } = args;
      // Move each dragged node to the new parent
      const targetDir = parentId || "/";
      for (const dragId of dragIds) {
        moveFile(dragId, targetDir);
      }
    },
    [moveFile],
  );

  return (
    <div
      className="file-explorer"
      ref={containerRef}
      onContextMenu={handleContextMenu}
    >
      <div className="explorer-header">
        <span className="explorer-title">Explorer</span>
        <div className="explorer-actions">
          <IconButton
            label="New file"
            size="xs"
            onClick={() => {
              const parentPath = state.selectedPath
                ? findNodeInTree(treeData, state.selectedPath)?.isFolder
                  ? state.selectedPath
                  : getParentPath(state.selectedPath)
                : "/src";
              setNewFileDialog({ open: true, parentPath });
            }}
            title={`New file in ${newFileDialog.parentPath}`}
          >
            <FilePlus aria-hidden="true" />
          </IconButton>
          <IconButton
            label="New folder"
            size="xs"
            onClick={() => {
              const parentPath = state.selectedPath
                ? findNodeInTree(treeData, state.selectedPath)?.isFolder
                  ? state.selectedPath
                  : getParentPath(state.selectedPath)
                : "/";
              setNewFolderDialog({ open: true, parentPath });
            }}
            title={`New folder in ${newFolderDialog.parentPath}`}
          >
            <FolderPlus aria-hidden="true" />
          </IconButton>
        </div>
      </div>

      <div className="explorer-tree">
        <Tree<TreeNode>
          ref={treeRef}
          data={treeData}
          openByDefault={false}
          initialOpenState={expandedState}
          onToggle={(id) => handleToggle(id)}
          width="100%"
          height={treeHeight}
          indent={16}
          rowHeight={26}
          selection={state.selectedPath || undefined}
          onSelect={handleSelect}
          onMove={handleMove}
          disableDrag={false}
          disableDrop={(args) => {
            // Only allow dropping on folders
            return args.parentNode !== null && !args.parentNode.data.isFolder;
          }}
        >
          {Node}
        </Tree>
      </div>

      <ContextMenu
        state={contextMenu}
        onClose={closeContextMenu}
        onNewFile={handleNewFile}
        onNewFolder={handleNewFolder}
        onRename={handleRename}
        onDelete={handleDelete}
        onDownload={handleDownload}
      />

      {/* New File Dialog */}
      <NameInputDialog
        isOpen={newFileDialog.open}
        title={`New file in ${newFileDialog.parentPath}`}
        placeholder="filename.c"
        onSubmit={handleNewFileCreate}
        onCancel={() => setNewFileDialog({ open: false, parentPath: "/src" })}
      />

      {/* New Folder Dialog */}
      <NameInputDialog
        isOpen={newFolderDialog.open}
        title={`New folder in ${newFolderDialog.parentPath}`}
        placeholder="folder-name"
        onSubmit={handleNewFolderCreate}
        onCancel={() => setNewFolderDialog({ open: false, parentPath: "/" })}
      />

      <style jsx>{`
        .file-explorer {
          background: var(--color-ground);
          border: 1px solid var(--color-line);
          border-radius: var(--radius-panel);
          height: 100%;
          display: flex;
          flex-direction: column;
          overflow: hidden;
        }

        .explorer-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 10px 12px;
          border-bottom: 1px solid var(--color-line);
          background: var(--color-surface);
        }

        .explorer-title {
          font-family: var(--font-mono);
          font-weight: 600;
          color: var(--color-ink);
          font-size: 0.85rem;
        }

        .explorer-actions {
          display: flex;
          gap: 4px;
        }

        .explorer-tree {
          flex: 1;
          overflow: auto;
          padding: 4px 0;
        }
      `}</style>
    </div>
  );
}
