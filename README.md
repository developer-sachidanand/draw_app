# draw_app

Minimal Excalidraw-style collaborative drawing app.

- **frontend/** — React + TypeScript (Vite), HTML canvas drawing UI
- **server/** — Node + TypeScript WebSocket (`ws`) server for real-time sync

Currently supports one shape: **rectangle** — draw, select, move, and delete, synced live across all connected clients.

## Run

Server:

```bash
cd server
npm install
npm run dev   # ws://localhost:8080
```

Frontend:

```bash
cd frontend
npm install
npm run dev   # http://localhost:5173
```

Open the app in two browser tabs to see real-time sync. Set `VITE_WS_URL` to point the frontend at a different server URL.

## Usage

- **Rectangle** tool: click and drag on the canvas to draw.
- **Select** tool: click a rectangle to select it, drag to move, press Delete/Backspace to remove.
