import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

function walk(dir) {
  return readdirSync(dir).flatMap((f) => { const p = join(dir, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
}
test("le noyau ne dÃ©pend ni des packs, ni des apps, ni de modules Node", () => {
  for (const f of walk("core").filter((x) => x.endsWith(".js"))) {
    const src = readFileSync(f, "utf8");
    const imports = [...src.matchAll(/import[^;]*from\s+["']([^"']+)["']/g)].map((m) => m[1]);
    for (const i of imports) {
      assert.ok(i.startsWith("./") || i.startsWith("../"), `${f} importe un module externe: ${i}`);
      assert.ok(!/packs|apps|collectors/.test(i), `${f} dÃ©pend d'une couche extÃ©rieure: ${i}`);
    }
  }
});
