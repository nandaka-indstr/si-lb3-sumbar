"use client";

import dynamic from "next/dynamic";
import type { PetaProps } from "./types";

const PetaLeaflet = dynamic(() => import("./PetaLeaflet"), {
  ssr: false,
  loading: () => <div className="flex h-[420px] items-center justify-center rounded-lg border bg-muted text-sm text-muted-foreground">Memuat peta…</div>,
});

/** Peta Leaflet (tile OpenStreetMap), di-import dinamis tanpa SSR. */
export function Peta(props: PetaProps) {
  return <PetaLeaflet {...props} />;
}
