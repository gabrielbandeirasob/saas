"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type AppNavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
};

export function NavLink({ item }: { item: AppNavItem }) {
  const pathname = usePathname();
  const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);

  return (
    <Link
      href={item.href}
      aria-current={isActive ? "page" : undefined}
      className={cn(
        "flex shrink-0 items-center gap-2 rounded-md px-3 py-2 text-sm text-muted-foreground transition hover:bg-muted hover:text-foreground",
        isActive && "bg-muted font-medium text-foreground"
      )}
    >
      <item.icon size={18} />
      <span>{item.label}</span>
    </Link>
  );
}
