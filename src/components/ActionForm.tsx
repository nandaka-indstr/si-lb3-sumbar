"use client";

import { createContext, useActionState, useContext, useEffect, useRef, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useFormStatus } from "react-dom";
import { CircleCheck, CircleX, LoaderCircle } from "lucide-react";
import { Button, type buttonVariants } from "@/components/ui";
import type { HasilAksi } from "@/lib/utils";
import type { VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

type Aksi = (prev: HasilAksi, fd: FormData) => Promise<HasilAksi>;

export function ActionForm({
  action,
  children,
  className,
  resetOnSuccess,
  konfirmasi,
  onSukses,
}: {
  action: Aksi;
  children: React.ReactNode;
  className?: string;
  resetOnSuccess?: boolean;
  konfirmasi?: string;
  onSukses?: () => void;
}) {
  const [state, formAction, pending] = useActionState(action, null);
  const [, startTransition] = useTransition();
  const router = useRouter();
  const ref = useRef<HTMLFormElement>(null);
  const suksesRef = useRef(onSukses);
  useEffect(() => {
    suksesRef.current = onSukses;
  }, [onSukses]);
  useEffect(() => {
    if (state?.ok && state.redirect) router.push(state.redirect);
    if (state?.ok && resetOnSuccess) ref.current?.reset();
    if (state?.ok) suksesRef.current?.();
  }, [state, router, resetOnSuccess]);
  return (
    <PendingCtx.Provider value={pending}>
      <form
        ref={ref}
        className={className}
        onSubmit={(e) => {
          // Kirim manual (bukan `action={}`) supaya React tidak mengosongkan isian saat validasi gagal.
          e.preventDefault();
          if (pending) return;
          if (konfirmasi && !window.confirm(konfirmasi)) return;
          const fd = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
          startTransition(() => formAction(fd));
        }}
      >
        {children}
        <PesanAksi state={state} />
      </form>
    </PendingCtx.Provider>
  );
}

const PendingCtx = createContext(false);

export function PesanAksi({ state }: { state: HasilAksi }) {
  if (!state?.pesan) return null;
  return (
    <div
      role="status"
      className={cn(
        "mt-3 flex items-start gap-2 rounded-md border px-3 py-2 text-sm whitespace-pre-line",
        state.ok ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-red-200 bg-red-50 text-red-900",
      )}
    >
      {state.ok ? <CircleCheck className="mt-0.5 size-4 shrink-0" /> : <CircleX className="mt-0.5 size-4 shrink-0" />}
      <span>{state.pesan}</span>
    </div>
  );
}

export function SubmitButton({
  children,
  className,
  variant,
  size,
  name,
  value,
}: { children: React.ReactNode; className?: string; name?: string; value?: string } & VariantProps<typeof buttonVariants>) {
  const { pending: pendingForm } = useFormStatus();
  const pendingAksi = useContext(PendingCtx);
  const pending = pendingForm || pendingAksi;
  return (
    <Button type="submit" disabled={pending} className={className} variant={variant} size={size} name={name} value={value}>
      {pending ? <LoaderCircle className="animate-spin" /> : null}
      {children}
    </Button>
  );
}
