import type { InputHTMLAttributes, LabelHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";

type LegacyFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label?: string;
  name?: string;
  children?: ReactNode;
};

export function Field({ label, name, children, className = "", ...props }: LegacyFieldProps) {
  if (children) {
    return <div className={`space-y-2 text-sm font-medium ${className}`}>{children}</div>;
  }

  return (
    <label className="block space-y-2 text-sm font-medium">
      <span>{label}</span>
      <input
        name={name}
        className="h-10 w-full rounded-md border border-border bg-white px-3 text-sm outline-none transition focus:border-primary"
        {...props}
      />
    </label>
  );
}

export function Label({ className = "", ...props }: LabelHTMLAttributes<HTMLLabelElement>) {
  return <label className={`text-sm font-medium ${className}`} {...props} />;
}

export function Input({ className = "", ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={`h-10 w-full rounded-md border border-border bg-white px-3 text-sm outline-none transition focus:border-primary ${className}`}
      {...props}
    />
  );
}

export function Select({ className = "", ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={`h-10 w-full rounded-md border border-border bg-white px-3 text-sm outline-none transition focus:border-primary ${className}`}
      {...props}
    />
  );
}

export function Textarea({ className = "", ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={`min-h-24 w-full rounded-md border border-border bg-white px-3 py-2 text-sm outline-none transition focus:border-primary ${className}`}
      {...props}
    />
  );
}
