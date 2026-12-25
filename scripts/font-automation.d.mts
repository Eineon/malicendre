import type { Plugin } from "vite";

export function fontCoverageState(projectRoot?: string): {
  missing: string[];
  missingFiles: string[];
  requiredCount: number;
};

export function ensureFontSubsets(
  projectRoot?: string,
  options?: { log?: boolean },
): boolean;

export function fontSubsetPlugin(): Plugin;
