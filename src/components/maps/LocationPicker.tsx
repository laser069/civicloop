"use client";

import dynamic from "next/dynamic";
import type { ComponentProps } from "react";
import type { LocationPickerInner } from "./LocationPickerInner";

// Leaflet touches `window` on import, so it must never render on the server.
const Inner = dynamic(
  () => import("./LocationPickerInner").then((m) => m.LocationPickerInner),
  { ssr: false, loading: () => <div className="h-72 rounded-lg bg-slate-100" /> }
);

export function LocationPicker(props: ComponentProps<typeof LocationPickerInner>) {
  return <Inner {...props} />;
}
