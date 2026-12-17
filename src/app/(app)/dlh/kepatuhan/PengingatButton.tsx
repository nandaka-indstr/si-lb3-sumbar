"use client";

import { Send } from "lucide-react";
import { ActionForm, SubmitButton } from "@/components/ActionForm";
import { kirimPengingat } from "@/app/actions/dlh";

export function PengingatButton({ penghasilId, alasan }: { penghasilId: number; alasan: string }) {
  return (
    <ActionForm action={kirimPengingat}>
      <input type="hidden" name="penghasilId" value={penghasilId} />
      <input type="hidden" name="alasan" value={alasan} />
      <SubmitButton size="sm" variant="secondary">
        <Send /> Kirim pengingat
      </SubmitButton>
    </ActionForm>
  );
}
