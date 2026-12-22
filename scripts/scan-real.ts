/** Count strangers in well-known open-source apps, straight from the lockfiles on their default branches. */
import { mkdirSync, writeFileSync } from 'node:fs';
import { scan } from '../src/mapper/scan.ts';
const APPS = [['MagicMirror', 'MagicMirrorOrg/MagicMirror'], ['Homebridge', 'homebridge/homebridge'], ['audiobookshelf', 'advplyr/audiobookshelf'], ['Uptime Kuma', 'louislam/uptime-kuma'], ['Jitsi Meet', 'jitsi/jitsi-meet'], ['Wekan', 'wekan/wekan']];
const out = [];
for (const [name, repo] of APPS) {
  const dir = `.evict-cache/apps/${repo.replace('/', '__')}`; mkdirSync(dir, { recursive: true });
  for (const f of ['package-lock.json', 'package.json']) writeFileSync(`${dir}/${f}`, await (await fetch(`https://raw.githubusercontent.com/${repo}/HEAD/${f}`)).text());
  const s = await scan(dir, { usage: false });
  const reach = Object.values(s.byPerson).map((p) => p.length).sort((a, b) => b - a);
  out.push({ name, repo, direct: s.direct.length, packages: s.packages, strangers: s.strangers.length, installScripts: s.installScripts.length, most: reach[0] });
  console.log(out.at(-1));
}
writeFileSync('evidence/real-apps.json', JSON.stringify({ scanned: new Date().toISOString().slice(0, 10), apps: out.sort((a, b) => a.strangers - b.strangers) }, null, 2) + '\n');
