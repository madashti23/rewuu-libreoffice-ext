#!/usr/bin/env node
// Build dist/rewuu-feedback-forms-1.0.0.oxt from the source files in the repo root.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const NAME = 'rewuu-feedback-forms';
const VERSION = '1.0.0';
const OXT = `${NAME}-${VERSION}.oxt`;
const DIST = path.join(ROOT, 'dist');

const PACKAGE_FILES = [
  'description.xml',
  'Addons.xcu',
  'icon.png',
  'icon-42.png',
  'LICENSE',
  'META-INF/manifest.xml',
  'description/desc_en.txt',
  'python/rewuu_feedback.py',
];

const stage = fs.mkdtempSync(path.join(os.tmpdir(), 'rewuu-lo-'));
try {
  for (const rel of PACKAGE_FILES) {
    const src = path.join(ROOT, rel);
    if (!fs.existsSync(src)) throw new Error(`missing source file: ${rel}`);
    const dst = path.join(stage, rel);
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    fs.copyFileSync(src, dst);
  }
  fs.mkdirSync(DIST, { recursive: true });
  const out = path.join(DIST, OXT);
  if (fs.existsSync(out)) fs.rmSync(out);
  // -X: no extra file attributes; deterministic, unix paths.
  execFileSync('zip', ['-X', '-q', '-r', out, ...PACKAGE_FILES], { cwd: stage });
  const sha = crypto.createHash('sha256').update(fs.readFileSync(out)).digest('hex');
  fs.writeFileSync(path.join(DIST, `${OXT}.sha256`), `${sha}  ${OXT}\n`);
  console.log(`built dist/${OXT} (${fs.statSync(out).size} bytes)`);
  console.log(`sha256 ${sha}`);
} finally {
  fs.rmSync(stage, { recursive: true, force: true });
}
