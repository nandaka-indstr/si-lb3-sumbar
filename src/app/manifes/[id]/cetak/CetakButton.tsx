"use client";

import { Printer } from "lucide-react";
import { Button } from "@/components/ui";

export function CetakButton() {
  return (
    <Button onClick={() => window.print()} size="sm">
      <Printer /> Cetak
    </Button>
  );
}
