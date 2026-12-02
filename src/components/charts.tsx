"use client";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
} from "recharts";

export function RevenueChart({ data }: { data: { month: string; total: number }[] }) {
  const rows = data.length ? data : [{ month: "—", total: 0 }];
  return (
    <div className="h-[260px] w-full" dir="ltr">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={rows} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
          <defs>
            <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0f766e" stopOpacity={0.35} />
              <stop offset="100%" stopColor="#0f766e" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis dataKey="month" tick={{ fontSize: 11 }} stroke="#94a3b8" />
          <YAxis tick={{ fontSize: 11 }} stroke="#94a3b8" />
          <Tooltip formatter={(v) => [`${Number(v || 0).toLocaleString("ar-EG")} ج.م`, "الإيراد"]} />
          <Area type="monotone" dataKey="total" stroke="#0f766e" strokeWidth={2.5} fill="url(#rev)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

const COLORS = ["#0f766e", "#f59e0b", "#6366f1", "#f43f5e"];

export function OccupancyDonut({ occupied, vacant, reserved }: { occupied: number; vacant: number; reserved: number }) {
  const data = [
    { name: "مشغولة", value: occupied },
    { name: "شاغرة", value: vacant },
    { name: "محجوزة", value: reserved },
  ].filter((d) => d.value > 0);
  const safe = data.length ? data : [{ name: "لا بيانات", value: 1 }];
  return (
    <div className="flex items-center gap-4">
      <div className="h-[180px] w-[180px] shrink-0" dir="ltr">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={safe} dataKey="value" nameKey="name" innerRadius={55} outerRadius={80} paddingAngle={3}>
              {safe.map((_, i) => (
                <Cell key={i} fill={COLORS[i % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <ul className="space-y-2 text-sm">
        <li className="flex items-center gap-2"><span className="size-3 rounded-full bg-teal-700" /> مشغولة: <b>{occupied}</b></li>
        <li className="flex items-center gap-2"><span className="size-3 rounded-full bg-amber-500" /> شاغرة: <b>{vacant}</b></li>
        <li className="flex items-center gap-2"><span className="size-3 rounded-full bg-indigo-500" /> محجوزة: <b>{reserved}</b></li>
      </ul>
    </div>
  );
}

export function MiniBars({ data }: { data: { label: string; value: number }[] }) {
  const rows = data.length ? data : [{ label: "—", value: 0 }];
  return (
    <div className="h-[220px] w-full" dir="ltr">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis dataKey="label" tick={{ fontSize: 11 }} />
          <YAxis tick={{ fontSize: 11 }} />
          <Tooltip />
          <Bar dataKey="value" fill="#0f766e" radius={[8, 8, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
