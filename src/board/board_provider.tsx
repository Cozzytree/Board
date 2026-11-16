import * as React from "react";
import {
  BoxIcon,
  CircleIcon,
  DiamondIcon,
  EraserIcon,
  GrabIcon,
  Minus,
  MousePointer,
  PencilIcon,
  PentagonIcon,
  PlusIcon,
  Spline,
  TriangleIcon,
  TypeOutlineIcon,
  Star,
  Hexagon,
  ArrowRight,
  MessageSquare,
  type LucideIcon,
  Cloud,
  ImageIcon,
  CheckIcon,
  VectorSquareIcon,
  LockIcon,
  UnlockIcon,
} from "lucide-react";
import { debounce } from "@/lib/utils";
import Board from "./board.ts";
import Rect from "./shapes/rect.ts";
import Shape from "./shapes/shape.ts";
import type { modes, submodes, CustomShapeDef, EventData, ShapeProps, view_t } from "./types";
import { generateShapeByShapeType } from "./utils/shape_factory";
import { saveLibraryItems } from "./utils/library_db";
import { loadShapesFromProps } from "@/lib/shape-loader";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import CloudShape from "./shapes/paths/cloud_shape";
import { BoardContext } from "./board-context";
import type { HocuspocusProvider } from "@hocuspocus/provider";
import { TooltipProvider } from "@/components/ui/tooltip.tsx";
import { PortalContainerProvider } from "@/components/ui/portal-container";
import { useBoardEngine } from "./hooks/useBoardEngine.ts";
import { db } from "./db.ts";
const RemoteStateManager = React.lazy(() => import("./remote_state_manager.tsx"));

const isEditingText = (e: KeyboardEvent) => {
  const target = e.target as HTMLElement;
  if (target?.hasAttribute("data-board-text-edit")) return true;
  if (document.activeElement?.hasAttribute("data-board-text-edit")) return true;

  const tag = target?.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || target?.isContentEditable;
};

export type Theme = "dark" | "light" | "system";

const CANVAS_HOVER_KEY = "canvas_hover_key";
const CANVAS_CLICK_KEY = "canvas_click_key";
const CANVAS_LOCK_KEY = "canvas_lock_key";
const SNAP_GRID_KEY = "board_snap_grid";
const FG_KEY = "board_foreground";
const BG_KEY = "board_background";
const STORAGE_KEY = "board_shapes";
const VIEW_STORAGE_KEY = "board_view";
const STAT_STORAGE_KEY = "stat_key";
const THEME_COLORS = {
  dark: { foreground: "#cccccc", background: "#181818" },
  light: { foreground: "#202020", background: "#efefef" },
} as const;

const BOARD_UI_THEME_TOKENS: Record<"dark" | "light", React.CSSProperties> = {
  light: {
    "--radius": "0.6rem",
    "--background": "oklch(1 0 0)",
    "--foreground": "oklch(0.141 0.005 285.823)",
    "--card": "oklch(1 0 0)",
    "--card-foreground": "oklch(0.141 0.005 285.823)",
    "--popover": "oklch(1 0 0)",
    "--popover-foreground": "oklch(0.141 0.005 285.823)",
    "--primary": "oklch(0.21 0.006 285.885)",
    "--primary-foreground": "oklch(0.985 0 0)",
    "--secondary": "oklch(0.967 0.001 286.375)",
    "--secondary-foreground": "oklch(0.21 0.006 285.885)",
    "--muted": "oklch(0.967 0.001 286.375)",
    "--muted-foreground": "oklch(0.552 0.016 285.938)",
    "--accent": "oklch(0.967 0.001 286.375)",
    "--accent-foreground": "oklch(0.21 0.006 285.885)",
    "--destructive": "oklch(0.577 0.245 27.325)",
    "--border": "oklch(0.92 0.004 286.32)",
    "--input": "oklch(0.92 0.004 286.32)",
    "--ring": "oklch(0.705 0.015 286.067)",
    "--chart-1": "oklch(0.646 0.222 41.116)",
    "--chart-2": "oklch(0.6 0.118 184.704)",
    "--chart-3": "oklch(0.398 0.07 227.392)",
    "--chart-4": "oklch(0.828 0.189 84.429)",
    "--chart-5": "oklch(0.769 0.188 70.08)",
    "--sidebar": "oklch(0.985 0 0)",
    "--sidebar-foreground": "oklch(0.141 0.005 285.823)",
    "--sidebar-primary": "oklch(0.21 0.006 285.885)",
    "--sidebar-primary-foreground": "oklch(0.985 0 0)",
    "--sidebar-accent": "oklch(0.967 0.001 286.375)",
    "--sidebar-accent-foreground": "oklch(0.21 0.006 285.885)",
    "--sidebar-border": "oklch(0.92 0.004 286.32)",
    "--sidebar-ring": "oklch(0.705 0.015 286.067)",
  } as React.CSSProperties,
  dark: {
    "--radius": "0.6rem",
    "--background": "oklch(0.141 0.005 285.823)",
    "--foreground": "oklch(0.985 0 0)",
    "--card": "oklch(0.21 0.006 285.885)",
    "--card-foreground": "oklch(0.985 0 0)",
    "--popover": "oklch(0.21 0.006 285.885)",
    "--popover-foreground": "oklch(0.985 0 0)",
    "--primary": "oklch(0.7 0.3 260)",
    "--primary-foreground": "oklch(0.21 0.006 285.885)",
    "--secondary": "oklch(0.274 0.006 286.033)",
    "--secondary-foreground": "oklch(0.985 0 0)",
    "--muted": "oklch(0.274 0.006 286.033)",
    "--muted-foreground": "oklch(0.705 0.015 286.067)",
    "--accent": "oklch(0.274 0.006 286.033)",
    "--accent-foreground": "oklch(0.985 0 0)",
    "--destructive": "oklch(0.704 0.191 22.216)",
    "--border": "oklch(1 0 0 / 10%)",
    "--input": "oklch(1 0 0 / 15%)",
    "--ring": "oklch(0.552 0.016 285.938)",
    "--chart-1": "oklch(0.488 0.243 264.376)",
    "--chart-2": "oklch(0.696 0.17 162.48)",
    "--chart-3": "oklch(0.769 0.188 70.08)",
    "--chart-4": "oklch(0.627 0.265 303.9)",
    "--chart-5": "oklch(0.645 0.246 16.439)",
    "--sidebar": "oklch(0.21 0.006 285.885)",
    "--sidebar-foreground": "oklch(0.985 0 0)",
    "--sidebar-primary": "oklch(0.488 0.243 264.376)",
    "--sidebar-primary-foreground": "oklch(0.985 0 0)",
    "--sidebar-accent": "oklch(0.274 0.006 286.033)",
    "--sidebar-accent-foreground": "oklch(0.985 0 0)",
    "--sidebar-border": "oklch(1 0 0 / 10%)",
    "--sidebar-ring": "oklch(0.552 0.016 285.938)",
  } as React.CSSProperties,
};

const getResolvedTheme = (value: Theme): "dark" | "light" => {
  if (value === "system") {
    return typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  }
  return value === "light" ? "light" : "dark";
};

const readStoredColor = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch (err) {
    console.error(`Failed to read ${key} from localStorage`, err);
    return null;
  }
};

const persistColor = (key: string, color: string) => {
  try {
    localStorage.setItem(key, color);
  } catch (err) {
    console.error(`Failed to save ${key} to localStorage`, err);
  }
};

const DEFAULT_CUSTOM_SHAPES: CustomShapeDef[] = [
  {
    name: "custom:cloud",
    icon: Cloud,
    shape: CloudShape,
  },
];

let lastCursorUpdate = 0;
const THROTTLE_MS = 100;

const BoardProvider = ({
  container,
  height = window.innerHeight,
  width = window.innerWidth,
  customShapes = DEFAULT_CUSTOM_SHAPES,
  onImageUpload,
  theme,
  children,
  onShapesChanged,
  onBoardReady,
  skipLocalStorage = false,
  onDeleteShape,
  onThemeChange,
  initialShapes,
  canvasLock,
  provider
}: {
  provider?: HocuspocusProvider,
  canvasLock?: boolean;
  initialShapes?: ShapeProps[];
  container?: React.RefObject<HTMLElement | null>;
  theme?: Theme;
  width?: number;
  height?: number;
  customShapes?: CustomShapeDef[];
  onImageUpload?: (file: File) => Promise<string>;
  children?: React.ReactNode;
  /** Called whenever shapes change (create/move/delete). If provided, replaces localStorage persistence. */
  onShapesChanged?: (board: Board) => void;
  /** Called once when the board is first created. */
  onBoardReady?: (board: Board) => void;
  onDeleteShape?: (shapes: Shape[]) => void;
  /** When true, skips loading/saving from localStorage (used for room mode where sync is external). */
  skipLocalStorage?: boolean;
  onThemeChange?: (settings: {
    theme?: Theme;
    background?: string;
    foreground?: string;
  }) => void;
}) => {
  const [boardTheme, setBoardTheme] = React.useState<Theme>(theme || "dark");
  const [portalContainer, setPortalContainer] = React.useState<HTMLDivElement | null>(null);
  const previousThemeProp = React.useRef(theme);
  const [background, setBackground] = React.useState(() =>
    readStoredColor(BG_KEY) || THEME_COLORS[getResolvedTheme(theme || "dark")].background,
  );
  const [foreground, setForeground] = React.useState(() =>
    readStoredColor(FG_KEY) || THEME_COLORS[getResolvedTheme(theme || "dark")].foreground,
  );

  const [isCanvasLocked, setCanvasLock] = React.useState(() => {
    if (canvasLock !== undefined) return canvasLock;
    try {
      return localStorage.getItem(CANVAS_LOCK_KEY) === "true";
    } catch (err) {
      console.error("Failed to read canvas lock state from localStorage", err);
      return false;
    }
  });
  const [isStat, setStat] = React.useState(() => {
    const val = localStorage.getItem(STAT_STORAGE_KEY);
    return Boolean(val) || false;
  });
  const [snapGrid, setSnapGrid] = React.useState(() => {
    try {
      return Boolean(localStorage.getItem(SNAP_GRID_KEY)) || false;
    } catch {
      return false;
    }
  });
  const [offset, setOffset] = React.useState<[number, number]>([0, 0]);
  const [zoom, setZoom] = React.useState(100);
  const [activeShape, setActiveShape] = React.useState<Shape | null>(null);
  const [, forceUpdate] = React.useReducer((x) => x + 1, 0);
  const [isSnap, setSnapState] = React.useState(() => {
    try {
      return Boolean(localStorage.getItem(SNAP_GRID_KEY)) || false;
    } catch {
      return false;
    }
  });
  const [isClickEffect] = React.useState(() => {
    try {
      return Boolean(localStorage.getItem(CANVAS_HOVER_KEY)) ?? true;
    } catch {
      return true;
    }
  })
  const [isHover, setHoverState] = React.useState(() => {
    try {
      return Boolean(localStorage.getItem(CANVAS_CLICK_KEY)) ?? false;
    } catch {
      return true;
    }
  });

  const onModeChange = (m: modes, sm: submodes) => {
    setMode({ m, sm });
  };
  const onActiveShape = (ac: Shape | null) => {
    setActiveShape(ac);
  };
  const onZoom = (v: view_t, board: Board) => {
    setZoom(v.scl * 100);
    setOffset([v.x, v.y]);
    debounce((board: Board) => saveViewToStorage(board), 200)(board);
  };
  const onScroll = (v: view_t, board: Board) => {
    setOffset([v.x, v.y]);
    setZoom(v.scl * 100);
    debounce((board: Board) => saveViewToStorage(board), 200)(board);
  };

  const { boardRef, canvas2Ref, canvasRef, remoteCanvasRef } = useBoardEngine({
    clickEffect: isClickEffect,
    hoverEffect: isHover,
    container: container?.current || undefined,
    locked: isCanvasLocked,
    snap: isSnap,
    snapGrid,
    background,
    foreground,
    onImageUpload,
    width,
    height,
    initialShapes: initialShapes || [],
    onActiveShape,
    onScroll,
    onZoom,
    onModeChange,
    onBoardReady,
  });

  const handleThemeChange = React.useCallback((newTheme: Theme) => {
    const nextColors = THEME_COLORS[getResolvedTheme(newTheme)];
    setBoardTheme(newTheme);
    setForeground(nextColors.foreground);
    setBackground(nextColors.background);
    persistColor(FG_KEY, nextColors.foreground);
    persistColor(BG_KEY, nextColors.background);
    onThemeChange?.({ theme: newTheme, ...nextColors });
  }, [onThemeChange]);

  const handleUpdateForeground = React.useCallback((color: string) => {
    setForeground(color);
    persistColor(FG_KEY, color);
  }, []);

  const handleUpdateBackground = React.useCallback((color: string) => {
    setBackground(color);
    persistColor(BG_KEY, color);
  }, []);

  React.useEffect(() => {
    if (previousThemeProp.current === theme) return;
    previousThemeProp.current = theme;
    if (!theme) return;

    const nextColors = THEME_COLORS[getResolvedTheme(theme)];
    setBoardTheme(theme);
    setForeground(nextColors.foreground);
    setBackground(nextColors.background);
    persistColor(FG_KEY, nextColors.foreground);
    persistColor(BG_KEY, nextColors.background);
  }, [theme]);

  React.useEffect(() => {
    if (boardTheme !== "system" || typeof window === "undefined") return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const updateSystemColors = () => {
      const nextColors = THEME_COLORS[media.matches ? "dark" : "light"];
      setForeground(nextColors.foreground);
      setBackground(nextColors.background);
      persistColor(FG_KEY, nextColors.foreground);
      persistColor(BG_KEY, nextColors.background);
      onThemeChange?.(nextColors);
    };
    media.addEventListener("change", updateSystemColors);
    return () => media.removeEventListener("change", updateSystemColors);
  }, [boardTheme, onThemeChange]);

  const setSnap = React.useCallback((v: boolean | ((prev: boolean) => boolean)) => {
    setSnapState((prev) => {
      const next = typeof v === "function" ? v(prev) : v;
      try {
        localStorage.setItem(SNAP_GRID_KEY, String(next));
      } catch (err) {
        console.error(err);
      }
      setSnapGrid(() => false);
      return next;
    });
  }, []);
  const handleSetGridSnap = React.useCallback((v: boolean | ((prev: boolean) => boolean)) => {
    setSnapGrid((prev) => {
      const next = typeof v === "function" ? v(prev) : v;
      try {
        localStorage.setItem(SNAP_GRID_KEY, String(next));
      } catch (err) {
        console.error(err);
      }
      setSnapState(() => false);
      return next;
    });
  }, []);

  const setHover = React.useCallback((v: boolean | ((prev: boolean) => boolean)) => {
    setHoverState((prev) => {
      const next = typeof v === "function" ? v(prev) : v;
      try {
        localStorage.setItem(CANVAS_HOVER_KEY, String(next));
      } catch (err) {
        console.error(err);
      }
      return next;
    });
  }, []);

  const [isMinimal, setMinimalState] = React.useState(() => {
    try {
      return localStorage.getItem("board_minimal") === "true";
    } catch {
      return false;
    }
  });

  const setMinimal = React.useCallback((v: boolean | ((prev: boolean) => boolean)) => {
    setMinimalState((prev) => {
      const next = typeof v === "function" ? v(prev) : v;
      try {
        localStorage.setItem("board_minimal", String(next));
      } catch (err) {
        console.error(err);
      }
      return next;
    });
  }, []);
  const [tools, setTools] = React.useState<
    {
      mode: modes;
      I: LucideIcon | string;
      subMode: { sm: submodes; I: LucideIcon | string }[];
    }[]
  >([
    {
      mode: "cursor",
      I: MousePointer,
      subMode: [
        { sm: "free", I: MousePointer },
        { sm: "grab", I: GrabIcon },
      ],
    },
    {
      mode: "shape",
      I: CircleIcon,
      subMode: [
        { sm: "circle", I: CircleIcon },
        { sm: "rect", I: BoxIcon },
        { sm: "path:pentagon", I: PentagonIcon },
        { sm: "path:triangle", I: TriangleIcon },
        { sm: "path:plus", I: PlusIcon },
        { sm: "path:star", I: Star },
        { sm: "path:hexagon", I: Hexagon },
        { sm: "path:arrow", I: ArrowRight },
        { sm: "path:message", I: MessageSquare },
        ...customShapes.map((s) => ({
          sm: s.name as submodes,
          I: s.icon,
        })),
        {
          sm: "path:diamond",
          I: DiamondIcon,
        },
        {
          sm: "path:trapezoid",
          I: "/shapes/trapezoid.svg",
        },
      ],
    },

    {
      mode: "line",
      I: Spline,
      subMode: [
        { sm: "line:anchor", I: Spline },
        { sm: "line:straight", I: Minus },
      ],
    },
    {
      mode: "draw",
      I: PencilIcon,
      subMode: [{ sm: "pencil", I: PencilIcon }],
    },
    {
      mode: "text",
      I: TypeOutlineIcon,
      subMode: [],
    },
    {
      mode: "eraser",
      I: EraserIcon,
      subMode: [],
    },
    {
      mode: "image",
      I: ImageIcon,
      subMode: [],
    },
    {
      mode: "frame",
      I: VectorSquareIcon,
      subMode: []
    }
  ]);
  const [mode, setMode] = React.useState<{ m: modes; sm: submodes | null }>({
    m: "cursor",
    sm: "free",
  });

  const undoStack = React.useRef<Record<string, any>[][]>([]);
  const redoStack = React.useRef<Record<string, any>[][]>([]);
  const isUndoing = React.useRef(false);
  const [historyVersion, setHistoryVersion] = React.useState(0);

  const serializeBoard = React.useCallback((board: Board) => {
    const shapes: Record<string, any>[] = [];
    board.shapeStore.forEach((s) => {
      if (s.type !== "selection" && !s.groupId) {
        shapes.push(s.toObject());
      }
      return false;
    });
    return shapes;
  }, []);

  const pushHistory = React.useCallback((board: Board) => {
    if (isUndoing.current) return;
    const newStateStr = JSON.stringify(serializeBoard(board));

    setTimeout(() => {
      if (undoStack.current.length > 0) {
        const lastStateStr = JSON.stringify(undoStack.current[undoStack.current.length - 1]);
        if (newStateStr === lastStateStr) return;
      }
      undoStack.current.push(JSON.parse(newStateStr));
      if (undoStack.current.length > 50) {
        undoStack.current.shift();
      }
      redoStack.current = [];
      setHistoryVersion((v) => v + 1);
    }, 0)
  }, [serializeBoard]);

  const restoreShapesFromData = React.useCallback((board: Board, data: Record<string, any>[]) => {
    board.shapeStore.clear();
    if (!Array.isArray(data) || data.length === 0) {
      board.renderImmediate();
      return false;
    }

    const restored: Shape[] = [];

    for (const obj of data) {
      const normalized = { ...obj } as Record<string, any>;
      if (
        !normalized.type &&
        typeof normalized.text === "string" &&
        typeof normalized.fontSize === "number" &&
        typeof normalized.left === "number" &&
        typeof normalized.top === "number" &&
        typeof normalized.width === "number" &&
        typeof normalized.height === "number" &&
        !Array.isArray(normalized.points) &&
        !normalized.svgPath &&
        !normalized.imageSrc
      ) {
        normalized.type = "text";
      }

      const shape = generateShapeByShapeType(normalized as any, board, board.ctx);
      if (shape) restored.push(shape);
    }

    if (restored.length > 0) {
      board.shapeStore.insert(...restored);

      for (const obj of data) {
        if (!obj.id || !Array.isArray(obj.connections) || obj.connections.length === 0) continue;
        const shape = board.shapeStore.get(obj.id);
        if (!shape) continue;

        for (const conn of obj.connections) {
          if (!conn.shapeId) continue;
          const targetShape = board.shapeStore.get(conn.shapeId);
          if (!targetShape) continue;
          shape.connections.add({
            s: targetShape,
            connected: conn.connected,
            anchor: conn.anchor,
            coords: conn.coords ? { x: conn.coords.x ?? 50, y: conn.coords.y ?? 50 } : { x: 50, y: 50 },
          });
        }
      }

      restored.forEach((shape) => {
        if (shape.type !== "line" && shape.connections.size() > 0) {
          const p = { x: shape.left, y: shape.top };
          shape.dragging(p, p);
        }
      });

      board.renderImmediate();
      return true;
    }
    return false;
  }, []);

  /** Serialize all shapes in the store to localStorage */
  // const saveShapesToStorage = React.useMemo(() => debounce((board: Board) => {
  //   try {
  //     const serialized = serializeBoard(board);
  //     localStorage.setItem(STORAGE_KEY, JSON.stringify(serialized));
  //   } catch (err) {
  //     console.error("Failed to save shapes to localStorage", err);
  //   }
  // }, 200), [serializeBoard]);

  const saveStatStateToLocalStorage = (v: boolean) => {
    try {
      localStorage.setItem(STAT_STORAGE_KEY, String(v));
      setStat(v);
    } catch {
      console.error("");
    }
  }

  const saveViewToStorage = React.useCallback((board: Board) => {
    try {
      localStorage.setItem(VIEW_STORAGE_KEY, JSON.stringify(board.view));
    } catch (err) {
      console.error("Failed to save view to localStorage", err);
    }
  }, []);

  const loadViewFromStorage = React.useCallback((board: Board) => {
    try {
      const raw = localStorage.getItem(VIEW_STORAGE_KEY);
      if (!raw) return;
      const view = JSON.parse(raw);
      if (
        typeof view.x === "number" &&
        typeof view.y === "number" &&
        typeof view.scl === "number"
      ) {
        board.view.x = view.x;
        board.view.y = view.y;
        board.view.scl = view.scl;
      }
    } catch (err) {
      console.error("Failed to load view from localStorage", err);
    }
  }, []);

  /** Load shapes from localStorage and add them to the board */
  const loadShapesFromStorage = React.useCallback(async (board: Board) => {
    const s = await db.shapes.toArray();
    return restoreShapesFromData(board, s);
  }, [restoreShapesFromData]);

  const onDelete = React.useCallback(
    async (shapes: Shape[]) => {
      onDeleteShape?.(shapes);
      await Promise.all(shapes.map(async (shape) => {
        await db.shapes.delete(shape.ID());
      }))
    },
    [onDeleteShape],
  );

  const onMouseMove = React.useCallback(
    (e: EventData) => {
      if (provider) {
        const now = Date.now();
        if (now - lastCursorUpdate < THROTTLE_MS) return;
        lastCursorUpdate = now;
        const x = e.e.x ?? 0;
        const y = e.e.y ?? 0;
        provider?.awareness?.setLocalStateField("cursor", {
          x, y, id: provider.awareness.clientID
        })
      }
    },
    [provider],
  );

  // Keep a stable ref to the onShapesChanged callback
  const onShapesChangedRef = React.useRef(onShapesChanged);
  onShapesChangedRef.current = onShapesChanged;

  const hasInitialShapes = !!initialShapes;

  const handleUndo = React.useCallback((board: Board) => {
    if (undoStack.current.length > 1) { // Leave the very first state intact
      isUndoing.current = true;
      const currentState = undoStack.current.pop()!;
      redoStack.current.push(currentState);
      const prevState = undoStack.current[undoStack.current.length - 1];
      restoreShapesFromData(board, prevState);
      // saveShapesToStorage(board);
      isUndoing.current = false;
      setHistoryVersion((v) => v + 1);
    }
  }, [restoreShapesFromData])

  const handleRedo = React.useCallback((board: Board) => {
    if (redoStack.current.length > 0) {
      isUndoing.current = true;
      const nextState = redoStack.current.pop()!;
      undoStack.current.push(nextState);
      restoreShapesFromData(board, nextState);
      // saveShapesToStorage(board);
      isUndoing.current = false;
      setHistoryVersion((v) => v + 1);
    }
  }, [restoreShapesFromData])

  React.useEffect(() => {
    if (!boardRef.current) return;
    const newBoard = boardRef.current;

    // Notify parent that board is ready
    onBoardReady?.(newBoard);

    const onMouseUp = (e: EventData) => {
      if (e.e.target?.length) {
        setActiveShape(e.e.target[e.e.target.length - 1]);
      }
      pushHistory(newBoard);
      if (onShapesChangedRef.current) {
        onShapesChangedRef.current(newBoard);
      } else if (!hasInitialShapes) {
        // saveShapesToStorage(newBoard);
      }
    }

    const onMouseDown = (e: EventData) => {
      if (e.e.target?.length) {
        setActiveShape(e.e.target[e.e.target.length - 1]);
      }
    }

    newBoard.on("mouseup", onMouseUp);
    newBoard.on("mousedown", onMouseDown);
    newBoard.on("mousemove", onMouseMove);
    newBoard.on("shape:delete", (e) => {
      onDelete(e.e.target || []);
      pushHistory(newBoard);
    });
    newBoard.on("shape:resize", () => { });
    newBoard.on("shape:move", () => { });
    newBoard.on("shape:updated", async ({ e: { target } }) => {
      if (onShapesChangedRef.current) {
        onShapesChangedRef.current(newBoard);
      } else if (!hasInitialShapes && target) {
        await Promise.all(target?.map(async (s) => {
          if (s.type !== "selection" && !s.groupId) {
            await db.shapes.put(s.toObject(), s.id);
          }
        }));
      }
    });
    newBoard.on("shape:created", (e) => {
      pushHistory(newBoard);
      if (onShapesChangedRef.current) {
        onShapesChangedRef.current(newBoard);
      } else if (!hasInitialShapes) {
        e.e.target?.map((s) => {
          if (s.type !== "selection" && !s.groupId) {
            db.shapes.put(s.toObject(), s.id);
          }
        })
      }
    });

    // Load shapes - priority: initialShapes > localStorage > default
    if (initialShapes && initialShapes.length > 0) {
      void loadShapesFromProps(
        newBoard,
        initialShapes.map((s) => ({ id: s.id || crypto.randomUUID(), props: s })),
      ).then(() => {
        newBoard.renderImmediate();
        pushHistory(newBoard);
      });
    } else if (!skipLocalStorage) {
      loadViewFromStorage(newBoard);
      const loaded = loadShapesFromStorage(newBoard);
      if (!loaded) {
        const defaultShape = new Rect({
          ctx: newBoard.ctx,
          _board: newBoard,
          left: width / 2 - 50,
          top: height / 2 - 50,
          width: 100,
          height: 100,
        });
        newBoard.add(defaultShape);
      }
      pushHistory(newBoard);
    }

    // Save when shapes are deleted via keyboard and handle Undo/Redo
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isEditingText(e)) return;
      if (e.key === "Escape") {
        if (mode.m !== "cursor") {
          setMode({ m: "cursor", sm: "free" });
        }
      } else if (e.ctrlKey && e.key === "z") {
        e.preventDefault();
        if (e.shiftKey) {
          // Redo (Ctrl+Shift+Z)
          handleRedo(newBoard);
        } else {
          // Undo (Ctrl+Z)
          handleUndo(newBoard);
        }
      } else if (e.ctrlKey && e.key === "y") {
        e.preventDefault();
        // Redo (Ctrl+Y)
        handleRedo(newBoard);
      } else if (e.key === "Delete") {
        requestAnimationFrame(() => {
          if (onShapesChangedRef.current) {
            onShapesChangedRef.current(newBoard);
          } else if (!hasInitialShapes) {
            // saveShapesToStorage(newBoard);
          }
        });
      }
    };
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  React.useEffect(() => {
    if (!boardRef.current) return;
    boardRef.current.hoverEffect = isHover;
  }, [isHover]);

  const handleModeChange = React.useCallback((m: modes, sm: submodes | null) => {
    if (!boardRef.current) return;
    setMode({ m, sm });
    boardRef.current.setMode = { m, sm, originUi: true };

    setTools((prev) => {
      const tool = prev.find((t) => t.mode === m);
      if (!tool) return prev;

      const submIndex = tool.subMode.findIndex((sb) => sb.sm === sm);
      if (submIndex === -1) return prev; // submode not in toolbar — still forwarded above

      const subm = tool.subMode[submIndex];

      tool.I = subm.I;

      if (submIndex > 0) {
        [tool.subMode[submIndex], tool.subMode[0]] = [tool.subMode[0], tool.subMode[submIndex]];
      }

      return [...prev];
    });
  }, []);

  // Keyboard shortcuts
  React.useEffect(() => {
    const SHORTCUT_MAP: Record<string, { mode: modes; defaultSm: submodes | null }> = {
      v: { mode: "cursor", defaultSm: "free" },
      r: { mode: "shape", defaultSm: "rect" },
      o: { mode: "shape", defaultSm: "circle" },
      d: { mode: "draw", defaultSm: "pencil" },
      l: { mode: "line", defaultSm: "line:anchor" },
      t: { mode: "text", defaultSm: null },
      e: { mode: "eraser", defaultSm: null },
      i: { mode: "image", defaultSm: null },
    };

    const NUMBER_KEYS = ["1", "2", "3", "4", "5", "6", "7"];

    const handleShortcut = (e: KeyboardEvent) => {
      if (isEditingText(e)) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      const key = e.key.toLowerCase();

      const numIdx = NUMBER_KEYS.indexOf(key);
      if (numIdx !== -1 && numIdx < tools.length) {
        const tool = tools[numIdx];
        const sm = tool.subMode.length > 0 ? tool.subMode[0].sm : null;
        handleModeChange(tool.mode, sm);
        return;
      }

      const mapping = SHORTCUT_MAP[key];
      if (!mapping) return;

      const { mode: targetMode, defaultSm } = mapping;

      if (boardRef.current && mode.m === targetMode) {
        const tool = tools.find((t) => t.mode === targetMode);
        if (tool && tool.subMode.length > 1) {
          const currentIdx = tool.subMode.findIndex((s) => s.sm === mode.sm);
          const nextIdx = (currentIdx + 1) % tool.subMode.length;
          handleModeChange(targetMode, tool.subMode[nextIdx].sm);
          return;
        }
      }

      handleModeChange(targetMode, defaultSm);
    };

    document.addEventListener("keydown", handleShortcut);
    return () => document.removeEventListener("keydown", handleShortcut);
  }, [mode, tools, handleModeChange]);

  // Space held -> grab mode (only from cursor mode); release -> back to cursor
  React.useEffect(() => {
    if (mode.m !== "cursor") return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== "Space" || e.repeat) return;
      if (isEditingText(e)) return;
      if (mode.sm === "grab") return;
      e.preventDefault();
      handleModeChange("cursor", "grab");
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code !== "Space") return;
      if (isEditingText(e)) return;
      handleModeChange("cursor", "free");
    };

    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("keyup", onKeyUp);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("keyup", onKeyUp);
    };
  }, [mode, handleModeChange]);

  const handleZoom = React.useCallback((v: boolean) => {
    if (!boardRef.current) return;

    let nextScl = boardRef.current.view.scl;
    if (v) {
      nextScl += 0.1;
    } else {
      nextScl -= 0.1;
    }

    if (nextScl < 0.1) nextScl = 0.1;
    if (nextScl > 5) nextScl = 5;

    boardRef.current.view.scl = nextScl;

    // Keep targetView in sync so wheel scroll doesn't snap back
    if ((boardRef.current as any).targetView) {
      (boardRef.current as any).targetView.scl = nextScl;
    }

    setZoom(nextScl * 100);
    boardRef.current.render();
  }, []);

  const handleCenter = React.useCallback(() => {
    if (!boardRef.current) return;

    [boardRef.current.view.x, boardRef.current.view.y] = [0, 0];
    boardRef.current.render();
    setOffset([0, 0]);
  }, []);

  const importLibrary = React.useCallback((library: any) => {
    if (library?.type !== "board-library" || !Array.isArray(library.libraryItems)) {
      console.error("Invalid library format");
      return;
    }

    const newShapes: { sm: submodes; I: LucideIcon | string }[] = [];

    library.libraryItems.forEach((item: any) => {
      if (item.name && item.svg && boardRef.current) {
        // Register the SVG as a custom shape
        const success = boardRef.current.registerSvgIcon(item.name, item.svg);
        if (success) {
          newShapes.push({ sm: item.name as submodes, I: item.svg });
        }
      }
    });

    if (newShapes.length > 0) {
      setTools((prev) => {
        const newTools = [...prev];
        const shapeToolIndex = newTools.findIndex((t) => t.mode === "shape");
        if (shapeToolIndex !== -1) {
          const shapeTool = { ...newTools[shapeToolIndex] };
          shapeTool.subMode = [...shapeTool.subMode, ...newShapes];
          newTools[shapeToolIndex] = shapeTool;
        }
        return newTools;
      });
    }
  }, []);

  const exportBoardAsLibrary = React.useCallback(async () => {
    if (!boardRef.current) return;

    const board = boardRef.current;
    const elements: Record<string, any>[] = [];

    board.shapeStore.forEach((shape) => {
      if (shape.type !== "selection") {
        elements.push(shape.toObject());
      }
      return false;
    });

    if (elements.length === 0) {
      console.warn("Nothing to export: board has no shapes.");
      return;
    }

    const created = Date.now();
    const item = {
      id: `board-${created}`,
      status: "published",
      created,
      name: `Board ${new Date(created).toLocaleString()}`,
      elements,
    };

    const payload = {
      type: "board-library",
      version: 1,
      source: "Board",
      libraryItems: [item],
    };

    try {
      await saveLibraryItems({
        elements: [],
        id: item.id,
        status: "published",
      });
    } catch (err) {
      console.error("Failed to save board library item locally", err);
    }

    try {
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `board-library-${created}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Failed to download board library file", err);
    }
  }, []);

  return (
    <div
      ref={setPortalContainer}
      className="board-theme-scope"
      style={{
        ...BOARD_UI_THEME_TOKENS[getResolvedTheme(boardTheme)],
        color: "var(--foreground)",
        colorScheme: getResolvedTheme(boardTheme),
        position: "relative",
        width: "100%",
        height: "100%",
      }}
    >
      <PortalContainerProvider container={portalContainer}>
        <TooltipProvider>
          <ContextMenu>
        <BoardContext.Provider
          value={{
            snapGrid,
            setSnapGrid: handleSetGridSnap,
            undoStack: undoStack.current,
            redoStack: redoStack.current,
            historyVersion,
            undo() {
              if (!boardRef.current) return;
              handleUndo(boardRef.current);
            },
            redo() {
              if (!boardRef.current) return;
              handleRedo(boardRef.current);
            },
            stat: isStat,
            setStat: (v) => {
              saveStatStateToLocalStorage(v);
            },
            foreground,
            background,
            theme: boardTheme,
            setTheme: handleThemeChange,
            setForeground: handleUpdateForeground,
            setBackground: handleUpdateBackground,
            onThemeChange,
            setActiveShape: (s) => {
              setActiveShape(s);
            },
            canvas: boardRef.current,
            activeShape,
            tools,
            mode,
            setMode: handleModeChange,
            hover: isHover,
            setHover: (h) => {
              setHover(h);
            },

            snap: isSnap,
            setSnap: (s) => {
              setSnap(s);
            },
            update: () => forceUpdate(),
            importLibrary,

            // Composable UI state
            zoom,
            offset,
            isMinimal,
            setMinimal,
            handleZoom,
            handleCenter,
            exportBoardAsLibrary,
            canvasRef,
            width,
            height,
          }}>
          <React.Suspense fallback={null}>
            {provider && boardRef.current &&
              <RemoteStateManager provider={provider} view={boardRef.current.view} />
            }
          </React.Suspense>
          <ContextMenuTrigger asChild>
            <div className="touch-none" style={{ position: 'relative', width: width + "px", height: height + "px" }}>
              <canvas
                ref={remoteCanvasRef}
                id="board-remote-canvas"
                style={{ width: width + "px", height: height + "px", position: "absolute", left: 0, top: 0, pointerEvents: "none", zIndex: 15 }}
              />
              <canvas
                ref={canvas2Ref}
                id="board-overlay-canvas"
                style={{ width: width + "px", height: height + "px", position: "absolute", left: 0, top: 0, pointerEvents: "none", zIndex: 5 }}
              />
              <canvas
                ref={canvasRef}
                style={{ width: width + "px", height: height + "px", position: "absolute", left: 0, top: 0, zIndex: 10 }}
              />
            </div>
          </ContextMenuTrigger>

          {children}
        </BoardContext.Provider>
        <ContextMenuContent>
          <ContextMenuItem
            onClick={() => {
              handleSetGridSnap(v => !v);
              // borderRef.current?.renderImmediate();
            }}
          >
            {snapGrid && <CheckIcon />} Toggle grid
          </ContextMenuItem>
          <ContextMenuItem
            onClick={() => {
              setSnap(() => !isSnap);
            }}>
            {isSnap && <CheckIcon />}  snap {isSnap ? "off" : "on"}
          </ContextMenuItem>
          <ContextMenuItem
            onClick={() => {
              setMinimal((prev) => !prev);
            }}>
            {isMinimal && <CheckIcon />} Minimal mode
          </ContextMenuItem>
          <ContextMenuItem
            onClick={() => {
              setHover((prev) => !prev);
            }}>
            hover {isHover ? "off" : "on"}
          </ContextMenuItem>
          <ContextMenuItem
            onClick={() => {
              void exportBoardAsLibrary();
            }}>
            make board library
          </ContextMenuItem>
          <ContextMenuItem onClick={() => {
            setStat(!isStat);
            saveStatStateToLocalStorage(!isStat);
          }}>
            {isStat && <CheckIcon />} Stats
          </ContextMenuItem>
          <ContextMenuItem onClick={() => {
            if (!boardRef.current) return;
            const next = !isCanvasLocked;
            setCanvasLock(next);
            boardRef.current.discardActiveShapes();
            try {
              localStorage.setItem(CANVAS_LOCK_KEY, String(next));
            } catch (err) {
              console.error("Failed to save canvas lock state to localStorage", err);
            }
          }}
          >
            {isCanvasLocked ? <LockIcon /> : <UnlockIcon />}
            <span>{isCanvasLocked ? "Unlock" : "Lock"}</span>
          </ContextMenuItem>
        </ContextMenuContent>
          </ContextMenu>
        </TooltipProvider>
      </PortalContainerProvider>
    </div>
  );
};

// function getColorForClient(clientId: number): string {
//   return CURSOR_COLORS[clientId % CURSOR_COLORS.length];
// }

// function RemoteStateManager({ view, provider }: { provider: HocuspocusProvider, view: { x: number, y: number, scl: number } }) {
//   const [cursors, setCursors] = React.useState<RemoteCursor[]>([]);
//   const { activeShape, canvas } = useBoard();

//   React.useEffect(() => {
//     if (!provider) return;
//     if (!activeShape) {
//       provider.awareness?.setLocalStateField("selection", { ids: [] });
//       return;
//     }

//     if (activeShape instanceof ActiveSelection) {
//       const ids = activeShape.shapes.map((s) => s.s.ID());
//       provider.awareness?.setLocalStateField("selection", { ids })
//     } else {
//       provider.awareness?.setLocalStateField("selection", {
//         ids: [activeShape.ID()]
//       })
//     }
//   }, [activeShape])


//   React.useEffect(() => {
//     if (!provider || !canvas) return;
//     const updateCursors = () => {
//       const states = provider.awareness?.getStates();
//       const localID = provider.awareness?.clientID;
//       const remoteCursors: RemoteCursor[] = [];
//       if (!states) return;

//       states.forEach((state, clientId) => {
//         if (clientId === localID) return;
//         if (state.cursor && typeof state.cursor.x === "number") {
//           remoteCursors.push({
//             clientId,
//             cursor: state.cursor as CursorData
//           });
//         }

//         if (state?.selection && state.selection?.ids && state.selection.ids.length > 0) {
//           canvas.remoteSelections.set(clientId, {
//             color: getColorForClient(clientId),
//             shapeIds: state.selection.ids as string[],
//           });
//         } else {
//           canvas.remoteSelections.delete(clientId);
//         }
//       })

//       for (const [clientID] of canvas.remoteSelections.entries()) {
//         if (!states.has(clientID)) {
//           canvas.remoteSelections.delete(clientID);
//         }
//       }

//       canvas.renderRemoteSelectionsAsync();
//       setCursors(remoteCursors);
//     }

//     provider.awareness?.on("change", updateCursors);
//     return () => {
//       provider.awareness?.off("change", updateCursors);
//     }
//   }, [provider, canvas])

//   return <CursorOverlay cursors={cursors} view={view} />
// }

// function CursorOverlay({ cursors, view }: { cursors: RemoteCursor[], view?: { x: number, y: number, scl: number } }) {
//   if (cursors.length === 0) return;

//   return (
//     <div className="fixed inset-0 pointer-events-none overflow-hidden" style={{ zIndex: 45 }}>
//       {cursors.map(({ clientId, cursor }) => {
//         const color = getColorForClient(clientId);
//         const screenX = view ? cursor.x * view.scl + view.x : cursor.x;
//         const screenY = view ? cursor.y * view.scl + view.y : cursor.y;

//         return (
//           <div
//             key={clientId}
//             className="absolute"
//             style={{
//               left: screenX,
//               top: screenY,
//               transition: "left 80ms linear, top 80ms linear",
//             }}>
//             <svg
//               width="16"
//               height="20"
//               viewBox="0 0 16 20"
//               fill="none"
//               style={{ filter: "drop-shadow(0 1px 2px rgba(0,0,0,0.5))" }}>
//               <path
//                 d="M0.928711 0.514648L14.9287 8.51465L7.92871 10.5146L4.92871 18.5146L0.928711 0.514648Z"
//                 fill={color}
//                 stroke="white"
//                 strokeWidth="1"
//                 strokeLinejoin="round"
//               />
//             </svg>
//             <div
//               className="absolute left-4 top-4 px-1.5 py-0.5 rounded text-[10px] font-medium whitespace-nowrap"
//               style={{
//                 backgroundColor: color,
//                 color: "white",
//                 boxShadow: "0 1px 3px rgba(0,0,0,0.3)",
//               }}>
//               {cursor.name || `User ${clientId.toString().slice(-4)}`}
//             </div>
//           </div>
//         );
//       })}
//     </div>
//   );
// }

export { BoardProvider };

// 5.8.3
