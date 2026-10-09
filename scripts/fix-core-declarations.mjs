import { readdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const typesRoot = path.join(repoRoot, "packages/board-core/dist/types");

async function collectDeclarations(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await collectDeclarations(fullPath));
    else if (entry.isFile() && entry.name.endsWith(".d.ts")) files.push(fullPath);
  }
  return files;
}

function resolveDeclarationPath(basePath) {
  const withoutSourceExtension = basePath.replace(/\.(?:[cm]?js|tsx?)$/, "");
  const candidates = [`${withoutSourceExtension}.d.ts`, path.join(withoutSourceExtension, "index.d.ts")];
  return candidates.find((candidate) => candidate.startsWith(typesRoot));
}

const declarationFiles = await collectDeclarations(typesRoot);
for (const filePath of declarationFiles) {
  const original = await readFile(filePath, "utf8");
  const updated = original.replace(/(["'])(@\/[^"']+|\.\.?(?:\/[^"']+)*)\1/g, (match, quote, specifier) => {
    let targetPath;
    if (specifier.startsWith("@/")) {
      targetPath = resolveDeclarationPath(path.resolve(typesRoot, specifier.slice(2)));
    } else {
      targetPath = resolveDeclarationPath(path.resolve(path.dirname(filePath), specifier));
    }
    if (!targetPath) return match;

    let relativePath = path.relative(path.dirname(filePath), targetPath).split(path.sep).join("/");
    if (!relativePath.startsWith(".")) relativePath = `./${relativePath}`;
    relativePath = relativePath.replace(/\.d\.ts$/, ".js");
    return `${quote}${relativePath}${quote}`;
  });
  if (updated !== original) await writeFile(filePath, updated);
}

const fileSet = new Set(declarationFiles);
const reachable = new Set();
const pending = [path.join(typesRoot, "lib.core.d.ts")];
while (pending.length) {
  const filePath = pending.pop();
  if (reachable.has(filePath)) continue;
  if (!fileSet.has(filePath)) throw new Error(`Missing core declaration: ${filePath}`);
  reachable.add(filePath);

  const contents = await readFile(filePath, "utf8");
  const specifiers = [...contents.matchAll(/(?:from\s*|import\s*)["']([^"']+)["']/g)].map((match) => match[1]);
  for (const specifier of specifiers) {
    if (!specifier.startsWith(".")) continue;
    const target = resolveDeclarationPath(path.resolve(path.dirname(filePath), specifier));
    if (!target) throw new Error(`Unresolved declaration import ${specifier} in ${filePath}`);
    pending.push(target);
  }
}

for (const filePath of declarationFiles) {
  if (!reachable.has(filePath)) await rm(filePath);
}
