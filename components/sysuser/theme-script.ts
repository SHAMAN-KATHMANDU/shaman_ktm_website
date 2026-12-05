// Admin light/dark mode: the storage key and the inline script that sets the
// mode before first paint. No React, so the server layout and the tests can
// import it. The script is the first child of the [data-admin-theme] element
// and sets data-admin-mode on its parent; the CSP (next.config.ts) already
// allows inline scripts, so no nonce is involved.

export const THEME_KEY = "sk-admin-theme";
export type ThemePref = "system" | "light" | "dark";

export function parsePref(v: string | null | undefined): ThemePref {
  return v === "light" || v === "dark" ? v : "system";
}

export function resolveMode(pref: ThemePref, systemDark: boolean): "light" | "dark" {
  return pref === "dark" || (pref === "system" && systemDark) ? "dark" : "light";
}

// Same logic as parsePref + resolveMode, written out because it runs as text.
export const THEME_SCRIPT = `(function(){var p=null,d=false;try{p=localStorage.getItem("${THEME_KEY}")}catch(e){}try{d=matchMedia("(prefers-color-scheme: dark)").matches}catch(e){}var m=p==="dark"||(p!=="light"&&d)?"dark":"light";var s=document.currentScript,t=s&&s.parentElement||document.querySelector("[data-admin-theme]");if(t)t.setAttribute("data-admin-mode",m)})()`;
