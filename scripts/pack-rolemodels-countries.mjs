import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const SRC_DIR = path.join(ROOT, "public", "rolemodels-data", "countries");
const OUT_DIR = path.join(ROOT, "public", "rolemodels-data", "countries-packed");

function countryBucket(slug) {
  const ch = slug[0] || "a";
  if (ch <= "e") return 0;
  if (ch <= "l") return 1;
  if (ch <= "r") return 2;
  return 3;
}

if (!existsSync(SRC_DIR)) {
  console.log("pack-rolemodels-countries: no countries dir, skipping.");
  process.exit(0);
}

rmSync(OUT_DIR, { recursive: true, force: true });
mkdirSync(OUT_DIR, { recursive: true });

// shards[lang][bucket][slug] = entries[]
const shards = new Map();

for (const slug of readdirSync(SRC_DIR).sort()) {
  const cdir = path.join(SRC_DIR, slug);
  let files;
  try {
    files = readdirSync(cdir);
  } catch {
    continue;
  }
  const bucket = countryBucket(slug);
  for (const file of files) {
    if (!file.endsWith(".json")) continue;
    const lang = file.slice(0, -5);
    const key = `${lang}__${bucket}`;
    if (!shards.has(key)) shards.set(key, {});
    const data = JSON.parse(readFileSync(path.join(cdir, file), "utf8"));
    shards.get(key)[slug] = data;
  }
}

for (const [key, obj] of shards) {
  writeFileSync(path.join(OUT_DIR, `${key}.json`), JSON.stringify(obj));
}

console.log(`Packed rolemodels countries into ${shards.size} shard files in public/rolemodels-data/countries-packed/`);
