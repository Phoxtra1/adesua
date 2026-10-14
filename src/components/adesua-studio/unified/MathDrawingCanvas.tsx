import React, { useRef, useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import {
  PenTool,
  Eraser,
  Square,
  Circle,
  Slash,
  Grid,
  RotateCcw,
  Download,
  Calculator,
  Compass,
  Palette,
  Sparkles,
  Maximize2,
  Minimize2,
} from "lucide-react";

interface MathDrawingCanvasProps {
  level?: string;
  initialTool?: "pen" | "line" | "rect" | "circle" | "contour";
}

export const MathDrawingCanvas: React.FC<MathDrawingCanvasProps> = ({
  level = "JHS",
  initialTool = "pen",
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [activeTool, setActiveTool] = useState<"pen" | "line" | "rect" | "circle" | "contour" | "eraser">(initialTool);
  const [strokeColor, setStrokeColor] = useState<string>("#38BDF8");
  const [lineWidth, setLineWidth] = useState<number>(3);
  const [showGrid, setShowGrid] = useState<boolean>(true);
  const [startPos, setStartPos] = useState<{ x: number; y: number } | null>(null);
  const [snapshot, setSnapshot] = useState<ImageData | null>(null);

  // Math calculator / formula helper
  const [mathExpression, setMathExpression] = useState<string>("6 * 8 / 2");
  const [calcResult, setCalcResult] = useState<string>("24");

  // Colors palette
  const colors = ["#38BDF8", "#34D399", "#FBBF24", "#F87171", "#A78BFA", "#FFFFFF"];

  // Initialize and redraw grid
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Handle high DPI
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * window.devicePixelRatio;
    canvas.height = rect.height * window.devicePixelRatio;
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio);

    drawGrid(ctx, rect.width, rect.height);
  }, [showGrid]);

  const drawGrid = (ctx: CanvasRenderingContext2D, width: number, height: number) => {
    // Fill dark background
    ctx.fillStyle = "#0c0d14";
    ctx.fillRect(0, 0, width, height);

    if (!showGrid) return;

    ctx.strokeStyle = "#1e2235";
    ctx.lineWidth = 1;

    const gridSize = 30;
    // Vertical grid lines
    for (let x = 0; x < width; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }

    // Horizontal grid lines
    for (let y = 0; y < height; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    // Coordinate Origin Axes
    const centerX = Math.floor(width / (2 * gridSize)) * gridSize;
    const centerY = Math.floor(height / (2 * gridSize)) * gridSize;

    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 2;

    // X Axis
    ctx.beginPath();
    ctx.moveTo(0, centerY);
    ctx.lineTo(width, centerY);
    ctx.stroke();

    // Y Axis
    ctx.beginPath();
    ctx.moveTo(centerX, 0);
    ctx.lineTo(centerX, height);
    ctx.stroke();

    // Labels
    ctx.fillStyle = "#64748B";
    ctx.font = "10px monospace";
    ctx.fillText("(0, 0)", centerX + 6, centerY - 6);
    ctx.fillText("X+", width - 20, centerY - 6);
    ctx.fillText("Y+", centerX + 6, 16);
  };

  const getCoordinates = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();

    if ("touches" in e) {
      const touch = e.touches[0];
      return {
        x: touch.clientX - rect.left,
        y: touch.clientY - rect.top,
      };
    } else {
      return {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      };
    }
  };

  const startDraw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const pos = getCoordinates(e);
    setIsDrawing(true);
    setStartPos(pos);

    // Save snapshot for geometric shapes preview
    setSnapshot(ctx.getImageData(0, 0, canvas.width, canvas.height));

    if (activeTool === "pen" || activeTool === "eraser" || activeTool === "contour") {
      ctx.beginPath();
      ctx.moveTo(pos.x, pos.y);
      ctx.strokeStyle = activeTool === "eraser" ? "#0c0d14" : strokeColor;
      ctx.lineWidth = activeTool === "eraser" ? lineWidth * 4 : lineWidth;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
    }
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing || !startPos) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const pos = getCoordinates(e);

    if (activeTool === "pen" || activeTool === "eraser" || activeTool === "contour") {
      ctx.lineTo(pos.x, pos.y);
      ctx.stroke();
    } else if (snapshot) {
      // Restore previous snapshot to avoid trail while dragging shapes
      ctx.putImageData(snapshot, 0, 0);

      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = lineWidth;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      if (activeTool === "line") {
        ctx.beginPath();
        ctx.moveTo(startPos.x, startPos.y);
        ctx.lineTo(pos.x, pos.y);
        ctx.stroke();

        // Calculate and show live length
        const dx = pos.x - startPos.x;
        const dy = pos.y - startPos.y;
        const length = Math.round(Math.sqrt(dx * dx + dy * dy));
        ctx.fillStyle = strokeColor;
        ctx.font = "11px monospace";
        ctx.fillText(`${length}px`, (startPos.x + pos.x) / 2 + 5, (startPos.y + pos.y) / 2 - 5);
      } else if (activeTool === "rect") {
        const w = pos.x - startPos.x;
        const h = pos.y - startPos.y;
        ctx.beginPath();
        ctx.rect(startPos.x, startPos.y, w, h);
        ctx.stroke();

        ctx.fillStyle = strokeColor;
        ctx.font = "11px monospace";
        ctx.fillText(`Area: ${Math.abs(Math.round(w * h))} px²`, startPos.x + 6, startPos.y + 16);
      } else if (activeTool === "circle") {
        const radius = Math.sqrt(
          Math.pow(pos.x - startPos.x, 2) + Math.pow(pos.y - startPos.y, 2)
        );
        ctx.beginPath();
        ctx.arc(startPos.x, startPos.y, radius, 0, 2 * Math.PI);
        ctx.stroke();

        ctx.fillStyle = strokeColor;
        ctx.font = "11px monospace";
        ctx.fillText(`r = ${Math.round(radius)}px`, startPos.x + 6, startPos.y - 6);
      }
    }
  };

  const stopDraw = () => {
    setIsDrawing(false);
    setStartPos(null);
    setSnapshot(null);
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    drawGrid(ctx, rect.width, rect.height);
    toast.info("Canvas cleared.");
  };

  const handleCalculate = () => {
    try {
      // Safe math evaluation
      const sanitized = mathExpression.replace(/[^0-9+\-*/().%^ ]/g, "");
      const res = Function(`"use strict"; return (${sanitized})`)();
      setCalcResult(String(res));
      toast.success(`Calculated: ${sanitized} = ${res}`);
    } catch {
      setCalcResult("Error");
      toast.error("Invalid mathematical expression.");
    }
  };

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement("a");
    link.download = `adesua-math-drawing-${Date.now()}.png`;
    link.href = canvas.toDataURL();
    link.click();
    toast.success("Drawing exported successfully!");
  };

  return (
    <div className="space-y-4">
      {/* Canvas Toolbar */}
      <div className="bg-stone-900 border border-stone-800 rounded-2xl p-4 shadow-xl flex flex-wrap items-center justify-between gap-3">
        {/* Drawing Tools */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <Button
            size="sm"
            variant={activeTool === "pen" ? "default" : "outline"}
            onClick={() => setActiveTool("pen")}
            className={`text-xs h-8 ${activeTool === "pen" ? "bg-cyan-600 hover:bg-cyan-500 text-white" : "border-stone-700 text-stone-300"}`}
          >
            <PenTool className="w-3.5 h-3.5 mr-1" />
            Pen / Touch
          </Button>

          <Button
            size="sm"
            variant={activeTool === "line" ? "default" : "outline"}
            onClick={() => setActiveTool("line")}
            className={`text-xs h-8 ${activeTool === "line" ? "bg-cyan-600 hover:bg-cyan-500 text-white" : "border-stone-700 text-stone-300"}`}
          >
            <Slash className="w-3.5 h-3.5 mr-1" />
            Ruler / Line
          </Button>

          <Button
            size="sm"
            variant={activeTool === "rect" ? "default" : "outline"}
            onClick={() => setActiveTool("rect")}
            className={`text-xs h-8 ${activeTool === "rect" ? "bg-cyan-600 hover:bg-cyan-500 text-white" : "border-stone-700 text-stone-300"}`}
          >
            <Square className="w-3.5 h-3.5 mr-1" />
            Rectangle
          </Button>

          <Button
            size="sm"
            variant={activeTool === "circle" ? "default" : "outline"}
            onClick={() => setActiveTool("circle")}
            className={`text-xs h-8 ${activeTool === "circle" ? "bg-cyan-600 hover:bg-cyan-500 text-white" : "border-stone-700 text-stone-300"}`}
          >
            <Circle className="w-3.5 h-3.5 mr-1" />
            Circle
          </Button>

          <Button
            size="sm"
            variant={activeTool === "contour" ? "default" : "outline"}
            onClick={() => setActiveTool("contour")}
            className={`text-xs h-8 ${activeTool === "contour" ? "bg-cyan-600 hover:bg-cyan-500 text-white" : "border-stone-700 text-stone-300"}`}
          >
            <Compass className="w-3.5 h-3.5 mr-1" />
            Contour Curve
          </Button>

          <Button
            size="sm"
            variant={activeTool === "eraser" ? "default" : "outline"}
            onClick={() => setActiveTool("eraser")}
            className={`text-xs h-8 ${activeTool === "eraser" ? "bg-rose-600 hover:bg-rose-500 text-white" : "border-stone-700 text-stone-300"}`}
          >
            <Eraser className="w-3.5 h-3.5 mr-1" />
            Eraser
          </Button>
        </div>

        {/* Color Palette & Grid Toggle */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 bg-stone-950 p-1 rounded-xl border border-stone-800">
            {colors.map((c) => (
              <button
                key={c}
                onClick={() => setStrokeColor(c)}
                className={`w-5 h-5 rounded-full transition-transform ${strokeColor === c ? "scale-125 ring-2 ring-white" : "opacity-75 hover:opacity-100"}`}
                style={{ backgroundColor: c }}
                title={`Color ${c}`}
              />
            ))}
          </div>

          <Button
            size="sm"
            variant="outline"
            onClick={() => setShowGrid(!showGrid)}
            className={`text-xs h-8 border-stone-700 ${showGrid ? "text-cyan-400 border-cyan-800/60" : "text-stone-400"}`}
          >
            <Grid className="w-3.5 h-3.5 mr-1" />
            {showGrid ? "Grid ON" : "Grid OFF"}
          </Button>

          <Button
            size="sm"
            variant="outline"
            onClick={handleClear}
            className="text-xs h-8 border-stone-700 text-stone-300 hover:bg-stone-800"
          >
            <RotateCcw className="w-3.5 h-3.5 mr-1" />
            Clear
          </Button>

          <Button
            size="sm"
            onClick={handleDownload}
            className="text-xs h-8 bg-emerald-600 hover:bg-emerald-500 text-white"
          >
            <Download className="w-3.5 h-3.5 mr-1" />
            Export
          </Button>
        </div>
      </div>

      {/* Main Freehand Canvas Frame */}
      <div className="relative w-full rounded-2xl border border-stone-800 bg-[#0c0d14] overflow-hidden shadow-2xl">
        <canvas
          ref={canvasRef}
          onMouseDown={startDraw}
          onMouseMove={draw}
          onMouseUp={stopDraw}
          onMouseLeave={stopDraw}
          onTouchStart={startDraw}
          onTouchMove={draw}
          onTouchEnd={stopDraw}
          className="w-full h-[450px] cursor-crosshair touch-none select-none block"
        />

        {/* Interactive Helper Overlay Bottom Bar */}
        <div className="absolute bottom-3 left-3 right-3 bg-stone-900/90 border border-stone-800 backdrop-blur-md rounded-xl p-3 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          {/* Quick Math Expression Evaluator */}
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <Calculator className="w-4 h-4 text-cyan-400 shrink-0" />
            <span className="text-stone-400 font-semibold shrink-0">Formula / Calculation:</span>
            <Input
              value={mathExpression}
              onChange={(e) => setMathExpression(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleCalculate()}
              placeholder="e.g. 1/2 * base * height"
              className="h-7 text-xs bg-stone-950 border-stone-700 text-white w-48 font-mono"
            />
            <Button size="sm" onClick={handleCalculate} className="h-7 text-[11px] bg-cyan-600 hover:bg-cyan-500 text-white px-2.5">
              Eval
            </Button>
            <span className="font-mono font-bold text-emerald-400">= {calcResult}</span>
          </div>

          <div className="text-stone-400 text-[11px] flex items-center gap-3">
            <span>Draw with touch, mouse, or stylus pen</span>
            <span className="text-stone-600">•</span>
            <span className="text-cyan-300 font-semibold">Active: {activeTool.toUpperCase()} Mode</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MathDrawingCanvas;
