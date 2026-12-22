import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import ts from 'typescript';

export interface Call { where: string; code: string }
export interface Slice { package: string; names: string[]; calls: Call[] }

const SKIP = new Set(['node_modules', 'dist', 'build', 'coverage', '.git']);
function* sources(dir: string): Generator<string> {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(e.name)) continue;
    const p = join(dir, e.name);
    if (e.isDirectory()) yield* sources(p);
    else if (/\.[cm]?[jt]sx?$/.test(e.name) && !/\.d\.ts$/.test(e.name)) yield p;
  }
}

/** Which parts of each package the project really calls, read from its syntax tree. */
export function slices(dir: string, packages: string[]): Map<string, Slice> {
  const wanted = new Set(packages);
  const found = new Map<string, Slice>(packages.map((p) => [p, { package: p, names: [], calls: [] }]));
  const owner = (spec: string) => (spec.startsWith('@') ? spec.split('/').slice(0, 2).join('/') : spec.split('/')[0]);

  for (const file of sources(dir)) {
    const sf = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true);
    const local = new Map<string, { pkg: string; name: string }>();
    const bind = (id: string, pkg: string, name: string) => {
      local.set(id, { pkg, name });
      const s = found.get(pkg)!;
      if (name !== '*' && !s.names.includes(name)) s.names.push(name);
    };
    const visit = (n: ts.Node): void => {
      if (ts.isImportDeclaration(n) && ts.isStringLiteral(n.moduleSpecifier)) {
        const pkg = owner(n.moduleSpecifier.text);
        const c = n.importClause;
        if (wanted.has(pkg) && c && !c.isTypeOnly) {
          if (c.name) bind(c.name.text, pkg, 'default');
          if (c.namedBindings && ts.isNamespaceImport(c.namedBindings)) bind(c.namedBindings.name.text, pkg, '*');
          if (c.namedBindings && ts.isNamedImports(c.namedBindings))
            for (const e of c.namedBindings.elements) bind(e.name.text, pkg, (e.propertyName ?? e.name).text);
        }
      }
      if (ts.isVariableDeclaration(n) && n.initializer && ts.isCallExpression(n.initializer)
        && n.initializer.expression.getText() === 'require' && ts.isStringLiteral(n.initializer.arguments[0])) {
        const pkg = owner(n.initializer.arguments[0].text);
        if (wanted.has(pkg)) {
          if (ts.isIdentifier(n.name)) bind(n.name.text, pkg, 'default');
          else for (const e of n.name.elements) if (ts.isBindingElement(e)) bind(e.name.getText(), pkg, (e.propertyName ?? e.name).getText());
        }
      }
      if (ts.isCallExpression(n)) {
        const head = ts.isPropertyAccessExpression(n.expression) ? n.expression.expression.getText() : n.expression.getText();
        const hit = local.get(head);
        if (hit) {
          const s = found.get(hit.pkg)!;
          if (ts.isPropertyAccessExpression(n.expression)) {
            const m = n.expression.name.text;
            if (!s.names.includes(m)) s.names.push(m);
          }
          const line = sf.getLineAndCharacterOfPosition(n.getStart()).line + 1;
          s.calls.push({ where: `${relative(dir, file)}:${line}`, code: n.getText().replace(/\s+/g, ' ').slice(0, 160) });
        }
      }
      ts.forEachChild(n, visit);
    };
    visit(sf);
  }
  return found;
}
