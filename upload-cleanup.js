// Moves unused files from public/uploads to .uploads-trash (never deletes right away).
//
// A file is "unused" when it is older than GRACE_HOURS and its name does not appear in
// ANY text/JSON column of the database (categories, products, blogs, settings, ...).
// Files stay in the trash for TRASH_DAYS days before they are purged.
// If the database cannot be read, nothing is touched.
//
// Env switches: UPLOAD_CLEANUP=off disables it, UPLOAD_CLEANUP_DRY_RUN=1 only logs.

const fs = require("node:fs/promises");
const path = require("node:path");

const GRACE_HOURS = 24;
const TRASH_DAYS = 30;
const EVERY_HOURS = 6;

const ROOT = process.cwd();
const UPLOAD_DIR = path.join(ROOT, "public", "uploads");
const TRASH_DIR = path.join(ROOT, ".uploads-trash");

function parseDbUrl(raw) {
  const u = new URL(raw);
  return {
    host: u.hostname || "127.0.0.1",
    port: Number(u.port || 3306),
    user: decodeURIComponent(u.username),
    password: decodeURIComponent(u.password),
    database: decodeURIComponent(u.pathname.replace(/^\//, "")),
  };
}

// All database text that mentions "uploads", joined into one string. A file counts as
// used when its full name (plain or URL-encoded) appears anywhere in it.
async function referencedText(conn) {
  const cols = await conn.query(
    `SELECT TABLE_NAME AS t, COLUMN_NAME AS c
       FROM information_schema.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE()
        AND DATA_TYPE IN ('char','varchar','tinytext','text','mediumtext','longtext','json')`
  );
  const parts = [];
  for (const { t, c } of cols) {
    const rows = await conn.query(
      `SELECT \`${c}\` AS v FROM \`${t}\` WHERE \`${c}\` LIKE '%uploads%'`
    );
    for (const row of rows) {
      parts.push(typeof row.v === "string" ? row.v : JSON.stringify(row.v ?? ""));
    }
  }
  return parts.join("\n");
}

function isUsed(corpus, name) {
  return corpus.includes(name) || corpus.includes(encodeURIComponent(name));
}

async function runUploadCleanup(log = console) {
  if (process.env.UPLOAD_CLEANUP === "off") return;
  if (!process.env.DATABASE_URL) return;
  const dry = process.env.UPLOAD_CLEANUP_DRY_RUN === "1";

  let mariadb;
  try {
    mariadb = require("mariadb");
  } catch {
    log.warn("[uploads] mariadb driver not found, cleanup skipped");
    return;
  }

  let corpus;
  let conn;
  try {
    conn = await mariadb.createConnection({
      ...parseDbUrl(process.env.DATABASE_URL),
      connectTimeout: 10000,
    });
    corpus = await referencedText(conn);
  } catch (err) {
    log.warn("[uploads] could not read the database, nothing touched:", err.message);
    return;
  } finally {
    if (conn) await conn.end().catch(() => {});
  }
  // Safety net: if the DB says nothing is used but files exist, something is wrong.
  let files;
  try {
    files = await fs.readdir(UPLOAD_DIR);
  } catch {
    return;
  }
  if (files.length > 5 && !corpus.includes("uploads")) {
    log.warn("[uploads] database references no uploads at all, skipping cleanup");
    return;
  }

  const cutoff = Date.now() - GRACE_HOURS * 3600 * 1000;
  let moved = 0;
  for (const name of files) {
    if (name.startsWith(".") || isUsed(corpus, name)) continue;
    const file = path.join(UPLOAD_DIR, name);
    try {
      const st = await fs.stat(file);
      if (!st.isFile() || st.mtimeMs > cutoff) continue;
      if (dry) {
        log.log(`[uploads] (dry run) would move unused file ${name}`);
      } else {
        await fs.mkdir(TRASH_DIR, { recursive: true });
        await fs.rename(file, path.join(TRASH_DIR, `${Date.now()}-${name}`));
        moved++;
      }
    } catch {
      // ignore this file, try the next
    }
  }

  // Purge the trash after TRASH_DAYS.
  let purged = 0;
  try {
    const old = Date.now() - TRASH_DAYS * 86400 * 1000;
    for (const name of await fs.readdir(TRASH_DIR)) {
      const f = path.join(TRASH_DIR, name);
      const st = await fs.stat(f);
      if (st.isFile() && st.mtimeMs < old && !dry) {
        await fs.unlink(f);
        purged++;
      }
    }
  } catch {
    // no trash folder yet
  }
  log.log(`[uploads] cleanup done: ${moved} moved to trash, ${purged} purged, ${files.length - moved} kept`);
}

function startUploadCleanup(log = console) {
  const run = () => runUploadCleanup(log).catch((e) => log.warn("[uploads] cleanup failed:", e.message));
  setTimeout(run, 2 * 60 * 1000).unref();
  setInterval(run, EVERY_HOURS * 3600 * 1000).unref();
}

module.exports = { runUploadCleanup, startUploadCleanup };
