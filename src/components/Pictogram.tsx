import type { Pictogram as P } from "@/lib/classify";

const NAMES: Record<P, { en: string; fr: string }> = {
  GHS05: { en: "Corrosion", fr: "Corrosion" },
  GHS07: { en: "Exclamation mark", fr: "Point d'exclamation" },
};

export function pictogramName(p: P, lang: "en" | "fr") {
  return NAMES[p][lang];
}

/** Simplified WHMIS/GHS pictogram: red diamond border with a black symbol. */
export default function Pictogram({ code, size = 88, lang = "en" }: { code: P; size?: number; lang?: "en" | "fr" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" role="img" aria-label={`${pictogramName(code, lang)} pictogram`}>
      <rect x="18" y="18" width="64" height="64" transform="rotate(45 50 50)" fill="#fff" stroke="#DC2626" strokeWidth="7" />
      {code === "GHS07" ? (
        <>
          <path d="M50 30v27" stroke="#111" strokeWidth="9" strokeLinecap="round" />
          <circle cx="50" cy="69" r="5" fill="#111" />
        </>
      ) : (
        <>
          <path d="M33 27l6 10M60 27l6 10" stroke="#111" strokeWidth="5" strokeLinecap="round" />
          <path d="M39 42v6M66 42v6" stroke="#111" strokeWidth="3" strokeLinecap="round" strokeDasharray="2 3" />
          <path d="M28 56h20l-3 6H31z" fill="#111" />
          <path d="M56 56h18v4c0 3-2 5-5 5h-13z" fill="#111" />
          <path d="M26 70h48" stroke="#111" strokeWidth="5" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}
