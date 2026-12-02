/** Types for dependabot-fixed.mjs (the kit's pre-push dependency check, 0.68.1). */
export function versionKey(text: string): number[];
export function inVulnerableRange(version: string, range: string): boolean | null;
export function lockVersions(lockText: string, name: string): string[] | null;
export function fixedHere(alert: unknown, lockText: string | null): boolean;
