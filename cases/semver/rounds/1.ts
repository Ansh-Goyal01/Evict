/** True when `version` satisfies ">=2.1.0 <4.0.0". */
export default function canRead(version: string): boolean {
  const match = /^v?(\d+)\.(\d+)\.(\d+)/.exec(version);
  if (!match) return false;
  const [major, minor] = [Number(match[1]), Number(match[2])];
  return major < 4 && (major > 2 || (major === 2 && minor >= 1));
}
