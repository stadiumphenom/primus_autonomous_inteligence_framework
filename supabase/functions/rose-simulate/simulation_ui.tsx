/**
 * ROSE v5.1 — Simulation Dashboard UI
 * -----------------------------------
 * Visualizes simulation results and reflection diagnostics.
 * Works standalone in any React/Vite/Next/TSX environment.
 */

import React, { useState } from "react";
import {
  Card,
  CardHeader,
  CardContent,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { motion } from "framer-motion";

export default function SimulationUI() {
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function runSimulation() {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/functions/v1/rose-simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ case_id: "test_case_001" }),
      });

      const json = await response.json();
      if (!json.success) throw new Error(json.error);
      setResult(json.result);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 to-slate-800 text-white p-8">
      <motion.h1
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-3xl font-bold mb-6"
      >
        🧠 ROSE v5.1 Simulation Dashboard
      </motion.h1>

      <Card className="bg-slate-950 border border-slate-700 p-4 rounded-2xl shadow-xl">
        <CardHeader className="flex justify-between items-center">
          <CardTitle>Simulation Control</CardTitle>
          <Button
            onClick={runSimulation}
            disabled={loading}
            className="bg-indigo-600 hover:bg-indigo-700 text-white"
          >
            {loading ? "Running..." : "Run Simulation"}
          </Button>
        </CardHeader>

        {error && (
          <div className="text-red-400 mt-4 font-mono text-sm">
            ⚠️ Error: {error}
          </div>
        )}

        {!result && !error && (
          <p className="text-gray-400 italic text-sm mt-3">
            No results yet — click “Run Simulation” to begin.
          </p>
        )}

        {result && (
          <CardContent className="space-y-8 mt-6">
            <section>
              <h2 className="text-xl font-semibold text-indigo-400 mb-3">
                Confidence Analysis
              </h2>
              <Progress
                value={result.adjusted_confidence || result.confidence}
                className="w-full h-3 bg-slate-700"
              />
              <p className="mt-2 text-gray-300 text-sm">
                Initial: {result.confidence?.toFixed(1)}% → Adjusted:{" "}
                {result.reflection?.adjusted_confidence?.toFixed(1)}%
              </p>

              <ResponsiveContainer width="100%" height={200}>
                <LineChart
                  data={[
                    { stage: "Simulation", conf: result.confidence },
                    {
                      stage: "Reflection",
                      conf: result.reflection?.adjusted_confidence,
                    },
                  ]}
                >
                  <XAxis dataKey="stage" stroke="#ccc" />
                  <YAxis stroke="#ccc" domain={[0, 100]} />
                  <Tooltip />
                  <Line
                    type="monotone"
                    dataKey="conf"
                    stroke="#7c3aed"
                    strokeWidth={3}
                    dot={{ r: 5 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-indigo-400 mb-3">
                Reflection Flags
              </h2>
              {result.reflection?.flags?.length > 0 ? (
                <ul className="list-disc list-inside text-gray-300 space-y-1">
                  {result.reflection.flags.map((flag: string, i: number) => (
                    <li key={i}>{flag}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-gray-400 italic">No reflection anomalies detected.</p>
              )}
            </section>

            <section>
              <h2 className="text-xl font-semibold text-indigo-400 mb-3">
                Summary
              </h2>
              <pre className="bg-slate-800 p-4 rounded-xl overflow-x-auto text-gray-200 text-xs leading-relaxed whitespace-pre-wrap">
                {result.reflection?.summary || "No summary available"}
              </pre>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-indigo-400 mb-3">
                Narrative Output
              </h2>
              <pre className="bg-slate-800 p-4 rounded-xl overflow-x-auto text-gray-300 text-sm leading-relaxed whitespace-pre-wrap">
                {result.narrative || "No narrative generated."}
              </pre>
            </section>
          </CardContent>
        )}
      </Card>
    </div>
  );
}
