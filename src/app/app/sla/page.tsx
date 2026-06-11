import Link from "next/link";
import { CalendarDays, Clock, FileWarning } from "lucide-react";
import { Panel } from "@/components/ui/panel";

const items = [
  { href: "/app/sla/politicas", label: "Politicas de SLA", icon: Clock },
  { href: "/app/sla/calendarios", label: "Calendarios", icon: CalendarDays },
  { href: "/app/sla/feriados", label: "Feriados e excecoes", icon: FileWarning }
];

export default function SlaPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">SLA</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Politicas, horarios de funcionamento, feriados, pausas e escalonamentos.
        </p>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {items.map((item) => (
          <Link key={item.href} href={item.href}>
            <Panel className="transition hover:border-primary">
              <item.icon className="text-primary" size={22} />
              <h2 className="mt-3 font-semibold">{item.label}</h2>
            </Panel>
          </Link>
        ))}
      </div>
    </div>
  );
}
