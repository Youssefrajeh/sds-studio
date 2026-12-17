import type { HazardRow, RawMaterial } from "./types";

// Starter library of common detergent raw materials.
// Classifications follow harmonised EU CLP / supplier SDS data and must be
// checked against each supplier's own SDS before an SDS is issued.

const h = (
  hazard_class: HazardRow["hazard_class"],
  category: string,
  h_code: string | null,
  concentration_limit: number | null = null,
): HazardRow => ({ hazard_class, category, h_code, concentration_limit });

const lib = (n: number, name: string, cas: string, hazards: HazardRow[]): RawMaterial => ({
  id: `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`,
  company_id: null,
  name,
  cas_number: cas,
  supplier_name: "",
  supplier_sds_url: "",
  source: "echa",
  hazards,
});

const CAUSTIC = (limits: boolean) => [
  h("skin_corr", "1A", "H314", limits ? 5 : null),
  ...(limits
    ? [
        h("skin_corr", "1B", "H314", 2),
        h("skin_irrit", "2", "H315", 0.5),
        h("eye_dam", "1", "H318", 2),
        h("eye_irrit", "2", "H319", 0.5),
      ]
    : []),
];

export const LIBRARY: RawMaterial[] = [
  lib(1, "Water", "7732-18-5", []),
  lib(2, "Sodium hydroxide", "1310-73-2", [...CAUSTIC(true), h("other", "Corrosive to metals 1", "H290")]),
  lib(3, "Potassium hydroxide", "1310-58-3", [
    ...CAUSTIC(true),
    h("other", "Corrosive to metals 1", "H290"),
    h("other", "Acute toxicity (oral) 4", "H302"),
  ]),
  lib(4, "Sodium laureth sulfate (70 %)", "68585-34-2", [
    h("eye_dam", "1", "H318"),
    h("skin_irrit", "2", "H315"),
  ]),
  lib(5, "Citric acid", "77-92-9", [h("eye_irrit", "2", "H319")]),
  lib(6, "Sodium hypochlorite solution", "7681-52-9", [
    h("skin_corr", "1B", "H314"),
    h("eye_dam", "1", "H318"),
    h("other", "Corrosive to metals 1", "H290"),
  ]),
  lib(7, "Isopropyl alcohol", "67-63-0", [
    h("eye_irrit", "2", "H319"),
    h("other", "Flammable liquid 2", "H225"),
    h("other", "STOT single exposure 3", "H336"),
  ]),
  lib(8, "Glycerin", "56-81-5", []),
  lib(9, "Monoethanolamine", "141-43-5", [
    h("skin_corr", "1B", "H314"),
    h("eye_dam", "1", "H318"),
    h("other", "Acute toxicity (oral) 4", "H302"),
    h("other", "Acute toxicity (dermal) 4", "H312"),
    h("other", "Acute toxicity (inhalation) 4", "H332"),
  ]),
  lib(10, "Sodium carbonate", "497-19-8", [h("eye_irrit", "2", "H319")]),
];
