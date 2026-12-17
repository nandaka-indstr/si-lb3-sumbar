"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Layer,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  Rectangle,
  ResponsiveContainer,
  Sankey,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { PALET } from "./palet";

export type Format = "kg" | "rp" | "persen" | "angka" | "jam";

export function fmt(f: Format | undefined, v: number): string {
  if (v === null || v === undefined || Number.isNaN(v)) return "-";
  switch (f) {
    case "kg":
      return Math.abs(v) >= 1000 ? `${(v / 1000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} t` : `${Math.round(v).toLocaleString("id-ID")} kg`;
    case "rp":
      return Math.abs(v) >= 1e6 ? `Rp ${(v / 1e6).toLocaleString("id-ID", { maximumFractionDigits: 1 })} jt` : `Rp ${Math.round(v).toLocaleString("id-ID")}`;
    case "persen":
      return `${v.toLocaleString("id-ID", { maximumFractionDigits: 1 })}%`;
    case "jam":
      return `${v.toLocaleString("id-ID", { maximumFractionDigits: 1 })} jam`;
    default:
      return v.toLocaleString("id-ID", { maximumFractionDigits: 1 });
  }
}

export type Seri = { key: string; label: string; warna?: string };
type Row = Record<string, string | number>;

export function GrafikBatang({ data, x, seri, format, stacked, tinggi = 260, horizontal }: { data: Row[]; x: string; seri: Seri[]; format?: Format; stacked?: boolean; tinggi?: number; horizontal?: boolean }) {
  if (!data.length) return <Kosong tinggi={tinggi} />;
  return (
    <ResponsiveContainer width="100%" height={tinggi}>
      <BarChart data={data} layout={horizontal ? "vertical" : "horizontal"} margin={{ left: horizontal ? 20 : 0, right: 10, top: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
        {horizontal ? (
          <>
            <XAxis type="number" tickFormatter={(v) => fmt(format, v)} fontSize={11} />
            <YAxis type="category" dataKey={x} width={130} fontSize={11} />
          </>
        ) : (
          <>
            <XAxis dataKey={x} fontSize={11} />
            <YAxis tickFormatter={(v) => fmt(format, v)} fontSize={11} width={70} />
          </>
        )}
        <Tooltip formatter={(v) => fmt(format, Number(v))} />
        {seri.length > 1 ? <Legend wrapperStyle={{ fontSize: 12 }} /> : null}
        {seri.map((s, i) => (
          <Bar key={s.key} dataKey={s.key} name={s.label} fill={s.warna ?? PALET[i % PALET.length]} stackId={stacked ? "a" : undefined} radius={stacked ? 0 : 3} />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}

export function GrafikGaris({ data, x, seri, format, tinggi = 260 }: { data: Row[]; x: string; seri: Seri[]; format?: Format; tinggi?: number }) {
  if (!data.length) return <Kosong tinggi={tinggi} />;
  return (
    <ResponsiveContainer width="100%" height={tinggi}>
      <LineChart data={data} margin={{ right: 10, top: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
        <XAxis dataKey={x} fontSize={11} />
        <YAxis tickFormatter={(v) => fmt(format, v)} fontSize={11} width={70} />
        <Tooltip formatter={(v) => fmt(format, Number(v))} />
        {seri.length > 1 ? <Legend wrapperStyle={{ fontSize: 12 }} /> : null}
        {seri.map((s, i) => (
          <Line key={s.key} type="monotone" dataKey={s.key} name={s.label} stroke={s.warna ?? PALET[i % PALET.length]} strokeWidth={2} dot={false} />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}

export function GrafikPai({ data, format, tinggi = 240 }: { data: { nama: string; nilai: number; warna?: string }[]; format?: Format; tinggi?: number }) {
  if (!data.length) return <Kosong tinggi={tinggi} />;
  return (
    <ResponsiveContainer width="100%" height={tinggi}>
      <PieChart>
        <Pie data={data} dataKey="nilai" nameKey="nama" innerRadius="50%" outerRadius="80%" paddingAngle={2}>
          {data.map((d, i) => (
            <Cell key={d.nama} fill={d.warna ?? PALET[i % PALET.length]} />
          ))}
        </Pie>
        <Tooltip formatter={(v) => fmt(format, Number(v))} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
      </PieChart>
    </ResponsiveContainer>
  );
}

type SankeyNodeProps = { x: number; y: number; width: number; height: number; index: number; payload: { name: string; value: number; depth?: number } };

function NodeSankey(props: SankeyNodeProps & { kedalamanMaks: number; format?: Format }) {
  const { x, y, width, height, index, payload, kedalamanMaks, format } = props;
  const kanan = (payload.depth ?? 0) >= kedalamanMaks;
  return (
    <Layer key={`n-${index}`}>
      <Rectangle x={x} y={y} width={width} height={height} fill={PALET[index % PALET.length]} fillOpacity={0.9} />
      <text x={kanan ? x - 6 : x + width + 6} y={y + height / 2} textAnchor={kanan ? "end" : "start"} dominantBaseline="middle" fontSize={11} fill="#1e293b">
        {payload.name} ({fmt(format, payload.value)})
      </text>
    </Layer>
  );
}

export function GrafikSankey({ nodes, links, format = "kg", tinggi = 480 }: { nodes: { name: string }[]; links: { source: number; target: number; value: number }[]; format?: Format; tinggi?: number }) {
  if (!links.length) return <Kosong tinggi={tinggi} />;
  return (
    <div className="w-full overflow-x-auto">
      <div className="min-w-[720px]">
        <ResponsiveContainer width="100%" height={tinggi}>
          <Sankey
            data={{ nodes, links }}
            nodePadding={14}
            nodeWidth={10}
            margin={{ left: 10, right: 10, top: 10, bottom: 10 }}
            link={{ stroke: "#0f766e", strokeOpacity: 0.25 }}
            node={(p: unknown) => <NodeSankey {...(p as SankeyNodeProps)} kedalamanMaks={2} format={format} />}
          >
            <Tooltip formatter={(v) => fmt(format, Number(v))} />
          </Sankey>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function Kosong({ tinggi }: { tinggi: number }) {
  return (
    <div className="flex items-center justify-center rounded-md border border-dashed text-sm text-muted-foreground" style={{ height: tinggi }}>
      Belum ada data untuk ditampilkan
    </div>
  );
}

/** Gauge setengah lingkaran sederhana (SVG). */
export function Gauge({ persen, label, sub }: { persen: number; label: string; sub?: string }) {
  const p = Math.max(0, Math.min(100, persen));
  const warna = p >= 95 ? "#dc2626" : p >= 80 ? "#f59e0b" : "#0f766e";
  const r = 60;
  const keliling = Math.PI * r;
  return (
    <div className="flex min-w-0 flex-col items-center">
      <svg viewBox="0 0 150 90" className="w-full max-w-40">
        <path d="M15 80 A60 60 0 0 1 135 80" fill="none" stroke="#e2e8f0" strokeWidth="14" strokeLinecap="round" />
        <path d="M15 80 A60 60 0 0 1 135 80" fill="none" stroke={warna} strokeWidth="14" strokeLinecap="round" strokeDasharray={`${(p / 100) * keliling} ${keliling}`} />
        <text x="75" y="72" textAnchor="middle" fontSize="20" fontWeight="600" fill="#0f172a">
          {p.toLocaleString("id-ID", { maximumFractionDigits: 1 })}%
        </text>
      </svg>
      <p className="text-center text-sm font-medium">{label}</p>
      {sub ? <p className="text-center text-xs text-muted-foreground">{sub}</p> : null}
    </div>
  );
}
