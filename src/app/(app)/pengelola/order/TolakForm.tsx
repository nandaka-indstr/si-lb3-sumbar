"use client";

import { useState } from "react";
import { CircleCheck, CircleX } from "lucide-react";
import { ActionForm, SubmitButton } from "@/components/ActionForm";
import { Button, Textarea } from "@/components/ui";
import { terimaPermintaan, tolakPermintaan } from "@/app/actions/pengelola";

/** Tombol terima / tolak (alasan wajib) untuk inbox K1. */
export function TerimaTolak({ id }: { id: number }) {
  const [tolak, setTolak] = useState(false);
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        <ActionForm action={terimaPermintaan}>
          <input type="hidden" name="id" value={id} />
          <SubmitButton size="sm">
            <CircleCheck /> Terima
          </SubmitButton>
        </ActionForm>
        <Button size="sm" variant="outline" onClick={() => setTolak((v) => !v)}>
          <CircleX /> Tolak
        </Button>
      </div>
      {tolak ? (
        <ActionForm action={tolakPermintaan} className="flex flex-col gap-2">
          <input type="hidden" name="id" value={id} />
          <Textarea name="alasan" rows={2} placeholder="Alasan penolakan (wajib), mis. armada penuh pada tanggal tersebut" required minLength={5} />
          <SubmitButton size="sm" variant="destructive">
            Kirim penolakan
          </SubmitButton>
        </ActionForm>
      ) : null}
    </div>
  );
}
