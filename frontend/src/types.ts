export interface RectShape {
  id: string;
  type: "rect";
  x: number;
  y: number;
  width: number;
  height: number;
}

export type Shape = RectShape;

export type ClientMessage =
  | { type: "shape:add"; shape: Shape }
  | { type: "shape:update"; shape: Shape }
  | { type: "shape:delete"; id: string };

export type ServerMessage = ClientMessage | { type: "sync"; shapes: Shape[] };

export type Tool = "select" | "rect";
