"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Building2,
  ClipboardList,
  CreditCard,
  FileBarChart,
  Gauge,
  Goal,
  Inbox,
  KeyRound,
  LogOut,
  MessageCircle,
  Paintbrush,
  PlugZap,
  Settings,
  Star,
  Timer,
  UserRoundCheck,
  Users,
  type LucideIcon
} from "lucide-react";
import { cn } from "@/lib/utils";

const icons = {
  building: Building2,
  clipboard: ClipboardList,
  creditCard: CreditCard,
  fileChart: FileBarChart,
  gauge: Gauge,
  goal: Goal,
  inbox: Inbox,
  key: KeyRound,
  logout: LogOut,
  message: MessageCircle,
  paintbrush: Paintbrush,
  plug: PlugZap,
  settings: Settings,
  star: Star,
  timer: Timer,
  userCheck: UserRoundCheck,
  users: Users
} satisfies Record<string, LucideIcon>;

export type AppNavIcon = keyof typeof icons;

export type AppNavItem = {
  href: string;
  label: string;
  icon: AppNavIcon;
};

export function NavLink({ item }: { item: AppNavItem }) {
  const pathname = usePathname();
  const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
  const Icon = icons[item.icon];

  return (
    <Link
      href={item.href}
      aria-current={isActive ? "page" : undefined}
      className={cn(
        "flex shrink-0 items-center gap-2 rounded-md px-3 py-2 text-sm text-muted-foreground transition hover:bg-muted hover:text-foreground",
        isActive && "bg-muted font-medium text-foreground"
      )}
    >
      <Icon size={18} />
      <span>{item.label}</span>
    </Link>
  );
}
