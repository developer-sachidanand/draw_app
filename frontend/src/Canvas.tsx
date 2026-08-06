import { useCallback, useEffect, useRef, useState } from "react";
import type { ClientMessage, ServerMessage, Shape, Tool } from "./types";
import { useSocket } from "./useSocket";

const HANDLE_COLOR = "#6965db";

function normalizeRect(shape: Shape): Shape {
  const x = shape.width < 0 ? shape.x + shape.width : shape.x;
  const y = shape.height < 0 ? shape.y + shape.height : shape.y;
  return { ...shape, x, y, width: Math.abs(shape.width), height: Math.abs(shape.height) };
}

function hitTest(shape: Shape, px: number, py: number): boolean {
  return px >= shape.x && px <= shape.x + shape.width && py >= shape.y && py <= shape.y + shape.height;
}

type DragState =
  | { mode: "draw"; id: string; startX: number; startY: number }
  | { mode: "move"; id: string; offsetX: number; offsetY: number }
  | null;

export default function Canvas({ tool, onToolChange }: { tool: Tool; onToolChange: (tool: Tool) => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [shapes, setShapes] = useState<Map<string, Shape>>(new Map());
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const dragRef = useRef<DragState>(null);

  const handleMessage = useCallback((message: ServerMessage) => {
    setShapes((prev) => {
      const next = new Map(prev);
      switch (message.type) {
        case "sync":
          next.clear();
          for (const shape of message.shapes) next.set(shape.id, shape);
          break;
        case "shape:add":
        case "shape:update":
          next.set(message.shape.id, message.shape);
          break;
        case "shape:delete":
          next.delete(message.id);
          break;
      }
      return next;
    });
  }, []);

  const { connected, send } = useSocket(handleMessage);

  function applyLocal(message: ClientMessage) {
    handleMessage(message);
    send(message);
  }

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const { width, height } = canvas.getBoundingClientRect();
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, width, height);

    for (const shape of shapes.values()) {
      ctx.strokeStyle = "#1e1e1e";
      ctx.lineWidth = 2;
      ctx.strokeRect(shape.x, shape.y, shape.width, shape.height);

      if (shape.id === selectedId) {
        ctx.strokeStyle = HANDLE_COLOR;
        ctx.lineWidth = 1;
        ctx.setLineDash([5, 5]);
        ctx.strokeRect(shape.x - 4, shape.y - 4, shape.width + 8, shape.height + 8);
        ctx.setLineDash([]);
      }
    }
  }, [shapes, selectedId]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.key === "Delete" || event.key === "Backspace") && selectedId) {
        applyLocal({ type: "shape:delete", id: selectedId });
        setSelectedId(null);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  function getPoint(event: React.PointerEvent<HTMLCanvasElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  function onPointerDown(event: React.PointerEvent<HTMLCanvasElement>) {
    event.currentTarget.setPointerCapture(event.pointerId);
    const { x, y } = getPoint(event);

    if (tool === "rect") {
      const id = crypto.randomUUID();
      const shape: Shape = { id, type: "rect", x, y, width: 0, height: 0 };
      dragRef.current = { mode: "draw", id, startX: x, startY: y };
      setSelectedId(id);
      applyLocal({ type: "shape:add", shape });
      return;
    }

    const hit = [...shapes.values()].reverse().find((shape) => hitTest(shape, x, y));
    if (hit) {
      setSelectedId(hit.id);
      dragRef.current = { mode: "move", id: hit.id, offsetX: x - hit.x, offsetY: y - hit.y };
    } else {
      setSelectedId(null);
    }
  }

  function onPointerMove(event: React.PointerEvent<HTMLCanvasElement>) {
    const drag = dragRef.current;
    if (!drag) return;
    const { x, y } = getPoint(event);
    const shape = shapes.get(drag.id);
    if (!shape) return;

    const updated: Shape =
      drag.mode === "draw"
        ? { ...shape, x: drag.startX, y: drag.startY, width: x - drag.startX, height: y - drag.startY }
        : { ...shape, x: x - drag.offsetX, y: y - drag.offsetY };
    applyLocal({ type: "shape:update", shape: updated });
  }

  function onPointerUp() {
    const drag = dragRef.current;
    dragRef.current = null;
    if (!drag) return;

    const shape = shapes.get(drag.id);
    if (!shape) return;

    if (drag.mode === "draw") {
      if (Math.abs(shape.width) < 2 && Math.abs(shape.height) < 2) {
        applyLocal({ type: "shape:delete", id: shape.id });
        setSelectedId(null);
      } else {
        applyLocal({ type: "shape:update", shape: normalizeRect(shape) });
        onToolChange("select");
      }
    }
  }

  return (
    <div className="canvas-container">
      <span className={`status ${connected ? "connected" : "disconnected"}`}>
        {connected ? "Connected" : "Disconnected"}
      </span>
      <canvas
        ref={canvasRef}
        className={`canvas ${tool === "rect" ? "crosshair" : ""}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
      />
    </div>
  );
}
