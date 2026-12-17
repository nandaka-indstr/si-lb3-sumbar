"use client";

import { useActionState, useState } from "react";
import { ArrowRight, Eye, EyeOff, LoaderCircle, Lock, Mail } from "lucide-react";
import { loginAction } from "@/app/actions/auth";
import { Button, Field, Input } from "@/components/ui";
import { PesanAksi } from "@/components/ActionForm";

export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState(loginAction, null);
  const [lihat, setLihat] = useState(false);

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="next" value={next ?? ""} />
      <Field label="Email" htmlFor="email">
        <div className="relative">
          <Mail className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input id="email" name="email" type="email" autoComplete="username" placeholder="nama@silb3.test" required className="h-11 pl-10" />
        </div>
      </Field>
      <Field label="Password" htmlFor="password">
        <div className="relative">
          <Lock className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input id="password" name="password" type={lihat ? "text" : "password"} autoComplete="current-password" placeholder="••••••••" required className="h-11 pr-10 pl-10" />
          <button
            type="button"
            onClick={() => setLihat((v) => !v)}
            className="absolute top-1/2 right-3 -translate-y-1/2 rounded-md p-1 text-muted-foreground hover:text-foreground"
            aria-label={lihat ? "Sembunyikan password" : "Tampilkan password"}
          >
            {lihat ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
      </Field>
      <Button type="submit" size="lg" disabled={pending} className="mt-2 h-11">
        {pending ? <LoaderCircle className="animate-spin" /> : null} Masuk <ArrowRight />
      </Button>
      <PesanAksi state={state} />
    </form>
  );
}
