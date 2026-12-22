const RELEASE = /^v?(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/;

/** True when `version` satisfies ">=2.1.0 <4.0.0". Pre-releases never do, because the range names none. */
export default function canRead(version: string): boolean {
  if (version.length > 256) return false;
  const match = RELEASE.exec(version.trim());
  if (!match) return false;
  const [major, minor, patch] = match.slice(1, 4).map(Number);
  if (Math.max(major, minor, patch) > Number.MAX_SAFE_INTEGER) return false;
  return major === 3 || (major === 2 && minor >= 1);
}
