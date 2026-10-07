import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calculator, ArrowRightLeft, History, RotateCcw } from "lucide-react";
import { toast } from "sonner";

export function ScientificCalculator() {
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

  const appendSymbol = (sym: string) => {
    if (display === "0" && !["+", "-", "*", "/", "%", "^"].includes(sym)) {
      setDisplay(sym);
    } else {
      setDisplay((prev) => prev + sym);
    }
  };

  const clearAll = () => {
    setDisplay("0");
    setExpression("");
  };

  const backspace = () => {
    if (display.length <= 1) {
      setDisplay("0");
    } else {
      setDisplay((prev) => prev.slice(0, -1));
    }
  };

  const evaluateResult = () => {
    try {
      let raw = display
        .replace(/×/g, "*")
        .replace(/÷/g, "/")
        .replace(/π/g, "Math.PI")
        .replace(/e/g, "Math.E")
        .replace(/\^/g, "**");

      // Handle custom scientific functions
      if (angleMode === "DEG") {
        raw = raw
          .replace(/sin\(([^)]+)\)/g, "Math.sin(($1) * Math.PI / 180)")
          .replace(/cos\(([^)]+)\)/g, "Math.cos(($1) * Math.PI / 180)")
          .replace(/tan\(([^)]+)\)/g, "Math.tan(($1) * Math.PI / 180)");
      } else {
        raw = raw
          .replace(/sin\(([^)]+)\)/g, "Math.sin($1)")
          .replace(/cos\(([^)]+)\)/g, "Math.cos($1)")
          .replace(/tan\(([^)]+)\)/g, "Math.tan($1)");
      }

      raw = raw
        .replace(/sqrt\(([^)]+)\)/g, "Math.sqrt($1)")
        .replace(/log\(([^)]+)\)/g, "Math.log10($1)")
        .replace(/ln\(([^)]+)\)/g, "Math.log($1)");

      // Safe JS evaluation for math expressions
      const res = Function(`"use strict"; return (${raw})`)();

      if (typeof res !== "number" || isNaN(res) || !isFinite(res)) {
        toast.error("Invalid Math Expression");
        return;
      }

      const formatted = Number.isInteger(res) ? res.toString() : parseFloat(res.toFixed(8)).toString();
      setHistory((prev) => [{ expr: display, res: formatted }, ...prev.slice(0, 19)]);
      setExpression(`${display} =`);
      setDisplay(formatted);
    } catch {
      toast.error("Syntax Error in Expression");
    }
  };

  const executeFunc = (fnName: string) => {
    if (display === "0") {
      setDisplay(`${fnName}(`);
    } else {
      setDisplay(`${fnName}(${display})`);
    }
  };

  // Memory ops
  const handleMemory = (op: "M+" | "M-" | "MR" | "MC") => {
    const num = parseFloat(display) || 0;
    if (op === "M+") {
      setMemory((prev) => prev + num);
      toast.success(`Added ${num} to Memory`);
    } else if (op === "M-") {
      setMemory((prev) => prev - num);
      toast.success(`Subtracted ${num} from Memory`);
    } else if (op === "MR") {
      setDisplay(memory.toString());
    } else if (op === "MC") {
      setMemory(0);
      toast.info("Memory Cleared");
    }
  };

  // Unit Converter Logic
  const convertUnits = () => {
    const val = unitVal;
    if (unitCategory === "length") {
      // Base: meters
      const toMeters: Record<string, number> = { m: 1, cm: 0.01, mm: 0.001, km: 1000, inch: 0.0254, ft: 0.3048, yd: 0.9144, mile: 1609.34 };
      const meters = val * (toMeters[unitFrom] || 1);
      const res = meters / (toMeters[unitTo] || 1);
      return res.toFixed(6);
    }
    if (unitCategory === "mass") {
      // Base: kg
      const toKg: Record<string, number> = { kg: 1, g: 0.001, mg: 0.000001, lb: 0.453592, oz: 0.0283495, tonne: 1000 };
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
      // Base: liters
      const toL: Record<string, number> = { L: 1, mL: 0.001, m3: 1000, cm3: 0.001, gal: 3.78541 };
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
              <Calculator className="h-4 w-4" /> Calculator
            </TabsTrigger>
            <TabsTrigger value="units" className="flex items-center gap-2">
              <ArrowRightLeft className="h-4 w-4" /> Unit Converter
            </TabsTrigger>
          </TabsList>

          <TabsContent value="calc" className="space-y-4">
            {/* Display Screen */}
            <div className="bg-slate-900 text-emerald-400 p-4 rounded-xl font-mono text-right shadow-inner">
              <div className="text-xs text-slate-400 h-5 overflow-hidden">{expression}</div>
              <div className="text-2xl md:text-3xl font-bold tracking-wider break-all">{display}</div>
              <div className="flex justify-between items-center text-[11px] text-slate-400 mt-2 pt-2 border-t border-slate-800">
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
                <Button size="sm" variant="ghost" onClick={clearAll} className="h-5 px-1.5 text-[10px] text-rose-400 hover:bg-slate-800">
                  <RotateCcw className="h-3 w-3 mr-1" /> Reset
                </Button>
              </div>
            </div>

            {/* Scientific Function Grid */}
            <div className="grid grid-cols-5 gap-1.5 text-xs">
              <Button variant="outline" size="sm" onClick={() => executeFunc("sin")}>sin</Button>
              <Button variant="outline" size="sm" onClick={() => executeFunc("cos")}>cos</Button>
              <Button variant="outline" size="sm" onClick={() => executeFunc("tan")}>tan</Button>
              <Button variant="outline" size="sm" onClick={() => appendSymbol("^")}>x^y</Button>
              <Button variant="outline" size="sm" onClick={() => executeFunc("sqrt")}>√</Button>

              <Button variant="outline" size="sm" onClick={() => executeFunc("log")}>log</Button>
              <Button variant="outline" size="sm" onClick={() => executeFunc("ln")}>ln</Button>
              <Button variant="outline" size="sm" onClick={() => appendSymbol("(")}>(</Button>
              <Button variant="outline" size="sm" onClick={() => appendSymbol(")")}>)</Button>
              <Button variant="outline" size="sm" onClick={() => appendSymbol("π")}>π</Button>

              <Button variant="secondary" size="sm" onClick={() => handleMemory("M+")}>M+</Button>
              <Button variant="secondary" size="sm" onClick={() => handleMemory("M-")}>M-</Button>
              <Button variant="secondary" size="sm" onClick={() => handleMemory("MR")}>MR</Button>
              <Button variant="secondary" size="sm" onClick={() => handleMemory("MC")}>MC</Button>
              <Button variant="outline" size="sm" onClick={() => appendSymbol("e")}>e</Button>

              <Button variant="destructive" size="sm" onClick={clearAll}>AC</Button>
              <Button variant="outline" size="sm" onClick={backspace}>DEL</Button>
              <Button variant="outline" size="sm" onClick={() => appendSymbol("%")}>%</Button>
              <Button variant="outline" size="sm" onClick={() => appendSymbol("÷")}>÷</Button>
              <Button variant="outline" size="sm" onClick={() => appendSymbol("×")}>×</Button>

              <Button variant="secondary" size="sm" onClick={() => appendSymbol("7")}>7</Button>
              <Button variant="secondary" size="sm" onClick={() => appendSymbol("8")}>8</Button>
              <Button variant="secondary" size="sm" onClick={() => appendSymbol("9")}>9</Button>
              <Button variant="outline" size="sm" onClick={() => appendSymbol("-")}>-</Button>
              <Button variant="outline" size="sm" onClick={() => appendSymbol("+")}>+</Button>

              <Button variant="secondary" size="sm" onClick={() => appendSymbol("4")}>4</Button>
              <Button variant="secondary" size="sm" onClick={() => appendSymbol("5")}>5</Button>
              <Button variant="secondary" size="sm" onClick={() => appendSymbol("6")}>6</Button>
              <Button
                variant="default"
                size="sm"
                className="col-span-2 bg-[#5B3E96] hover:bg-[#4A327A] text-white font-bold"
                onClick={evaluateResult}
              >
                =
              </Button>

              <Button variant="secondary" size="sm" onClick={() => appendSymbol("1")}>1</Button>
              <Button variant="secondary" size="sm" onClick={() => appendSymbol("2")}>2</Button>
              <Button variant="secondary" size="sm" onClick={() => appendSymbol("3")}>3</Button>
              <Button variant="secondary" size="sm" onClick={() => appendSymbol("0")}>0</Button>
              <Button variant="secondary" size="sm" onClick={() => appendSymbol(".")}>.</Button>
            </div>

            {/* History Feed */}
            {history.length > 0 && (
              <div className="border-t border-border pt-3">
                <div className="text-xs font-semibold text-muted-foreground flex items-center gap-1 mb-2">
                  <History className="h-3.5 w-3.5" /> Recent Calculations
                </div>
                <div className="space-y-1 max-h-28 overflow-y-auto text-xs font-mono">
                  {history.map((h, idx) => (
                    <div key={idx} className="flex justify-between p-1 rounded hover:bg-muted cursor-pointer" onClick={() => setDisplay(h.res)}>
                      <span className="text-muted-foreground">{h.expr}</span>
                      <span className="font-bold text-[#5B3E96] dark:text-purple-300">= {h.res}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </TabsContent>

          <TabsContent value="units" className="space-y-4">
            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-muted-foreground">Select Quantity Category</label>
                <Select value={unitCategory} onValueChange={(val) => {
                  setUnitCategory(val);
                  if (val === "length") { setUnitFrom("m"); setUnitTo("cm"); }
                  if (val === "mass") { setUnitFrom("kg"); setUnitTo("g"); }
                  if (val === "temperature") { setUnitFrom("C"); setUnitTo("F"); }
                  if (val === "volume") { setUnitFrom("L"); setUnitTo("mL"); }
                }}>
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
                  <label className="text-xs font-medium text-muted-foreground">Value to Convert</label>
                  <Input
                    type="number"
                    value={unitVal}
                    onChange={(e) => setUnitVal(parseFloat(e.target.value) || 0)}
                  />
                </div>

                <div>
                  <label className="text-xs font-medium text-muted-foreground">From Unit</label>
                  <Select value={unitFrom} onValueChange={setUnitFrom}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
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
                    <SelectTrigger><SelectValue /></SelectTrigger>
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
                <span className="text-xs text-muted-foreground block font-medium">Converted Value</span>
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
