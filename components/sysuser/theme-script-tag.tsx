"use client";

import { useSyncExternalStore } from "react";
import { THEME_SCRIPT } from "./theme-script";

// True while the server markup is rendered or hydrated, false on a plain client
// mount: React warns about a <script> rendered on the client, and an inline
// script would not run there anyway (ThemeSync / the ref in app/loading.tsx
// set the mode in that case).
const noop = () => () => {};
const no = () => false;

export function ThemeScriptTag() {
  const ssr = useSyncExternalStore(noop, no, () => true);
  return ssr ? <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} /> : null;
}
