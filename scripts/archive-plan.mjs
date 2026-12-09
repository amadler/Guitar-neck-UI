/**
 * archive-plan.mjs — Cross-platform plan archiver for Windows cmd.exe
 *
 * Usage: node scripts/archive-plan.mjs <plan-file-path>
 *
 * Adds a plan file to an existing archive (if < 30 days old) or creates a new one.
 * Uses Node.js + adm-zip — works on Windows without tar/powershell/curl.
 *
 * Examples:
 *   node scripts/archive-plan.mjs plans/foo.md
 *   npm run archive:plan -- plans/foo.md
 */

import { readFileSync, existsSync, readdirSync } from 'fs';
import AdmZip from 'adm-zip';

const PLAN_DIR = 'plans';
const ARCHIVE_PREFIX = 'archived-plans_';

// --- Helpers ---

function todayStr() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function daysSince(dateStr) {
  const then = new Date(dateStr + 'T00:00:00Z');
  const now = new Date();
  const diff = now.getTime() - then.getTime();
  return Math.floor(diff / (1000 * 60 * 60 * 24));
}

function findExistingArchives() {
  const files = readdirSync('.');
  return files
    .filter(f => f.startsWith(ARCHIVE_PREFIX) && f.endsWith('.zip'))
    .sort()
    .reverse(); // newest first
}

function archiveNameFromDate(dateStr) {
  return `${ARCHIVE_PREFIX}${dateStr}.zip`;
}

function extractDateFromName(name) {
  // archived-plans_YYYY-MM-DD.zip
  const match = name.match(/archived-plans_(\d{4}-\d{2}-\d{2})\.zip/);
  return match ? match[1] : null;
}

// --- Main ---

async function main() {
  const args = process.argv.slice(2);

  if (args.length < 1) {
    console.error('Usage: node scripts/archive-plan.mjs <plan-file-path>');
    process.exit(1);
  }

  const planPath = args[0];

  // Validate plan file exists
  if (!existsSync(planPath)) {
    console.error(`❌ Plan file not found: ${planPath}`);
    process.exit(1);
  }

  if (!planPath.startsWith(PLAN_DIR + '/') && !planPath.startsWith(PLAN_DIR + '\\')) {
    console.error(`❌ Plan file must be in ${PLAN_DIR}/ directory`);
    process.exit(1);
  }

  // Determine which archive to use
  const existing = findExistingArchives();
  let targetArchive = null;

  if (existing.length > 0) {
    const newest = existing[0];
    const dateStr = extractDateFromName(newest);
    if (dateStr && daysSince(dateStr) < 30) {
      targetArchive = newest;
      console.log(`📦 Reusing existing archive: ${targetArchive} (${daysSince(dateStr)} days old)`);
    }
  }

  if (!targetArchive) {
    const dateStr = todayStr();
    targetArchive = archiveNameFromDate(dateStr);
    console.log(`📦 Creating new archive: ${targetArchive}`);
  }

  // Read plan file content
  const planContent = readFileSync(planPath);
  const entryName = planPath.replace(/\\/g, '/'); // Normalize to forward slashes

  // Add to archive
  const zip = new AdmZip();

  // If reusing existing archive, copy all existing entries first
  if (existsSync(targetArchive)) {
    const existingZip = new AdmZip(targetArchive);
    const entries = existingZip.getEntries();
    for (const entry of entries) {
      if (!entry.isDirectory) {
        zip.addFile(entry.entryName, entry.getData());
      }
    }
  }

  // Check if plan already exists in archive
  const existingEntry = zip.getEntry(entryName);
  if (existingEntry) {
    console.error(`❌ Plan already exists in archive: ${entryName}`);
    process.exit(1);
  }

  // Add the new plan file
  zip.addFile(entryName, planContent);
  console.log(`  ➕ Added: ${entryName}`);

  // Write archive
  zip.writeZip(targetArchive);
  console.log(`  ✅ Archive written: ${targetArchive}`);

  // Verify: read back and list entries
  const verifyZip = new AdmZip(targetArchive);
  const verifyEntries = verifyZip.getEntries();
  const entryNames = verifyEntries
    .filter(e => !e.isDirectory)
    .map(e => `    • ${e.entryName} (${e.header.size} bytes)`);

  console.log(`  📋 Archive contents (${verifyEntries.length} entries):`);
  for (const line of entryNames) {
    console.log(line);
  }

  // Confirm our plan is in the archive
  const verified = verifyZip.getEntry(entryName);
  if (!verified) {
    console.error(`❌ Verification failed: ${entryName} not found in ${targetArchive}`);
    process.exit(1);
  }

  console.log(`  ✅ Verified: ${entryName} is in archive`);

  // Output machine-parseable result
  console.log(`\nRESULT=success`);
  console.log(`ARCHIVE=${targetArchive}`);
  console.log(`ENTRY=${entryName}`);
}

main().catch(err => {
  console.error(`❌ Error: ${err.message}`);
  process.exit(1);
});