/** Types for scripts/private-names.mjs (the tests import it). */
export const BASELINE: string;
export const NAME_HASHES: ReadonlySet<string>;
export function findPrivateNames(text: string, hashes?: ReadonlySet<string>): { line: number }[];
export function trackedTextFiles(root?: string): string[];
export function countTree(root?: string): Record<string, number>;
