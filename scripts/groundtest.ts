import { selfTest } from "../src/lib/ground/verify";

const results = selfTest();
let passed = 0;
for (const r of results) {
  const icon = r.pass ? "✓" : "✗";
  console.log(`${icon} ${r.name}: ${r.pass ? "PASS" : "FAIL"} — ${r.detail}`);
  if (r.pass) passed++;
}
console.log(`\n${passed}/${results.length} passing`);
if (passed !== results.length) process.exit(1);
