import type { Lang } from "./types";

type Bi = { en: string; fr: string };

export const H_STATEMENTS: Record<string, Bi> = {
  H314: {
    en: "Causes severe skin burns and eye damage.",
    fr: "Provoque de graves brûlures de la peau et de graves lésions des yeux.",
  },
  H315: { en: "Causes skin irritation.", fr: "Provoque une irritation cutanée." },
  H318: { en: "Causes serious eye damage.", fr: "Provoque de graves lésions des yeux." },
  H319: { en: "Causes serious eye irritation.", fr: "Provoque une sévère irritation des yeux." },
  H225: { en: "Highly flammable liquid and vapour.", fr: "Liquide et vapeurs très inflammables." },
  H290: { en: "May be corrosive to metals.", fr: "Peut être corrosif pour les métaux." },
  H302: { en: "Harmful if swallowed.", fr: "Nocif en cas d'ingestion." },
  H312: { en: "Harmful in contact with skin.", fr: "Nocif par contact cutané." },
  H332: { en: "Harmful if inhaled.", fr: "Nocif par inhalation." },
  H336: { en: "May cause drowsiness or dizziness.", fr: "Peut provoquer somnolence ou vertiges." },
  H226: { en: "Flammable liquid and vapour.", fr: "Liquide et vapeurs inflammables." },
  H227: { en: "Combustible liquid.", fr: "Liquide combustible." },
  H272: { en: "May intensify fire; oxidizer.", fr: "Peut aggraver un incendie; comburant." },
  H301: { en: "Toxic if swallowed.", fr: "Toxique en cas d'ingestion." },
  H304: {
    en: "May be fatal if swallowed and enters airways.",
    fr: "Peut être mortel en cas d'ingestion et de pénétration dans les voies respiratoires.",
  },
  H317: { en: "May cause an allergic skin reaction.", fr: "Peut provoquer une allergie cutanée." },
  H331: { en: "Toxic if inhaled.", fr: "Toxique par inhalation." },
  H335: { en: "May cause respiratory irritation.", fr: "Peut irriter les voies respiratoires." },
  H370: { en: "Causes damage to organs.", fr: "Risque avéré d'effets graves pour les organes." },
};

export const P_STATEMENTS: Record<string, Bi> = {
  P260: { en: "Do not breathe mists or vapours.", fr: "Ne pas respirer les brouillards ou les vapeurs." },
  P264: {
    en: "Wash hands thoroughly after handling.",
    fr: "Se laver les mains soigneusement après manipulation.",
  },
  P280: {
    en: "Wear protective gloves, protective clothing, eye protection and face protection.",
    fr: "Porter des gants de protection, des vêtements de protection, un équipement de protection des yeux et du visage.",
  },
  "P301+P330+P331": {
    en: "IF SWALLOWED: Rinse mouth. Do NOT induce vomiting.",
    fr: "EN CAS D'INGESTION : Rincer la bouche. NE PAS faire vomir.",
  },
  "P302+P352": {
    en: "IF ON SKIN: Wash with plenty of water.",
    fr: "EN CAS DE CONTACT AVEC LA PEAU : Laver abondamment à l'eau.",
  },
  "P303+P361+P353": {
    en: "IF ON SKIN (or hair): Take off immediately all contaminated clothing. Rinse skin with water or shower.",
    fr: "EN CAS DE CONTACT AVEC LA PEAU (ou les cheveux) : Enlever immédiatement tous les vêtements contaminés. Rincer la peau à l'eau ou se doucher.",
  },
  "P305+P351+P338": {
    en: "IF IN EYES: Rinse cautiously with water for several minutes. Remove contact lenses, if present and easy to do. Continue rinsing.",
    fr: "EN CAS DE CONTACT AVEC LES YEUX : Rincer avec précaution à l'eau pendant plusieurs minutes. Enlever les lentilles de contact si la victime en porte et si elles peuvent être facilement enlevées. Continuer à rincer.",
  },
  P310: {
    en: "Immediately call a POISON CENTRE or doctor.",
    fr: "Appeler immédiatement un CENTRE ANTIPOISON ou un médecin.",
  },
  "P332+P313": {
    en: "If skin irritation occurs: Get medical advice or attention.",
    fr: "En cas d'irritation cutanée : Obtenir un avis médical ou consulter un médecin.",
  },
  "P337+P313": {
    en: "If eye irritation persists: Get medical advice or attention.",
    fr: "Si l'irritation oculaire persiste : Obtenir un avis médical ou consulter un médecin.",
  },
  P405: { en: "Store locked up.", fr: "Garder sous clef." },
  P501: {
    en: "Dispose of contents and container in accordance with local regulations.",
    fr: "Éliminer le contenu et le récipient conformément à la réglementation locale.",
  },
};

export function tx(table: Record<string, Bi>, code: string, lang: Lang): string {
  return table[code]?.[lang] ?? code;
}

export const CLASS_NAMES: Record<string, Bi> = {
  skin_corr: { en: "Skin corrosion", fr: "Corrosion cutanée" },
  skin_irrit: { en: "Skin irritation", fr: "Irritation cutanée" },
  eye_dam: { en: "Serious eye damage", fr: "Lésions oculaires graves" },
  eye_irrit: { en: "Eye irritation", fr: "Irritation oculaire" },
};

export const SECTION_TITLES: Bi[] = [
  { en: "Identification", fr: "Identification" },
  { en: "Hazard identification", fr: "Identification des dangers" },
  { en: "Composition/information on ingredients", fr: "Composition/information sur les ingrédients" },
  { en: "First-aid measures", fr: "Premiers soins" },
  { en: "Fire-fighting measures", fr: "Mesures à prendre en cas d'incendie" },
  { en: "Accidental release measures", fr: "Mesures à prendre en cas de déversement accidentel" },
  { en: "Handling and storage", fr: "Manutention et stockage" },
  { en: "Exposure controls/personal protection", fr: "Contrôle de l'exposition/protection individuelle" },
  { en: "Physical and chemical properties", fr: "Propriétés physiques et chimiques" },
  { en: "Stability and reactivity", fr: "Stabilité et réactivité" },
  { en: "Toxicological information", fr: "Données toxicologiques" },
  { en: "Ecological information", fr: "Données écologiques" },
  { en: "Disposal considerations", fr: "Données sur l'élimination" },
  { en: "Transport information", fr: "Informations relatives au transport" },
  { en: "Regulatory information", fr: "Informations sur la réglementation" },
  { en: "Other information", fr: "Autres informations" },
];
