export type UnitVariant = "plain" | "prefix";

export interface UnitDefinition {
  readonly label: string;
  readonly variant?: UnitVariant;
}

export const UNIT_CONFIG = {
  hd: { label: "HD", variant: "plain" },
  hp: { label: "HP", variant: "plain" },
  sp: { label: "SP", variant: "plain" },
  mp: { label: "MP", variant: "plain" },
  xp: { label: "XP", variant: "plain" },
  gp: { label: "GP", variant: "plain" },
  rp: { label: "RP", variant: "plain" },
  fp: { label: "FP", variant: "plain" },
  cr: { label: "CR", variant: "prefix" },
  lv: { label: "LV", variant: "prefix" },
  la: { label: "LA", variant: "prefix" },
  ecl: { label: "ECL", variant: "prefix" },
  bab: { label: "BAB", variant: "prefix" },
  cl: { label: "CL", variant: "prefix" },
  cmb: { label: "CMB", variant: "prefix" },
  cmd: { label: "CMD", variant: "prefix" },
  msb: { label: "MSB", variant: "prefix" },
  msd: { label: "MSD", variant: "prefix" },
  ac: { label: "AC", variant: "prefix" },
  dc: { label: "DC", variant: "prefix" },
  dr: { label: "DR", variant: "prefix" },
  sr: { label: "SR", variant: "prefix" },
} as const satisfies Record<string, UnitDefinition>;

export type UnitKey = keyof typeof UNIT_CONFIG;

export const UNIT_COLOR_NAMES = [
  "amber",
  "blue",
  "emerald",
  "rose",
  "violet",
  "cyan",
  "orange",
  "red",
  "green",
  "slate",
] as const;

export type UnitColor = (typeof UNIT_COLOR_NAMES)[number];

function normalizeUnitKey(name: string): string {
  return name.trim().toLowerCase();
}

export function getUnitDefinition(
  name: string | undefined | null,
): UnitDefinition | undefined {
  if (!name) {
    return undefined;
  }

  const key = normalizeUnitKey(name);
  if (!Object.prototype.hasOwnProperty.call(UNIT_CONFIG, key)) {
    return undefined;
  }

  return UNIT_CONFIG[key as UnitKey];
}

export function resolveUnitColor(value: unknown): UnitColor | undefined {
  if (typeof value !== "string") {
    return undefined;
  }

  const normalized = value.trim().toLowerCase();
  return (UNIT_COLOR_NAMES as readonly string[]).includes(normalized)
    ? (normalized as UnitColor)
    : undefined;
}

export function unitValueText(value: unknown): string {
  return value === undefined || value === null ? "" : String(value).trim();
}

export function formatUnitText(value: unknown, unit: string): string {
  const rawValue = unitValueText(value);
  const definition = getUnitDefinition(unit);
  const label = definition?.label ?? unit.trim().toUpperCase();

  return definition?.variant === "prefix"
    ? `${label}${rawValue}`
    : `${rawValue}${label}`;
}
