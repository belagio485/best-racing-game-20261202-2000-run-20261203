// Cinder Loop GP hand-in: copy game/ and screenshots/ to the output directory
// and write dossier.json with the kit library, byte for byte as it produces it.
import { cpSync, mkdirSync, writeFileSync, existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const here = resolve(fileURLToPath(new URL(".", import.meta.url)));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ? resolve(process.env.MAKEFUN_OUTPUT_DIR) : "/output";

mkdirSync(outDir, { recursive: true });

const gameSrc = join(here, "game");
const shotsSrc = join(here, "screenshots");
if (!existsSync(gameSrc)) throw new Error("game/ is missing beside main.ts");
if (!existsSync(shotsSrc)) throw new Error("screenshots/ is missing beside main.ts");

cpSync(gameSrc, join(outDir, "game"), { recursive: true });
cpSync(shotsSrc, join(outDir, "screenshots"), { recursive: true });

const dossierBytes = buildDossier(here, { text_max_bytes: 163840 });
writeFileSync(join(outDir, "dossier.json"), dossierBytes);
console.log("wrote game/, screenshots/ and dossier.json to " + outDir);
