"use client";
/** Recharts wrappers. Single-series charts use one color and carry a title instead of a legend. */
import { Bar, BarChart, CartesianGrid, Cell, LabelList, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const AXIS = { fontSize: 11.5, fill: "#5d6b5f" };

export function ScoreDistribution({ scores }: { scores: number[] }) {
  const buckets = [
    { label: "Below 60", n: 0, color: "#C0604D" }, { label: "60 to 69", n: 0, color: "#D9A441" },
    { label: "70 to 79", n: 0, color: "#86B97E" }, { label: "80 to 89", n: 0, color: "#86B97E" }, { label: "90 and up", n: 0, color: "#86B97E" },
  ];
  scores.forEach((s) => { const v = s * 100; buckets[v < 60 ? 0 : v < 70 ? 1 : v < 80 ? 2 : v < 90 ? 3 : 4].n++; });
  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={buckets} margin={{ top: 22, right: 4, left: 4, bottom: 0 }}>
        <XAxis dataKey="label" tick={AXIS} axisLine={{ stroke: "#C9D6C9" }} tickLine={false} />
        <Tooltip cursor={{ fill: "#f3f7f2" }} formatter={(v) => [`${v} students`, "Students"]} />
        <Bar dataKey="n" radius={[4, 4, 0, 0]} maxBarSize={64}>
          {buckets.map((b) => <Cell key={b.label} fill={b.color} />)}
          <LabelList dataKey="n" position="top" style={{ fontSize: 12, fontWeight: 600, fill: "#2E3A2F" }} />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function TrendLine({ data }: { data: { label: string; title: string; pct: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={210}>
      <LineChart data={data.map((d) => ({ ...d, v: Math.round(d.pct * 100) }))} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
        <CartesianGrid stroke="#e6ece6" vertical={false} />
        <XAxis dataKey="label" tick={AXIS} axisLine={false} tickLine={false} />
        <YAxis domain={[0, 100]} ticks={[0, 50, 80, 100]} tick={AXIS} axisLine={false} tickLine={false} tickFormatter={(v) => `${v}%`} />
        <ReferenceLine y={80} stroke="#799F7D" strokeDasharray="4 4" label={{ value: "Mastery 80%", position: "insideTopRight", fontSize: 10.5, fill: "#24632C" }} />
        <Tooltip formatter={(v) => [`${v}%`, "Correct"]} labelFormatter={(_, p) => p?.[0]?.payload?.title ?? ""} />
        <Line dataKey="v" stroke="#24632C" strokeWidth={2} dot={{ r: 5, fill: "#24632C", stroke: "#fff", strokeWidth: 2 }} activeDot={{ r: 7 }} />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function WeeklyBars({ data }: { data: { label: string; pages: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data} margin={{ top: 22, right: 4, left: 4, bottom: 0 }}>
        <XAxis dataKey="label" tick={AXIS} axisLine={{ stroke: "#C9D6C9" }} tickLine={false} />
        <Tooltip cursor={{ fill: "#f3f7f2" }} formatter={(v) => [`${v} pages`, "Processed"]} />
        <Bar dataKey="pages" fill="#24632C" radius={[4, 4, 0, 0]} maxBarSize={64}>
          <LabelList dataKey="pages" position="top" style={{ fontSize: 12, fontWeight: 600, fill: "#2E3A2F" }} />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
