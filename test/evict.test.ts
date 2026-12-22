import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { judge, same } from '../src/judge/core.ts';
import { judgeInSandbox } from '../src/judge/sandbox.ts';
import { decode, encode } from '../src/judge/wire.ts';
import { slices } from '../src/mapper/usage.ts';
import { readLock, reachable } from '../src/mapper/lock.ts';

const root = resolve(import.meta.dirname, '..');
const contract = { package: 'x', slice: '', adapt: (f: any) => f, random: (r: any) => [r.int(-50, 50)], attacks: [[0]] };

test('the Judge accepts equal functions and rejects different ones', () => {
  assert.equal(judge(contract, (n: number) => n * 2, (n) => n + n, { seed: 1, runs: 1000 }).mismatch, null);
  const m = judge(contract, (n: number) => n, (n) => (n > 9 ? 0 : n), { seed: 1, runs: 1000 }).mismatch!;
  assert.deepEqual(m.input, [10]);
});
test('one side throwing is a mismatch', () => {
  assert.ok(judge(contract, () => 1, () => { throw new Error('no'); }, { seed: 1, runs: 1 }).mismatch);
});
test('comparison is strict', () => {
  assert.ok(!same(0, -0)); assert.ok(same(NaN, NaN)); assert.ok(!same([undefined], [])); assert.ok(!same({ a: undefined }, {}));
  assert.deepEqual(decode(encode([undefined, NaN, -Infinity, -0])), [undefined, NaN, -Infinity, -0]);
});
test('the same seed gives the same run', () => {
  const inputs = () => { const xs: unknown[] = []; judge(contract, () => 1, () => 1, { seed: 7, runs: 50, onStep: (i) => xs.push(i) }); return xs; };
  assert.deepEqual(inputs(), inputs());
});
test('the sandbox blocks file writes', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'evict-test-')), bad = join(dir, 'bad.ts');
  writeFileSync(bad, `import { writeFileSync } from 'node:fs';\nwriteFileSync(${JSON.stringify(join(dir, 'x'))}, '');\nexport default () => 1;\n`);
  await assert.rejects(judgeInSandbox({ contract: join(root, 'cases/ms/contract.ts'), replacement: bad, from: join(root, 'package.json'), seed: 1, runs: 1 }), /Access to this API has been restricted/);
});
test('a replacement that hangs is stopped', async () => {
  const bad = join(mkdtempSync(join(tmpdir(), 'evict-test-')), 'bad.ts');
  writeFileSync(bad, 'export default () => { for (;;); };\n');
  await assert.rejects(judgeInSandbox({ contract: join(root, 'cases/ms/contract.ts'), replacement: bad, from: join(root, 'package.json'), seed: 1, runs: 1, timeoutMs: 1500 }), /hangs/);
});
test('the Mapper reads real calls and the real tree', () => {
  const dir = join(root, 'examples/invoicer');
  assert.deepEqual(slices(dir, ['semver']).get('semver')!.names, ['default', 'satisfies']);
  assert.equal(slices(dir, ['ms']).get('ms')!.calls.length, 2);
  assert.equal(reachable(readLock(dir)).length, 20);
});
test('accepted replacements hold up on a fresh seed', async () => {
  for (const p of ['ms', 'semver', 'micromatch']) {
    const { result } = await judgeInSandbox({ contract: join(root, `cases/${p}/contract.ts`), replacement: join(root, `cases/${p}/replacement.ts`), from: join(root, 'package.json'), seed: 90210, runs: 50000 });
    assert.equal(result.mismatch, null, p);
  }
});
test('the agent loop: a rejected draft goes back to Builder with the reason', async () => {
  const file = (f: string) => '```ts\n' + readFileSync(join(root, 'cases/ms', f), 'utf8') + '\n```';
  const answers = [file('contract.ts'), file('rounds/1.ts'), file('replacement.ts')], seen: any[] = [];
  const server = createServer((req, res) => { let b = ''; req.on('data', (d) => (b += d)); req.on('end', () => { seen.push(JSON.parse(b)); res.end(JSON.stringify({ choices: [{ message: { content: answers.shift() } }] })); }); });
  await new Promise<void>((ok) => server.listen(0, ok));
  Object.assign(process.env, { EVICT_API_KEY: 'test', EVICT_MODEL: 'stub', EVICT_BASE_URL: `http://127.0.0.1:${(server.address() as any).port}` });
  const dir = mkdtempSync(join(tmpdir(), 'evict-test-')); cpSync(join(root, 'examples/invoicer'), dir, { recursive: true });
  const { agentRun } = await import('../src/agents/loop.ts');
  assert.equal(await agentRun('ms', dir, { seed: 1, runs: 2000, log: () => {} }), true);
  assert.match(readFileSync(join(dir, '.evict/ms/PULL_REQUEST.md'), 'utf8'), /Accepted in round 2/);
  assert.match(seen[2].messages.at(-1).content, /Rejected\. For input "" the original gives throws Error/);
  assert.equal(await agentRun('bcryptjs', dir, { seed: 1, runs: 1, log: () => {} }), false);
  server.close();
});
