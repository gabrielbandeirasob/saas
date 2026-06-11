"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";

function mapRecord(record: Record<string, number>) {
  return Object.entries(record).map(([name, value]) => ({ name, value }));
}

export function DashboardCharts({
  dailyVolume,
  byDepartment,
  byChannel
}: {
  dailyVolume: Record<string, number>;
  byDepartment: Record<string, number>;
  byChannel: Record<string, number>;
}) {
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <section className="rounded-md border border-border bg-white p-4">
        <h2 className="font-semibold">Tendencia diaria</h2>
        <div className="mt-4 h-64">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={mapRecord(dailyVolume)} margin={{ left: 0, right: 12 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
              <Tooltip />
              <Legend />
              <Area name="Tickets" type="monotone" dataKey="value" stroke="#0f766e" fill="#99f6e4" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <table className="mt-4 w-full text-sm">
          <caption className="sr-only">Volume diario em tabela</caption>
          <tbody>
            {mapRecord(dailyVolume).map((row) => (
              <tr key={row.name} className="border-t border-border">
                <td className="py-2">{row.name}</td>
                <td className="py-2 text-right">{row.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="rounded-md border border-border bg-white p-4">
        <h2 className="font-semibold">Distribuicao por departamento</h2>
        <div className="mt-4 h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={mapRecord(byDepartment)} margin={{ left: 0, right: 12 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
              <Tooltip />
              <Legend />
              <Bar name="Tickets" dataKey="value" fill="#0f766e" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="rounded-md border border-border bg-white p-4 xl:col-span-2">
        <h2 className="font-semibold">Canais</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {mapRecord(byChannel).map((row) => (
            <div key={row.name} className="rounded-md bg-muted p-3">
              <p className="text-sm text-muted-foreground">{row.name}</p>
              <p className="mt-1 text-2xl font-semibold">{row.value}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
