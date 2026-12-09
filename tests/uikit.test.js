const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

function collectExportedForgeReactNames() {
  const root = path.join(__dirname, '..', 'node_modules', '@forge', 'react', 'out');
  const dtsFiles = [
    path.join(root, 'index.d.ts'),
    path.join(root, 'components', 'index.d.ts'),
    path.join(root, 'components', 'ui-kit-components.d.ts')
  ];

  const exported = new Set();
  for (const file of dtsFiles) {
    const content = fs.readFileSync(file, 'utf8');
    const declMatches = content.matchAll(/export\s+declare\s+const\s+([A-Za-z0-9_]+)/g);
    for (const m of declMatches) exported.add(m[1]);
    const namedMatches = content.matchAll(/export\s*\{([^}]+)\}/g);
    for (const m of namedMatches) {
      for (const part of m[1].split(',')) {
        const alias = part.trim().split(/\s+as\s+/).pop().trim();
        if (alias) exported.add(alias);
      }
    }
  }
  return exported;
}

function extractForgeReactImports(jsxPath) {
  const src = fs.readFileSync(jsxPath, 'utf8');
  const match = src.match(/import\s+[A-Za-z0-9_]+\s*,\s*\{([^}]+)\}\s*from\s*['"]@forge\/react['"]/);
  if (!match) return [];
  return match[1]
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

test('all @forge/react named imports in frontend JSX files exist in @forge/react definitions', () => {
  const validExports = collectExportedForgeReactNames();
  const frontendFiles = [
    path.join(__dirname, '..', 'src', 'frontend', 'issue-panel.jsx'),
    path.join(__dirname, '..', 'src', 'frontend', 'project-page.jsx')
  ];

  for (const file of frontendFiles) {
    const imports = extractForgeReactImports(file);
    assert.ok(imports.length > 0, `Expected @forge/react imports in ${path.basename(file)}`);
    for (const symbol of imports) {
      assert.equal(
        validExports.has(symbol),
        true,
        `Invalid @forge/react import "${symbol}" in ${path.basename(file)}`
      );
    }
  }
});
