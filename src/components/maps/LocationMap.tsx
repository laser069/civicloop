"use client";

import dynamic from "next/dynamic";
import type { ComponentProps } from "react";
import type { LocationMapInner } from "./LocationMapInner";

// Leaflet touches `window` on import, so it must never render on the server.
const Inner = dynamic(
  () => import("./LocationMapInner").then((m) => m.LocationMapInner),
  { ssr: false, loading: () => <div className="h-64 rounded-lg bg-slate-100" /> }
);

export function LocationMap(props: ComponentProps<typeof LocationMapInner>) {
  return <Inner {...props} />;
}
