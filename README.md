# Evict

**Fewer strangers in your code.** Evict finds the npm packages you barely use, has AI agents write small replacements, then tries to prove those replacements wrong before you merge.

![An apartment building with 29 lit windows. Sixteen people leave, the building shrinks, and 13 remain](gallery/evict.gif)

## The problem

Every package you install can be updated by the people who publish it, and so can everything it installs. One stolen npm login is enough to put bad code in your next update. Most projects use only one or two functions from many of these packages.

Evict counts those people from your lockfile. We ran it on some well-known open-source apps:

| App | Packages | People who can publish into it |
| --- | ---: | ---: |
| Homebridge | 51 | 84 |
| MagicMirror | 227 | 145 |
| audiobookshelf | 273 | 175 |
| Uptime Kuma | 612 | 365 |
| Wekan | 677 | 409 |
| Jitsi Meet | 1,348 | 712 |

Counted on 22 December 2026, without development tools. Nobody in these projects did anything wrong. This is what an ordinary install looks like.

## Try it

You need Node 22.18 or later.

```sh
git clone https://github.com/Ansh-Goyal01/Evict
cd Evict && npm install
npm run evict -- scan ../your-app
```

Counting needs no key and changes nothing in your project.

To let the agents work on one package, use any service that speaks the OpenAI chat format:

```sh
export EVICT_API_KEY=... EVICT_MODEL=... EVICT_BASE_URL=...
npm run evict -- run ms ../your-app
```

The result lands in `your-app/.evict/ms/`: the replacement, the attacks, every rejected draft, and text for a pull request. Evict does not edit your code or open the pull request for you.

## How it works

1. **Mapper** reads your lockfile and your source. It finds who can publish each package, and every call you make to it.
2. **Breaker**, an AI agent, writes a contract: the exact use, random inputs like yours, and attacks meant to expose a careless rewrite.
3. **Builder**, an AI agent, writes the smallest replacement for that use.
4. **The Judge** runs both versions on every attack and on 100,000 random inputs. It is plain code with no AI in it. The first difference rejects the draft, is cut down to the smallest input that shows it, and goes back to Builder. After five rejected drafts the package stays.

Replacements run in a separate Node process that cannot write files or start programs. On Linux it also has no network where the system allows it. The report says which protections were active. It can still read files, so run it in a container if you do not trust the package you are removing.

## Results

`examples/invoicer` is a small sample app we wrote. `npm run gate` replays all of this and writes [`evidence/run.json`](evidence/run.json).

| | Before | After |
| --- | ---: | ---: |
| Packages | 20 | 12 |
| People who can publish into it | 29 | 13 |
| App tests passing | 7 of 7 | 7 of 7 |

- `ms`, `semver` and `micromatch` were replaced by 46 lines. Each matched the original on 100,000 random inputs.
- `slugify` and `wrap-ansi` were kept, because matching them means copying large character tables. `bcryptjs` was refused.
- **All five first drafts passed the app's own tests, and all five were wrong.** The Judge rejected every one.
- We then planted ten bugs in the accepted code. **The Judge caught nine. The app's own tests caught one.** The bug the Judge missed needs a rare line-separator character in a file name, which no attack or random input contained.

## Limits

- This is evidence, not proof. No mismatch in 100,000 random inputs means the mismatch rate for similar inputs is probably below 0.003% (95% confidence). It says nothing about inputs nobody thought of.
- Packages whose names suggest security work, such as encryption, passwords, logins and sessions, are refused. That check goes by name, so use your own judgement too.
- You stop getting updates to a package you remove, including fixes.
- For the results above, Claude played both Builder and Breaker in a coding session. The automated loop in `src/agents` is tested against a stand-in model server, not yet measured with a live model.
- The same author wrote the attacks and the planted bugs. Treat that test as a check of the Judge, not a benchmark.
- Evict reads `package-lock.json` from npm 7 or later. It does not read Yarn or pnpm lockfiles yet.

## In CI

```yaml
- uses: Ansh-Goyal01/Evict@main
  with:
    max-strangers: 200   # optional: fail above this number
```

## The code

| Folder | What is in it |
| --- | --- |
| `src/mapper` | Lockfile graph, npm publishers, calls found with the TypeScript compiler |
| `src/judge` | Comparison, shrinking, seeded random inputs, sandbox |
| `src/agents` | Builder and Breaker, with no SDK |
| `cases` | Contracts, every draft in order, accepted replacements, planted bugs |
| `site`, `docs` | The demo site and its built copy |

Evict itself has one runtime dependency, TypeScript. The demo site also uses three.js for its city, bundled at build time.

```sh
npm install --prefix examples/invoicer   # once, before the tests and the replay
npm test          # unit tests, sandbox tests, and the agent loop
npm run gate      # replay every result
npm run site      # rebuild the demo site from evidence/
```

Built for ForgeHacks December 2026. MIT licence. The fonts in `site/fonts` are under the SIL Open Font License.
