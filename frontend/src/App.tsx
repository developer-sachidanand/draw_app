import { useState } from "react";
import Canvas from "./Canvas";
import type { Tool } from "./types";
import "./App.css";

export default function App() {
  const [tool, setTool] = useState<Tool>("select");

  return (
    <div className="app">
      <div className="toolbar">
        <button
          className={tool === "select" ? "active" : ""}
          onClick={() => setTool("select")}
          title="Select (move shapes, Delete to remove)"
        >
          Select
        </button>
        <button
          className={tool === "rect" ? "active" : ""}
          onClick={() => setTool("rect")}
          title="Rectangle (click and drag to draw)"
        >
          Rectangle
        </button>
      </div>
      <Canvas tool={tool} onToolChange={setTool} />
    </div>
  );
}
