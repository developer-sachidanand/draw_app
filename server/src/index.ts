import { WebSocketServer, WebSocket } from "ws";
import type { ClientMessage, ServerMessage, Shape } from "./types.js";

const PORT = Number(process.env.PORT) || 8080;

const shapes = new Map<string, Shape>();
const wss = new WebSocketServer({ port: PORT });

function send(ws: WebSocket, message: ServerMessage) {
  ws.send(JSON.stringify(message));
}

function broadcast(message: ServerMessage, except?: WebSocket) {
  const data = JSON.stringify(message);
  for (const client of wss.clients) {
    if (client !== except && client.readyState === WebSocket.OPEN) {
      client.send(data);
    }
  }
}

wss.on("connection", (ws) => {
  send(ws, { type: "sync", shapes: [...shapes.values()] });

  ws.on("message", (raw) => {
    let message: ClientMessage;
    try {
      message = JSON.parse(raw.toString());
    } catch {
      return;
    }

    switch (message.type) {
      case "shape:add":
      case "shape:update":
        shapes.set(message.shape.id, message.shape);
        broadcast(message, ws);
        break;
      case "shape:delete":
        shapes.delete(message.id);
        broadcast(message, ws);
        break;
    }
  });
});

console.log(`WebSocket server listening on ws://localhost:${PORT}`);
