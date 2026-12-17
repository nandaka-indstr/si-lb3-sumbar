/**
 * Komponen UI bergaya shadcn/ui (pola copy-paste shadcn: Tailwind + cva + cn).
 */
import * as React from "react";
import Link from "next/link";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20 disabled:pointer-events-none disabled:opacity-50 cursor-pointer active:scale-[0.97] [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-500/25 hover:shadow-lg hover:shadow-emerald-500/30 hover:brightness-105",
        secondary: "bg-violet-50 text-violet-700 hover:bg-violet-100 ring-1 ring-violet-200",
        outline: "bg-white/80 ring-1 ring-border hover:bg-white hover:ring-slate-300",
        ghost: "hover:bg-slate-100",
        destructive: "bg-gradient-to-r from-rose-500 to-red-600 text-white shadow-md shadow-rose-500/25 hover:brightness-105",
        link: "text-primary underline-offset-4 hover:underline px-0",
      },
      size: { default: "h-10 px-5", sm: "h-8 px-3.5 text-xs", lg: "h-11 px-7", icon: "h-10 w-10" },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

export function Button({ className, variant, size, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof buttonVariants>) {
  return <button className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}

export function LinkButton({ className, variant, size, href, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement> & VariantProps<typeof buttonVariants> & { href: string }) {
  return <Link href={href} className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}

export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("rounded-3xl border border-white/80 bg-white/85 shadow-[0_8px_30px_-12px_rgb(15_118_110/0.18)] backdrop-blur-sm", className)} {...props} />;
}
export function CardHeader({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("flex flex-col gap-1 p-6 pb-3", className)} {...props} />;
}
export function CardTitle({ className, ...props }: React.HTMLAttributes<HTMLHeadingElement>) {
  return <h3 className={cn("text-base font-bold leading-tight", className)} {...props} />;
}
export function CardDescription({ className, ...props }: React.HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn("text-sm text-muted-foreground", className)} {...props} />;
}
export function CardContent({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("p-6 pt-0", className)} {...props} />;
}

const badgeVariants = cva("inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap [&_svg]:size-3", {
  variants: {
    variant: {
      default: "bg-primary-50 text-primary-800 border-primary-100",
      gray: "bg-slate-100 text-slate-700 border-slate-200",
      green: "bg-emerald-50 text-emerald-700 border-emerald-200",
      yellow: "bg-amber-50 text-amber-800 border-amber-200",
      red: "bg-red-50 text-red-700 border-red-200",
      blue: "bg-sky-50 text-sky-700 border-sky-200",
      purple: "bg-violet-50 text-violet-700 border-violet-200",
      orange: "bg-orange-50 text-orange-700 border-orange-200",
      dark: "bg-slate-800 text-white border-slate-800",
    },
  },
  defaultVariants: { variant: "default" },
});
export type BadgeVariant = NonNullable<VariantProps<typeof badgeVariants>["variant"]>;
export function Badge({ className, variant, ...props }: React.HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(function Input({ className, ...props }, ref) {
  return (
    <input
      ref={ref}
      className={cn(
        "flex h-10 w-full rounded-xl border bg-white/90 px-3.5 py-1 text-sm transition placeholder:text-slate-400 focus-visible:border-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/15 disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
});

export function Textarea({ className, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn("flex min-h-16 w-full rounded-xl border bg-white/90 px-3.5 py-2 text-sm transition placeholder:text-slate-400 focus-visible:border-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/15", className)} {...props} />;
}

export function Select({ className, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={cn("flex h-10 w-full cursor-pointer rounded-xl border bg-white/90 px-3 py-1 text-sm transition focus-visible:border-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/15", className)} {...props} />;
}

export function Label({ className, ...props }: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return <label className={cn("text-sm font-semibold leading-none text-slate-700", className)} {...props} />;
}

export function Field({ label, htmlFor, hint, children, className }: { label: string; htmlFor?: string; hint?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

export function Table({ className, ...props }: React.TableHTMLAttributes<HTMLTableElement>) {
  return (
    <div className="w-full overflow-x-auto">
      <table className={cn("w-full caption-bottom text-sm", className)} {...props} />
    </div>
  );
}
export function THead(props: React.HTMLAttributes<HTMLTableSectionElement>) {
  return <thead className="bg-slate-50/80 text-left text-[11px] font-bold uppercase tracking-wider text-slate-500" {...props} />;
}
export function TBody(props: React.HTMLAttributes<HTMLTableSectionElement>) {
  return <tbody className="divide-y divide-slate-100" {...props} />;
}
export function TR({ className, ...props }: React.HTMLAttributes<HTMLTableRowElement>) {
  return <tr className={cn("transition-colors hover:bg-emerald-50/40", className)} {...props} />;
}
export function TH({ className, ...props }: React.ThHTMLAttributes<HTMLTableCellElement>) {
  return <th className={cn("px-4 py-2.5 whitespace-nowrap", className)} {...props} />;
}
export function TD({ className, ...props }: React.TdHTMLAttributes<HTMLTableCellElement>) {
  return <td className={cn("px-4 py-2.5 align-middle", className)} {...props} />;
}

export function Progress({ value, className, barClassName }: { value: number; className?: string; barClassName?: string }) {
  return (
    <div className={cn("h-2 w-full overflow-hidden rounded-full bg-slate-200/70", className)}>
      <div className={cn("h-full rounded-full transition-all", barClassName ?? "bg-gradient-to-r from-emerald-400 to-teal-600")} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  );
}

const alertVariants = cva("rounded-2xl border px-4 py-3.5 text-sm [&_svg]:size-4 [&_svg]:mt-0.5 flex gap-3 items-start", {
  variants: {
    variant: {
      info: "bg-sky-50/90 border-sky-200 text-sky-900",
      success: "bg-emerald-50/90 border-emerald-200 text-emerald-900",
      warning: "bg-amber-50/90 border-amber-200 text-amber-900",
      error: "bg-rose-50/90 border-rose-200 text-rose-900",
    },
  },
  defaultVariants: { variant: "info" },
});
export function Alert({ className, variant, ...props }: React.HTMLAttributes<HTMLDivElement> & VariantProps<typeof alertVariants>) {
  return <div role="alert" className={cn(alertVariants({ variant }), className)} {...props} />;
}

export function EmptyState({ judul, deskripsi, aksi, icon }: { judul: string; deskripsi?: string; aksi?: React.ReactNode; icon?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-slate-200 bg-white/50 px-6 py-10 text-center">
      <div className="mb-1 rounded-2xl bg-gradient-to-br from-emerald-100 to-violet-100 p-3 text-teal-700 [&_svg]:size-7">{icon ?? <span className="text-2xl">✨</span>}</div>
      <p className="font-bold">{judul}</p>
      {deskripsi ? <p className="max-w-md text-sm text-muted-foreground">{deskripsi}</p> : null}
      {aksi}
    </div>
  );
}

export function PageHeader({ judul, deskripsi, aksi, kode }: { judul: string; deskripsi?: React.ReactNode; aksi?: React.ReactNode; kode?: string }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="bg-gradient-to-r from-slate-900 via-teal-800 to-violet-700 bg-clip-text text-2xl font-extrabold text-transparent sm:text-3xl">{judul}</h1>
          {kode ? <span className="rounded-full bg-violet-100 px-2.5 py-0.5 text-xs font-bold text-violet-700">{kode}</span> : null}
        </div>
        {deskripsi ? <p className="mt-1.5 max-w-3xl text-sm text-muted-foreground">{deskripsi}</p> : null}
      </div>
      {aksi ? <div className="flex flex-wrap gap-2">{aksi}</div> : null}
    </div>
  );
}

export function Stat({ label, nilai, sub, icon, tone = "default" }: { label: string; nilai: React.ReactNode; sub?: React.ReactNode; icon?: React.ReactNode; tone?: "default" | "warning" | "danger" | "success" }) {
  const toneCls = {
    default: "from-emerald-400 to-teal-600 shadow-emerald-500/30",
    warning: "from-amber-300 to-orange-500 shadow-amber-500/30",
    danger: "from-rose-400 to-red-600 shadow-rose-500/30",
    success: "from-lime-400 to-emerald-600 shadow-lime-500/30",
  }[tone];
  const glow = { default: "bg-emerald-300/30", warning: "bg-amber-300/30", danger: "bg-rose-300/30", success: "bg-lime-300/30" }[tone];
  return (
    <Card className="relative overflow-hidden p-5 transition hover:-translate-y-0.5 hover:shadow-[0_14px_36px_-14px_rgb(15_118_110/0.3)]">
      <div className={cn("pointer-events-none absolute -top-8 -right-8 size-24 rounded-full blur-2xl", glow)} />
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{label}</p>
          <p className="mt-1.5 text-2xl font-extrabold tracking-tight tabular-nums">{nilai}</p>
          {sub ? <p className="mt-0.5 text-xs text-muted-foreground">{sub}</p> : null}
        </div>
        {icon ? <div className={cn("rounded-2xl bg-gradient-to-br p-2.5 text-white shadow-lg [&_svg]:size-5", toneCls)}>{icon}</div> : null}
      </div>
    </Card>
  );
}

export function DL({ items, className }: { items: [string, React.ReactNode][]; className?: string }) {
  return (
    <dl className={cn("grid grid-cols-1 gap-x-4 gap-y-2 text-sm sm:grid-cols-[max-content_1fr]", className)}>
      {items.map(([k, v]) => (
        <React.Fragment key={k}>
          <dt className="text-muted-foreground">{k}</dt>
          <dd className="font-medium">{v}</dd>
        </React.Fragment>
      ))}
    </dl>
  );
}
