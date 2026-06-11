import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export function Panel({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <section
      className={cn("rounded-md border border-border bg-white p-5 shadow-panel", className)}
      {...props}
    />
  );
}
