import type { HazardRow, RawMaterial } from "./types";

// Shared starter library of common cleaning and detergent raw materials.
//
// Two kinds of entry:
//  - "health_canada": classifications and concentration limits taken from
//    Health Canada's WHMIS hazardous substance assessments (linked in `reference`).
//  - "typical": classifications commonly found on supplier SDSs. These vary by
//    supplier and grade, so they are a starting point only.
//
// Every entry must still be checked against the actual supplier's SDS before
// an SDS is issued. Concentration limits are for the pure substance (enter the
// active % in a formula, e.g. 12.5 % sodium hypochlorite solution = 12.5 % NaOCl).

const HC =
  "https://www.canada.ca/en/health-canada/services/environmental-workplace-health/occupational-health-safety/workplace-hazardous-materials-information-system/hazardous-substance-assessments/";

const h = (
  hazard_class: HazardRow["hazard_class"],
  category: string,
  h_code: string | null,
  concentration_limit: number | null = null,
): HazardRow => ({ hazard_class, category, h_code, concentration_limit });

const other = (category: string, h_code: string | null) => h("other", category, h_code);

const lib = (n: number, name: string, cas: string, source: "health_canada" | "typical", hazards: HazardRow[], page?: string): RawMaterial => ({
  id: `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`,
  company_id: null,
  name,
  cas_number: cas,
  supplier_name: "",
  supplier_sds_url: "",
  source,
  reference: page ? HC + page + ".html" : "",
  hazards,
});

// Ids 1 to 10 are kept stable: saved formulas refer to them.
export const LIBRARY: RawMaterial[] = [
  lib(1, "Water", "7732-18-5", "typical", []),
  lib(2, "Sodium hydroxide", "1310-73-2", "health_canada", [
    h("skin_corr", "1", "H314", 2),
    h("skin_irrit", "2", "H315", 0.5),
    h("eye_dam", "1", "H318", 1),
    h("eye_irrit", "2A", "H319", 0.5),
  ], "sodium-hydroxide"),
  lib(3, "Potassium hydroxide", "1310-58-3", "health_canada", [
    h("skin_corr", "1", "H314", 2),
    h("skin_irrit", "2", "H315", 0.5),
    h("eye_dam", "1", "H318", 5),
    h("eye_irrit", "2A", "H319", 0.5),
    other("Acute toxicity (oral) 3", "H301"),
  ], "potassium-hydroxide"),
  lib(4, "Sodium laureth sulfate (70 %)", "68585-34-2", "typical", [
    h("eye_dam", "1", "H318"),
    h("skin_irrit", "2", "H315"),
  ]),
  lib(5, "Citric acid", "77-92-9", "health_canada", [h("eye_irrit", "2A", "H319", 30)], "citric-acid"),
  lib(6, "Sodium hypochlorite (as NaOCl)", "7681-52-9", "health_canada", [
    h("skin_irrit", "2", "H315", 2),
    h("eye_dam", "1", "H318", 5),
    h("eye_irrit", "2A", "H319", 3.6),
    other("Acute toxicity (oral) 4", "H302"),
  ], "sodium-hypochlorite-liquid-solutions"),
  lib(7, "Isopropyl alcohol", "67-63-0", "typical", [
    h("eye_irrit", "2A", "H319"),
    other("Flammable liquid 2", "H225"),
    other("STOT single exposure 3 (drowsiness)", "H336"),
  ]),
  lib(8, "Glycerin", "56-81-5", "typical", []),
  lib(9, "Monoethanolamine", "141-43-5", "typical", [
    h("skin_corr", "1", "H314"),
    h("eye_dam", "1", "H318"),
    other("Acute toxicity (oral) 4", "H302"),
    other("Acute toxicity (dermal) 4", "H312"),
    other("Acute toxicity (inhalation) 4", "H332"),
  ]),
  lib(10, "Sodium carbonate", "497-19-8", "typical", [h("eye_irrit", "2A", "H319")]),

  // ---- Acids ----
  lib(11, "Hydrochloric acid (as HCl)", "7647-01-0", "health_canada", [
    h("skin_corr", "1", "H314", 17),
    h("skin_irrit", "2", "H315", 3.3),
    h("eye_dam", "1", "H318", 5),
    h("eye_irrit", "2A", "H319", 3.3),
    other("Corrosive to metals 1 (15 % or more)", "H290"),
    other("Acute toxicity (oral) 4", "H302"),
    other("Acute toxicity (inhalation, mists) 4", "H332"),
  ], "hydrochloric-acid-hydrogen-chloride"),
  lib(12, "Phosphoric acid", "7664-38-2", "health_canada", [
    h("skin_corr", "1", "H314"),
    h("eye_dam", "1", "H318"),
  ], "phosphoric-acid"),
  lib(13, "Acetic acid", "64-19-7", "health_canada", [
    // Health Canada: corrosive above 20 %, not a skin irritant at 20 % or less.
    h("skin_corr", "1", "H314", 20),
    h("skin_irrit", "2", "H315", 20),
    h("eye_dam", "1", "H318"),
    other("Flammable liquid 3", "H226"),
    other("Acute toxicity (inhalation, vapours) 3", "H331"),
  ], "acetic-acid"),
  lib(14, "Sulfuric acid", "7664-93-9", "typical", [
    h("skin_corr", "1", "H314", 15),
    h("skin_irrit", "2", "H315", 5),
    h("eye_dam", "1", "H318", 15),
    h("eye_irrit", "2A", "H319", 5),
    other("Corrosive to metals 1", "H290"),
  ]),
  lib(15, "Sulfamic acid", "5329-14-6", "typical", [
    h("skin_irrit", "2", "H315"),
    h("eye_irrit", "2A", "H319"),
  ]),
  lib(16, "Glycolic acid (70 %)", "79-14-1", "typical", [
    h("skin_corr", "1", "H314"),
    h("eye_dam", "1", "H318"),
    other("Acute toxicity (inhalation) 4", "H332"),
  ]),
  lib(17, "Oxalic acid dihydrate", "6153-56-6", "typical", [
    h("eye_dam", "1", "H318"),
    other("Acute toxicity (oral) 4", "H302"),
    other("Acute toxicity (dermal) 4", "H312"),
  ]),

  // ---- Alkalis and builders ----
  lib(18, "Sodium metasilicate pentahydrate", "10213-79-3", "typical", [
    h("skin_corr", "1", "H314"),
    h("eye_dam", "1", "H318"),
    other("STOT single exposure 3 (respiratory)", "H335"),
  ]),
  lib(19, "Sodium silicate solution (molar ratio 2.0)", "1344-09-8", "health_canada", [
    h("skin_irrit", "2", "H315"),
    h("eye_dam", "1", "H318"),
    other("Acute toxicity (oral) 4", "H302"),
  ], "silicic-acid-sodium-salt"),
  lib(20, "Ammonium hydroxide (as NH3)", "1336-21-6", "typical", [
    h("skin_corr", "1", "H314"),
    h("eye_dam", "1", "H318"),
    other("STOT single exposure 3 (respiratory)", "H335"),
  ]),
  lib(21, "Tetrasodium EDTA", "64-02-8", "health_canada", [
    h("eye_irrit", "2A", "H319"),
    other("Acute toxicity (oral) 4", "H302"),
  ], "edta-tetrasodium-salt"),
  lib(22, "Sodium bicarbonate", "144-55-8", "typical", []),
  lib(23, "Sodium chloride", "7647-14-5", "typical", []),
  lib(24, "Sodium sulfate", "7757-82-6", "typical", []),
  lib(25, "Sodium gluconate", "527-07-1", "typical", []),
  lib(26, "Triethanolamine", "102-71-6", "typical", []),

  // ---- Surfactants ----
  lib(27, "Sodium lauryl sulfate (powder)", "151-21-3", "typical", [
    h("skin_irrit", "2", "H315"),
    h("eye_dam", "1", "H318"),
    other("Acute toxicity (oral) 4", "H302"),
    other("STOT single exposure 3 (respiratory)", "H335"),
  ]),
  lib(28, "Linear alkylbenzene sulfonic acid (LABSA 96 %)", "85536-14-7", "typical", [
    h("skin_corr", "1", "H314"),
    h("eye_dam", "1", "H318"),
    other("Acute toxicity (oral) 4", "H302"),
  ]),
  lib(29, "Cocamidopropyl betaine (30 %)", "61789-40-0", "typical", [h("eye_irrit", "2A", "H319")]),
  lib(30, "Alcohol ethoxylate C12-14, 7 EO", "68439-50-9", "typical", [
    h("eye_dam", "1", "H318"),
    other("Acute toxicity (oral) 4", "H302"),
  ]),
  lib(31, "Lauramine oxide (30 %)", "1643-20-5", "typical", [
    h("skin_irrit", "2", "H315"),
    h("eye_dam", "1", "H318"),
  ]),
  lib(32, "Sodium xylene sulfonate (40 %)", "1300-72-7", "typical", [h("eye_irrit", "2A", "H319")]),

  // ---- Solvents ----
  lib(33, "Ethanol", "64-17-5", "typical", [
    h("eye_irrit", "2A", "H319"),
    other("Flammable liquid 2", "H225"),
  ]),
  lib(34, "Acetone", "67-64-1", "typical", [
    h("eye_irrit", "2A", "H319"),
    other("Flammable liquid 2", "H225"),
    other("STOT single exposure 3 (drowsiness)", "H336"),
  ]),
  lib(35, "2-Butoxyethanol (butyl glycol)", "111-76-2", "typical", [
    h("skin_irrit", "2", "H315"),
    h("eye_irrit", "2A", "H319"),
    other("Acute toxicity (oral) 4", "H302"),
    other("Acute toxicity (dermal) 4", "H312"),
    other("Acute toxicity (inhalation) 4", "H332"),
  ]),
  lib(36, "Diethylene glycol monobutyl ether (butyl carbitol)", "112-34-5", "health_canada", [
    h("eye_dam", "1", "H318"),
    other("Flammable liquid 4", "H227"),
  ], "diethylene-glycol-monobutyl-ether"),
  lib(37, "Benzyl alcohol", "100-51-6", "health_canada", [
    h("eye_irrit", "2A", "H319"),
    other("Acute toxicity (oral) 4", "H302"),
    other("Flammable liquid 4", "H227"),
  ], "benzyl-alcohol"),
  lib(38, "Ethylene glycol", "107-21-1", "health_canada", [
    other("Acute toxicity (oral) 4", "H302"),
    other("STOT single exposure 1", "H370"),
  ], "ethylene-glycol"),
  lib(39, "Propylene glycol", "57-55-6", "typical", []),
  lib(40, "d-Limonene", "5989-27-5", "health_canada", [
    h("skin_irrit", "2", "H315"),
    other("Skin sensitizer 1B", "H317"),
    other("Aspiration hazard 1", "H304"),
    other("Flammable liquid 3", "H226"),
  ], "d-limonene"),

  // ---- Oxidizers, disinfectants, preservatives ----
  lib(41, "Hydrogen peroxide (as H2O2)", "7722-84-1", "health_canada", [
    h("skin_corr", "1", "H314", 36),
    h("skin_irrit", "2", "H315", 36),
    h("eye_dam", "1", "H318", 6),
    h("eye_irrit", "2A", "H319", 5),
    other("Acute toxicity (oral) 4", "H302"),
    other("Oxidizing liquid (42.5 % or more)", "H272"),
  ], "hydrogen-peroxide"),
  lib(42, "Sodium percarbonate", "15630-89-4", "typical", [
    h("eye_dam", "1", "H318"),
    other("Oxidizing solid 2", "H272"),
    other("Acute toxicity (oral) 4", "H302"),
  ]),
  lib(43, "Benzalkonium chloride (50 %)", "68424-85-1", "typical", [
    h("skin_corr", "1", "H314"),
    h("eye_dam", "1", "H318"),
    other("Acute toxicity (oral) 4", "H302"),
    other("Acute toxicity (dermal) 4", "H312"),
  ]),
  lib(44, "CMIT/MIT 3:1 (as active)", "55965-84-9", "typical", [
    h("skin_corr", "1", "H314", 0.6),
    h("skin_irrit", "2", "H315", 0.06),
    h("eye_dam", "1", "H318", 0.6),
    h("eye_irrit", "2A", "H319", 0.06),
    other("Skin sensitizer 1A (0.0015 % or more)", "H317"),
    other("Acute toxicity (oral, dermal, inhalation)", "H301"),
  ]),

  // ---- Other ----
  lib(45, "Calcium chloride", "10043-52-4", "typical", [h("eye_irrit", "2A", "H319")]),
  lib(46, "Urea", "57-13-6", "typical", []),
  lib(47, "Xanthan gum", "11138-66-2", "typical", []),
];
