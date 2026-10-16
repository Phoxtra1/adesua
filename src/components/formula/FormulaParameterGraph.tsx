import React, { useMemo, useState } from "react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { LineChart as ChartIcon, Sliders, Activity } from "lucide-react";
import type { FormulaItem } from "@/lib/formulaData";

interface FormulaParameterGraphProps {
  formula: FormulaItem;
  variableInputs: Record<string, number>;
}

export const FormulaParameterGraph: React.FC<FormulaParameterGraphProps> = ({
  formula,
  variableInputs,
}) => {
  if (!formula.graphConfig) return null;

  const { xAxis, yAxis, generatePoints } = formula.graphConfig;

  // Generate data points based on current variable inputs
  const chartData = useMemo(() => {
    try {
      return generatePoints(variableInputs, xAxis.key);
    } catch {
      return [];
    }
  }, [generatePoints, variableInputs, xAxis.key]);

  if (!chartData || chartData.length === 0) return null;

  const currentXVal = variableInputs[xAxis.key] ?? xAxis.default;

  return (
    <Card className="border border-purple-200 dark:border-purple-800 bg-card shadow-xs">
      <CardHeader className="pb-2 pt-4 px-4 flex flex-row items-center justify-between">
        <div className="flex items-center gap-2">
          <ChartIcon className="h-4 w-4 text-[#5B3E96] dark:text-purple-300" />
          <CardTitle className="text-xs font-bold uppercase tracking-wider text-foreground">
            Dynamic Parameter Variation & Sensitivity Curve
          </CardTitle>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="text-[10px]">
            {xAxis.label} vs {yAxis.label}
          </Badge>
          <Badge className="bg-[#5B3E96] text-white text-[10px]">
            Current {xAxis.key} = {currentXVal}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="p-4 pt-1 space-y-2">
        <p className="text-[11px] text-muted-foreground">
          Visualizes how changing <strong>{xAxis.label}</strong> influences the outcome <strong>{yAxis.label}</strong> while holding other parameters constant.
        </p>

        <div className="h-56 w-full pt-2">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 10 }}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
              <XAxis
                dataKey="x"
                tick={{ fontSize: 11 }}
                label={{ value: xAxis.label, position: "insideBottom", offset: -5, fontSize: 11 }}
              />
              <YAxis
                tick={{ fontSize: 11 }}
                label={{ value: `${yAxis.label} ${yAxis.unit ? `[${yAxis.unit}]` : ""}`, angle: -90, position: "insideLeft", offset: 10, fontSize: 10 }}
              />
              <Tooltip
                formatter={(val: any) => [`${val} ${yAxis.unit || ""}`, yAxis.label]}
                labelFormatter={(label) => `${xAxis.label}: ${label}`}
                contentStyle={{
                  backgroundColor: "rgba(15, 23, 42, 0.9)",
                  borderColor: "#5B3E96",
                  borderRadius: "8px",
                  color: "#fff",
                  fontSize: "11px",
                }}
              />
              <Line
                type="monotone"
                dataKey="y"
                stroke="#5B3E96"
                strokeWidth={2.5}
                dot={{ r: 3, fill: "#5B3E96" }}
                activeDot={{ r: 6, fill: "#F59E0B" }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
};
