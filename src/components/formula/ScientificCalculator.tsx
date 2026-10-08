import React, { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calculator, ArrowRightLeft, History, RotateCcw } from "lucide-react";
import { toast } from "sonner";

export function ScientificCalculator() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [display, setDisplay] = useState("0");
  const [expression, setExpression] = useState("");
  const [memory, setMemory] = useState(0);
  const [angleMode, setAngleMode] = useState<"DEG" | "RAD">("DEG");
  const [history, setHistory] = useState<{ expr: string; res: string }[]>([]);

  // Unit Converter State
  const [unitCategory, setUnitCategory] = useState("length");
  const [unitVal, setUnitVal] = useState<number>(1);
  const [unitFrom, setUnitFrom] = useState("m");
  const [unitTo, setUnitTo] = useState("cm");

  // Factorial Helper
  const fact = (n: number): number => {
    if (n < 0 || !Number.isInteger(n)) return NaN;
    if (n === 0 || n === 1) return 1;
    let r = 1;
    for (let i = 2; i <= n; i++) r *= i;
    return r;
  };

  // Cursor-aware insertion logic
  const insertAtCursor = (textToInsert: string) => {
    if (!inputRef.current) {
      setDisplay((prev) => (prev === "0" ? textToInsert : prev + textToInsert));
      return;
    }

    const input = inputRef.current;
    const start = input.selectionStart ?? display.length;
    const end = input.selectionEnd ?? display.length;

    const currentVal =
      display === "0" && !["+", "-", "×", "÷", "*", "/", "%", "^", "!"].includes(textToInsert)
        ? ""
        : display;

    const newStart = display === "0" && currentVal === "" ? 0 : start;
    const newEnd = display === "0" && currentVal === "" ? 0 : end;

    const newDisplay = currentVal.slice(0, newStart) + textToInsert + currentVal.slice(newEnd);
    const newPos = newStart + textToInsert.length;

    setDisplay(newDisplay);

    setTimeout(() => {
      if (inputRef.current) {
        inputRef.current.focus();
        inputRef.current.setSelectionRange(newPos, newPos);
      }
    }, 0);
  };

  // Cursor-aware backspace logic
  const backspaceAtCursor = () => {
    if (!inputRef.current) {
      if (display.length <= 1) setDisplay("0");
      else setDisplay((prev) => prev.slice(0, -1));
      return;
    }

    const input = inputRef.current;
    const start = input.selectionStart ?? display.length;
    const end = input.selectionEnd ?? display.length;

    if (start !== end) {
      const newDisplay = display.slice(0, start) + display.slice(end);
      setDisplay(newDisplay || "0");
      setTimeout(() => {
        if (inputRef.current) {
          inputRef.current.focus();
          inputRef.current.setSelectionRange(start, start);
        }
      }, 0);
    } else if (start > 0) {
      const newDisplay = display.slice(0, start - 1) + display.slice(start);
      const newPos = start - 1;
      setDisplay(newDisplay || "0");
      setTimeout(() => {
        if (inputRef.current) {
          inputRef.current.focus();
          inputRef.current.setSelectionRange(newPos, newPos);
        }
      }, 0);
    }
  };

  const clearAll = () => {
    setDisplay("0");
    setExpression("");
  };

  // Robust Mathematical Evaluator
  const evaluateResult = () => {
    try {
      let raw = display
        .replace(/×/g, "*")
        .replace(/÷/g, "/")
        .replace(/−/g, "-")
        .replace(/π/g, "Math.PI")
        .replace(/e(?![a-z])/g, "Math.E")
        .replace(/\^/g, "**");

      // Handle Percentage (e.g. 50% => 0.5)
      raw = raw.replace(/(\d+(\.\d+)?)%/g, "($1/100)");

      // Handle Factorial (e.g. 5! => fact(5))
      raw = raw.replace(/(\d+)!/g, "fact($1)");

      // Handle Inverse Trig
      if (angleMode === "DEG") {
        raw = raw
          .replace(/(asin|sin⁻¹)\(([^)]+)\)/g, "(Math.asin($2)*180/Math.PI)")
          .replace(/(acos|cos⁻¹)\(([^)]+)\)/g, "(Math.acos($2)*180/Math.PI)")
          .replace(/(atan|tan⁻¹)\(([^)]+)\)/g, "(Math.atan($2)*180/Math.PI)")
          .replace(/sin\(([^)]+)\)/g, "Math.sin(($1)*Math.PI/180)")
          .replace(/cos\(([^)]+)\)/g, "Math.cos(($1)*Math.PI/180)")
          .replace(/tan\(([^)]+)\)/g, "Math.tan(($1)*Math.PI/180)");
      } else {
        raw = raw
          .replace(/(asin|sin⁻¹)\(([^)]+)\)/g, "Math.asin($2)")
          .replace(/(acos|cos⁻¹)\(([^)]+)\)/g, "Math.acos($2)")
          .replace(/(atan|tan⁻¹)\(([^)]+)\)/g, "Math.atan($2)")
          .replace(/sin\(([^)]+)\)/g, "Math.sin($1)")
          .replace(/cos\(([^)]+)\)/g, "Math.cos($1)")
          .replace(/tan\(([^)]+)\)/g, "Math.tan($1)");
      }

      // Handle Square Root, Cube Root, Logs
      raw = raw
        .replace(/√\(([^)]+)\)/g, "Math.sqrt($1)")
        .replace(/√(\d+(\.\d+)?)/g, "Math.sqrt($1)")
        .replace(/sqrt\(([^)]+)\)/g, "Math.sqrt($1)")
        .replace(/cbrt\(([^)]+)\)/g, "Math.cbrt($1)")
        .replace(/log\(([^)]+)\)/g, "Math.log10($1)")
        .replace(/ln\(([^)]+)\)/g, "Math.log($1)");

      // Construct evaluation function with Math scope and fact helper
      const evalFn = new Function("fact", `"use strict"; return (${raw});`);
      let res = evalFn(fact);

      if (typeof res !== "number" || isNaN(res) || !isFinite(res)) {
        toast.error("Invalid Math Expression");
        return;
      }

      // Round small trig floating point errors e.g. sin(180°) -> 0
      if (Math.abs(res) < 1e-12) res = 0;

      // Clean precision formatting
      let formatted = "";
      if (Number.isInteger(res)) {
        formatted = res.toString();
      } else {
        const rounded = parseFloat(res.toFixed(10));
        formatted = rounded.toString();
      }

      setHistory((prev) => [{ expr: display, res: formatted }, ...prev.slice(0, 19)]);
      setExpression(`${display} =`);
      setDisplay(formatted);
    } catch (e) {
      toast.error("Syntax Error in Expression");
    }
  };

  // Memory Operations
  const handleMemory = (op: "M+" | "M-" | "MR" | "MC") => {
    const num = parseFloat(display) || 0;
    if (op === "M+") {
      setMemory((prev) => prev + num);
      toast.success(`Added ${num} to Memory`);
    } else if (op === "M-") {
      setMemory((prev) => prev - num);
      toast.success(`Subtracted ${num} from Memory`);
    } else if (op === "MR") {
      insertAtCursor(memory.toString());
    } else if (op === "MC") {
      setMemory(0);
      toast.info("Memory Cleared");
    }
  };

  // Unit Converter Logic
  const convertUnits = () => {
    const val = unitVal;
    if (unitCategory === "length") {
      const toMeters: Record<string, number> = {
        m: 1,
        cm: 0.01,
        mm: 0.001,
        km: 1000,
        inch: 0.0254,
        ft: 0.3048,
        yd: 0.9144,
        mile: 1609.34,
      };
      const meters = val * (toMeters[unitFrom] || 1);
      const res = meters / (toMeters[unitTo] || 1);
      return res.toFixed(6);
    }
    if (unitCategory === "mass") {
      const toKg: Record<string, number> = {
        kg: 1,
        g: 0.001,
        mg: 0.000001,
        lb: 0.453592,
        oz: 0.0283495,
        tonne: 1000,
      };
      const kg = val * (toKg[unitFrom] || 1);
      return (kg / (toKg[unitTo] || 1)).toFixed(6);
    }
    if (unitCategory === "temperature") {
      if (unitFrom === "C" && unitTo === "F") return ((val * 9) / 5 + 32).toFixed(2);
      if (unitFrom === "F" && unitTo === "C") return (((val - 32) * 5) / 9).toFixed(2);
      if (unitFrom === "C" && unitTo === "K") return (val + 273.15).toFixed(2);
      if (unitFrom === "K" && unitTo === "C") return (val - 273.15).toFixed(2);
      if (unitFrom === "F" && unitTo === "K") return (((val - 32) * 5) / 9 + 273.15).toFixed(2);
      if (unitFrom === "K" && unitTo === "F") return (((val - 273.15) * 9) / 5 + 32).toFixed(2);
      return val.toString();
    }
    if (unitCategory === "volume") {
      const toL: Record<string, number> = {
        L: 1,
        mL: 0.001,
        m3: 1000,
        cm3: 0.001,
        gal: 3.78541,
      };
      const liters = val * (toL[unitFrom] || 1);
      return (liters / (toL[unitTo] || 1)).toFixed(6);
    }
    return val.toString();
  };

  return (
    <Card className="shadow-md border-purple-100 dark:border-purple-900 bg-card text-card-foreground">
      <CardHeader className="pb-3 border-b border-border">
        <CardTitle className="text-lg font-bold flex items-center gap-2 text-[#5B3E96] dark:text-purple-300">
          <Calculator className="h-5 w-5" />
          Adesua Scientific Calculator & Unit Converter
        </CardTitle>
      </CardHeader>

      <CardContent className="p-4 space-y-4">
        <Tabs defaultValue="calc" className="w-full">
          <TabsList className="grid grid-cols-2 mb-4">
            <TabsTrigger value="calc" className="flex items-center gap-2">
              <Calculator className="h-4 w-4" /> Scientific Calculator
            </TabsTrigger>
            <TabsTrigger value="units" className="flex items-center gap-2">
              <ArrowRightLeft className="h-4 w-4" /> Unit Converter
            </TabsTrigger>
          </TabsList>

          <TabsContent value="calc" className="space-y-4">
            {/* Display Screen with Cursor Positioning & Keyboard Support */}
            <div className="bg-slate-900 text-emerald-400 p-4 rounded-xl shadow-inner space-y-1">
              <div className="text-xs text-slate-400 h-5 overflow-hidden text-right font-mono">
                {expression}
              </div>

              <div className="relative">
                <input
                  ref={inputRef}
                  type="text"
                  value={display}
                  onChange={(e) => setDisplay(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      evaluateResult();
                    }
                  }}
                  className="w-full bg-transparent text-right text-xl md:text-2xl font-extrabold tracking-wider font-mono text-emerald-400 outline-none border-none caret-emerald-300 focus:ring-0"
                />
              </div>

              <div className="flex justify-between items-center text-[11px] text-slate-400 pt-2 border-t border-slate-800">
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setAngleMode(angleMode === "DEG" ? "RAD" : "DEG")}
                    className="h-5 px-1.5 text-[10px] bg-slate-800 hover:bg-slate-700 text-amber-300"
                  >
                    MODE: {angleMode}
                  </Button>
                  <span>M: {memory}</span>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={clearAll}
                  className="h-5 px-1.5 text-[10px] text-rose-400 hover:bg-slate-800"
                >
                  <RotateCcw className="h-3 w-3 mr-1" /> Clear
                </Button>
              </div>
            </div>

            {/* Scientific Function Keypad Grid */}
            <div className="grid grid-cols-6 gap-1.5 text-xs">
              {/* Row 1: Trig Functions */}
              <Button variant="outline" size="sm" onClick={() => insertAtCursor("sin(")}>
                sin
              </Button>
              <Button variant="outline" size="sm" onClick={() => insertAtCursor("cos(")}>
                cos
              </Button>
              <Button variant="outline" size="sm" onClick={() => insertAtCursor("tan(")}>
                tan
              </Button>
              <Button variant="outline" size="sm" onClick={() => insertAtCursor("sin⁻¹(")}>
                sin⁻¹
              </Button>
              <Button variant="outline" size="sm" onClick={() => insertAtCursor("cos⁻¹(")}>
                cos⁻¹
              </Button>
              <Button variant="outline" size="sm" onClick={() => insertAtCursor("tan⁻¹(")}>
                tan⁻¹
              </Button>

              {/* Row 2: Powers, Roots & Factorial */}
              <Button variant="outline" size="sm" onClick={() => insertAtCursor("^")}>
                x^y
              </Button>
              <Button variant="outline" size="sm" onClick={() => insertAtCursor("√(")}>
                √x
              </Button>
              <Button variant="outline" size="sm" onClick={() => insertAtCursor("cbrt(")}>
                ³√x
              </Button>
              <Button variant="outline" size="sm" onClick={() => insertAtCursor("1/(")}>
                1/x
              </Button>
              <Button variant="outline" size="sm" onClick={() => insertAtCursor("!")}>
                x!
              </Button>
              <Button variant="outline" size="sm" onClick={() => insertAtCursor("π")}>
                π
              </Button>

              {/* Row 3: Logarithms & Constants */}
              <Button variant="outline" size="sm" onClick={() => insertAtCursor("log(")}>
                log
              </Button>
              <Button variant="outline" size="sm" onClick={() => insertAtCursor("ln(")}>
                ln
              </Button>
              <Button variant="outline" size="sm" onClick={() => insertAtCursor("e")}>
                e
              </Button>
              <Button variant="outline" size="sm" onClick={() => insertAtCursor("(")}>
                (
              </Button>
              <Button variant="outline" size="sm" onClick={() => insertAtCursor(")")}>
                )
              </Button>
              <Button variant="outline" size="sm" onClick={() => insertAtCursor("%")}>
                %
              </Button>

              {/* Row 4: Memory Ops */}
              <Button variant="secondary" size="sm" onClick={() => handleMemory("M+")}>
                M+
              </Button>
              <Button variant="secondary" size="sm" onClick={() => handleMemory("M-")}>
                M-
              </Button>
              <Button variant="secondary" size="sm" onClick={() => handleMemory("MR")}>
                MR
              </Button>
              <Button variant="secondary" size="sm" onClick={() => handleMemory("MC")}>
                MC
              </Button>
              <Button variant="destructive" size="sm" onClick={clearAll}>
                AC
              </Button>
              <Button variant="outline" size="sm" onClick={backspaceAtCursor}>
                DEL
              </Button>

              {/* Row 5: Numbers & Arithmetic Operators */}
              <Button variant="secondary" size="sm" onClick={() => insertAtCursor("7")}>
                7
              </Button>
              <Button variant="secondary" size="sm" onClick={() => insertAtCursor("8")}>
                8
              </Button>
              <Button variant="secondary" size="sm" onClick={() => insertAtCursor("9")}>
                9
              </Button>
              <Button variant="outline" size="sm" onClick={() => insertAtCursor("÷")}>
                ÷
              </Button>
              <Button variant="outline" size="sm" onClick={() => insertAtCursor("×")}>
                ×
              </Button>
              <Button variant="outline" size="sm" onClick={() => insertAtCursor("−")}>
                −
              </Button>

              <Button variant="secondary" size="sm" onClick={() => insertAtCursor("4")}>
                4
              </Button>
              <Button variant="secondary" size="sm" onClick={() => insertAtCursor("5")}>
                5
              </Button>
              <Button variant="secondary" size="sm" onClick={() => insertAtCursor("6")}>
                6
              </Button>
              <Button variant="outline" size="sm" onClick={() => insertAtCursor("+")}>
                +
              </Button>
              <Button
                variant="default"
                size="sm"
                className="col-span-2 bg-[#5B3E96] hover:bg-[#4A327A] text-white font-bold"
                onClick={evaluateResult}
              >
                =
              </Button>

              <Button variant="secondary" size="sm" onClick={() => insertAtCursor("1")}>
                1
              </Button>
              <Button variant="secondary" size="sm" onClick={() => insertAtCursor("2")}>
                2
              </Button>
              <Button variant="secondary" size="sm" onClick={() => insertAtCursor("3")}>
                3
              </Button>
              <Button variant="secondary" size="sm" onClick={() => insertAtCursor("0")}>
                0
              </Button>
              <Button variant="secondary" size="sm" onClick={() => insertAtCursor(".")}>
                .
              </Button>
              <Button variant="outline" size="sm" onClick={() => insertAtCursor("E")}>
                EXP
              </Button>
            </div>

            {/* History Feed */}
            {history.length > 0 && (
              <div className="border-t border-border pt-3">
                <div className="text-xs font-semibold text-muted-foreground flex items-center gap-1 mb-2">
                  <History className="h-3.5 w-3.5" /> Recent Calculations
                </div>
                <div className="space-y-1 max-h-28 overflow-y-auto text-xs font-mono">
                  {history.map((h, idx) => (
                    <div
                      key={idx}
                      className="flex justify-between p-1 rounded hover:bg-muted cursor-pointer"
                      onClick={() => {
                        insertAtCursor(h.res);
                      }}
                    >
                      <span className="text-muted-foreground">{h.expr}</span>
                      <span className="font-bold text-[#5B3E96] dark:text-purple-300">
                        = {h.res}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </TabsContent>

          <TabsContent value="units" className="space-y-4">
            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-muted-foreground">
                  Select Quantity Category
                </label>
                <Select
                  value={unitCategory}
                  onValueChange={(val) => {
                    setUnitCategory(val);
                    if (val === "length") {
                      setUnitFrom("m");
                      setUnitTo("cm");
                    }
                    if (val === "mass") {
                      setUnitFrom("kg");
                      setUnitTo("g");
                    }
                    if (val === "temperature") {
                      setUnitFrom("C");
                      setUnitTo("F");
                    }
                    if (val === "volume") {
                      setUnitFrom("L");
                      setUnitTo("mL");
                    }
                  }}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="length">Length & Distance</SelectItem>
                    <SelectItem value="mass">Mass & Weight</SelectItem>
                    <SelectItem value="temperature">Temperature</SelectItem>
                    <SelectItem value="volume">Volume & Capacity</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-center">
                <div>
                  <label className="text-xs font-medium text-muted-foreground">
                    Value to Convert
                  </label>
                  <Input
                    type="number"
                    value={unitVal}
                    onChange={(e) => setUnitVal(parseFloat(e.target.value) || 0)}
                  />
                </div>

                <div>
                  <label className="text-xs font-medium text-muted-foreground">From Unit</label>
                  <Select value={unitFrom} onValueChange={setUnitFrom}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {unitCategory === "length" && (
                        <>
                          <SelectItem value="m">Meters (m)</SelectItem>
                          <SelectItem value="cm">Centimeters (cm)</SelectItem>
                          <SelectItem value="mm">Millimeters (mm)</SelectItem>
                          <SelectItem value="km">Kilometers (km)</SelectItem>
                          <SelectItem value="inch">Inches (in)</SelectItem>
                          <SelectItem value="ft">Feet (ft)</SelectItem>
                          <SelectItem value="mile">Miles (mi)</SelectItem>
                        </>
                      )}
                      {unitCategory === "mass" && (
                        <>
                          <SelectItem value="kg">Kilograms (kg)</SelectItem>
                          <SelectItem value="g">Grams (g)</SelectItem>
                          <SelectItem value="mg">Milligrams (mg)</SelectItem>
                          <SelectItem value="lb">Pounds (lb)</SelectItem>
                          <SelectItem value="oz">Ounces (oz)</SelectItem>
                          <SelectItem value="tonne">Metric Tonnes</SelectItem>
                        </>
                      )}
                      {unitCategory === "temperature" && (
                        <>
                          <SelectItem value="C">Celsius (°C)</SelectItem>
                          <SelectItem value="F">Fahrenheit (°F)</SelectItem>
                          <SelectItem value="K">Kelvin (K)</SelectItem>
                        </>
                      )}
                      {unitCategory === "volume" && (
                        <>
                          <SelectItem value="L">Liters (L)</SelectItem>
                          <SelectItem value="mL">Milliliters (mL)</SelectItem>
                          <SelectItem value="m3">Cubic Meters (m³)</SelectItem>
                          <SelectItem value="gal">US Gallons</SelectItem>
                        </>
                      )}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="text-xs font-medium text-muted-foreground">To Unit</label>
                  <Select value={unitTo} onValueChange={setUnitTo}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {unitCategory === "length" && (
                        <>
                          <SelectItem value="m">Meters (m)</SelectItem>
                          <SelectItem value="cm">Centimeters (cm)</SelectItem>
                          <SelectItem value="mm">Millimeters (mm)</SelectItem>
                          <SelectItem value="km">Kilometers (km)</SelectItem>
                          <SelectItem value="inch">Inches (in)</SelectItem>
                          <SelectItem value="ft">Feet (ft)</SelectItem>
                          <SelectItem value="mile">Miles (mi)</SelectItem>
                        </>
                      )}
                      {unitCategory === "mass" && (
                        <>
                          <SelectItem value="kg">Kilograms (kg)</SelectItem>
                          <SelectItem value="g">Grams (g)</SelectItem>
                          <SelectItem value="mg">Milligrams (mg)</SelectItem>
                          <SelectItem value="lb">Pounds (lb)</SelectItem>
                          <SelectItem value="oz">Ounces (oz)</SelectItem>
                          <SelectItem value="tonne">Metric Tonnes</SelectItem>
                        </>
                      )}
                      {unitCategory === "temperature" && (
                        <>
                          <SelectItem value="C">Celsius (°C)</SelectItem>
                          <SelectItem value="F">Fahrenheit (°F)</SelectItem>
                          <SelectItem value="K">Kelvin (K)</SelectItem>
                        </>
                      )}
                      {unitCategory === "volume" && (
                        <>
                          <SelectItem value="L">Liters (L)</SelectItem>
                          <SelectItem value="mL">Milliliters (mL)</SelectItem>
                          <SelectItem value="m3">Cubic Meters (m³)</SelectItem>
                          <SelectItem value="gal">US Gallons</SelectItem>
                        </>
                      )}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Conversion Result Card */}
              <div className="p-4 rounded-xl bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800 text-center">
                <span className="text-xs text-muted-foreground block font-medium">
                  Converted Value
                </span>
                <span className="text-2xl font-bold text-[#5B3E96] dark:text-purple-300 font-mono">
                  {unitVal} {unitFrom} = {convertUnits()} {unitTo}
                </span>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
