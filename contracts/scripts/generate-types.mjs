import { compileFromFile } from "json-schema-to-typescript";
import { readdir, readFile, writeFile, stat } from "node:fs/promises";
import { join, dirname, relative } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const SCHEMAS_DIR = join(__dirname, "..", "schemas");
const TYPES_DIR = join(__dirname, "..", "types");

/** Read all .json schema files from schemas/ */
async function listSchemas() {
  const entries = await readdir(SCHEMAS_DIR);
  return entries.filter((e) => e.endsWith(".json")).sort();
}

/** Generate TS for a single schema file */
async function compile(schemaFile) {
  const schemaPath = join(SCHEMAS_DIR, schemaFile);
  return compileFromFile(schemaPath, {
    cwd: SCHEMAS_DIR,
    bannerComment:
      "// Generado desde contracts/schemas. No editar a mano.",
    additionalProperties: false,
  });
}

/** Ensure a directory exists */
async function ensureDir(dir) {
  try {
    await stat(dir);
  } catch {
    await readdir(SCHEMAS_DIR); // trigger the real mkdir below
  }
  // Node 18+ recursive mkdir
  const { mkdir } = await import("node:fs/promises");
  await mkdir(dir, { recursive: true });
}

/** Write a file only if content differs */
async function writeIfChanged(path, content) {
  try {
    const existing = await readFile(path, "utf-8");
    if (existing === content) return false; // no change
  } catch {
    // file doesn't exist yet
  }
  await writeFile(path, content, "utf-8");
  return true;
}

/** Build index.d.ts re-exports */
function buildIndex(schemas) {
  const lines = [
    "// Generado desde contracts/schemas. No editar a mano.",
    "",
  ];
  for (const name of schemas) {
    const base = name.replace(".json", "");
    lines.push(`export * from "./${base}";`);
  }
  lines.push("");
  return lines.join("\n");
}

/** Check mode: compare generated content with disk, exit 1 if different */
async function checkMode(schemas) {
  let outdated = [];
  for (const schemaFile of schemas) {
    const base = schemaFile.replace(".json", "");
    const typePath = join(TYPES_DIR, `${base}.d.ts`);
    const generated = await compile(schemaFile);
    try {
      const existing = await readFile(typePath, "utf-8");
      if (existing !== generated) {
        outdated.push(`${base}.d.ts`);
      }
    } catch {
      outdated.push(`${base}.d.ts`);
    }
  }
  // Check index.d.ts
  const indexPath = join(TYPES_DIR, "index.d.ts");
  const expectedIndex = buildIndex(schemas);
  try {
    const existingIndex = await readFile(indexPath, "utf-8");
    if (existingIndex !== expectedIndex) {
      outdated.push("index.d.ts");
    }
  } catch {
    outdated.push("index.d.ts");
  }
  // Also check for stale files not in schemas anymore
  const diskFiles = await readdir(TYPES_DIR);
  for (const f of diskFiles) {
    if (f.endsWith(".d.ts") && !schemas.some((s) => s.replace(".json", "") === f.replace(".d.ts", ""))) {
      if (f !== "index.d.ts") {
        outdated.push(f);
      }
    }
  }
  if (outdated.length > 0) {
    console.error("Tipos desactualizados:");
    for (const f of outdated) console.error(`  - ${f}`);
    process.exitCode = 1;
  }
}

/** Generate and write all types */
async function generateMode(schemas) {
  await ensureDir(TYPES_DIR);
  let anyChanged = false;
  for (const schemaFile of schemas) {
    const base = schemaFile.replace(".json", "");
    const typePath = join(TYPES_DIR, `${base}.d.ts`);
    const generated = await compile(schemaFile);
    const changed = await writeIfChanged(typePath, generated);
    if (changed) {
      console.log(`  ✏️  ${base}.d.ts`);
      anyChanged = true;
    }
  }
  const indexPath = join(TYPES_DIR, "index.d.ts");
  const expectedIndex = buildIndex(schemas);
  const indexChanged = await writeIfChanged(indexPath, expectedIndex);
  if (indexChanged) {
    console.log("  ✏️  index.d.ts");
    anyChanged = true;
  }
  if (!anyChanged) {
    console.log("  (todo al día)");
  }
}

async function main() {
  const schemas = await listSchemas();
  const check = process.argv.includes("--check");
  if (check) {
    console.log("Modo check: comparando tipos generados con disco…");
    await checkMode(schemas);
  } else {
    console.log("Generando tipos TypeScript…");
    await generateMode(schemas);
    console.log("Listo.");
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(2);
});
