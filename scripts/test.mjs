#!/usr/bin/env node
// Dependency-free validation of dist/rewuu-feedback-forms-1.0.0.oxt:
// zip structure, XML well-formedness, description/manifest/Addons links, Python syntax, wording.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OXT = 'rewuu-feedback-forms-1.0.0.oxt';
const OXT_PATH = path.join(ROOT, 'dist', OXT);

let failures = 0;
function ok(cond, msg) {
  if (cond) console.log(`  ok   ${msg}`);
  else { console.log(`  FAIL ${msg}`); failures++; }
}

// --- 1. zip structure -------------------------------------------------------
ok(fs.existsSync(OXT_PATH), `dist/${OXT} exists`);
const listing = execFileSync('unzip', ['-Z1', OXT_PATH], { encoding: 'utf8' })
  .split('\n').map(s => s.trim()).filter(Boolean);
const expected = [
  'description.xml', 'Addons.xcu', 'icon.png', 'icon-42.png', 'LICENSE',
  'META-INF/manifest.xml', 'description/desc_en.txt', 'python/rewuu_feedback.py',
];
for (const rel of expected) ok(listing.includes(rel), `oxt contains ${rel}`);
ok(!listing.some(p => p.startsWith('/') || p.includes('..')), 'no absolute or parent paths in zip');
ok(new Set(listing).size === listing.length, 'no duplicate zip entries');
const dirs = listing.filter(p => p.endsWith('/'));
ok(dirs.every(d => d === 'META-INF/' || d === 'description/' || d === 'python/' || d === 'META-INF/' ),
   `zip dirs are only expected: ${dirs.join(', ')}`);
console.log(`  info entries: ${listing.length} -> ${listing.join(', ')}`);

// extract for content checks
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rewuu-lo-test-'));
execFileSync('unzip', ['-q', '-o', OXT_PATH, '-d', tmp]);
const read = rel => fs.readFileSync(path.join(tmp, rel), 'utf8');

// --- 2. XML well-formedness -------------------------------------------------
for (const rel of ['description.xml', 'META-INF/manifest.xml', 'Addons.xcu']) {
  try {
    execFileSync('xmllint', ['--noout', path.join(tmp, rel)], { stdio: 'pipe' });
    ok(true, `${rel} is well-formed XML`);
  } catch (e) {
    ok(false, `${rel} is well-formed XML (${String(e.stderr || e).slice(0, 200)})`);
  }
}

// --- 3. description.xml -----------------------------------------------------
const desc = read('description.xml');
ok(/<identifier\s+value="com\.rewuu\.feedbackforms"\s*\/>/.test(desc), 'identifier = com.rewuu.feedbackforms');
ok(/<version\s+value="1\.0\.0"\s*\/>/.test(desc), 'version = 1.0.0');
ok(/<name\s+lang="en(-US)?"\s*>\s*Rewuu Feedback Forms\s*<\/name>/.test(desc), 'display-name = Rewuu Feedback Forms');
ok(desc.includes('icon.png'), 'description.xml references icon.png');
ok(desc.includes('LICENSE'), 'description.xml references LICENSE');

// --- 4. manifest ------------------------------------------------------------
const man = read('META-INF/manifest.xml');
ok(man.includes('manifest:full-path="python/"'), 'manifest declares python/ script dir');
ok(man.includes('application/vnd.sun.star.framework-script'), 'python/ is framework-script media type');
ok(man.includes('manifest:full-path="Addons.xcu"'), 'manifest declares Addons.xcu');

// --- 5. Addons.xcu script URLs resolve to exported functions ----------------
const addons = read('Addons.xcu');
const urls = [...addons.matchAll(/vnd\.sun\.star\.script:([^<]+)</g)].map(m => m[1].replace(/&amp;/g, '&'));
ok(urls.length === 4, `Addons.xcu has 4 script URLs (found ${urls.length})`);
const py = read('python/rewuu_feedback.py');
const exported = (py.match(/g_exportedScripts\s*=\s*\(([^)]*)\)/)?.[1] || '');
for (const u of urls) {
  const m = u.match(/^rewuu-feedback-forms-1\.0\.0\.oxt\|python\|rewuu_feedback\.py\$([A-Za-z_][A-Za-z0-9_]*)\?language=Python&location=user:uno_packages$/);
  ok(Boolean(m), `script URL targets this package: ${u.slice(0, 70)}…`);
  if (m) {
    const fn = m[1];
    ok(new RegExp(`def\\s+${fn}\\s*\\(`).test(py), `function ${fn} defined in python/rewuu_feedback.py`);
    ok(exported.includes(fn), `function ${fn} in g_exportedScripts`);
  }
}
ok(py.includes('https://rewuu.com/f/rewuu-feedback-forms'), 'script contains the Rewuu feedback form link');
ok(py.includes('https://rewuu.com'), 'script contains the Rewuu homepage');

// --- 6. Python syntax -------------------------------------------------------
try {
  execFileSync('python3', ['-m', 'py_compile', path.join(tmp, 'python/rewuu_feedback.py')], { stdio: 'pipe' });
  ok(true, 'python/rewuu_feedback.py compiles');
} catch (e) {
  ok(false, `python/rewuu_feedback.py compiles (${String(e.stderr || e).slice(0, 200)})`);
}

// --- 7. icon + license ------------------------------------------------------
const png = fs.readFileSync(path.join(tmp, 'icon.png'));
ok(png.subarray(0, 8).toString('hex') === '89504e470d0a1a0a', 'icon.png is a PNG');
const w = png.readUInt32BE(16), h = png.readUInt32BE(20);
ok(w === 64 && h === 64, `icon.png is 64x64 (got ${w}x${h})`);
const lic = read('LICENSE');
ok(/MIT License/.test(lic) && /Rewuu/.test(lic), 'LICENSE is MIT © Rewuu');

// --- 8. wording scan --------------------------------------------------------
const scanFiles = ['description.xml', 'description/desc_en.txt', 'Addons.xcu', 'python/rewuu_feedback.py', 'README.md'];
const banned = [
  /\binterview(s|ed|ing)?\b/i, /AI survey generator/i, /\bCSAT\b/i, /\bNPS\b/i,
  /\bratings?\b/i, /feedback analytics/i, /\bSEO\b/i, /\bbacklinks?\b/i, /\bdofollow\b/i,
  /\bnofollow\b/i, /link building/i, /\btraffic\b/i, /\brankings?\b/i,
  /Typeform|SurveyMonkey|Qualtrics|Jotform|Google Forms/i,
  /\bLLM\b/i, /\bGPT\b/i, /\bOpenAI\b/i,
];
let hits = 0;
for (const rel of scanFiles) {
  const txt = rel === 'README.md' ? fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8') : read(rel);
  for (const re of banned) {
    const m = txt.match(re);
    if (m) { hits++; console.log(`  FAIL banned term /${re.source}/ in ${rel}: "${m[0]}"`); }
  }
}
ok(hits === 0, `wording scan clean across ${scanFiles.length} files (${banned.length} patterns)`);

fs.rmSync(tmp, { recursive: true, force: true });
console.log(failures === 0 ? '\nPASS — all checks green' : `\nFAIL — ${failures} check(s) failed`);
process.exit(failures === 0 ? 0 : 1);
