// Writes deploy/lidrah-database.sql for importing with phpMyAdmin on the live server:
// table structure plus the catalogue and content. Accounts, orders and subscribers are left out.
//
//   node scripts/export-database.js
//   MYSQLDUMP="C:/xampp/mysql/bin/mysqldump.exe" node scripts/export-database.js   (if not found)
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
require('@next/env').loadEnvConfig(process.cwd(), true);
const { databaseConfig } = require('../lib/db-adapter.cjs');

const root = path.join(__dirname, '..');
const migrations = path.join(root, 'prisma/migrations');
// every migration in order: the first creates the tables, later ones add to them
const schema = fs.readdirSync(migrations, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name)
  .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
  .map((d) => fs.readFileSync(path.join(migrations, d, 'migration.sql'), 'utf8'))
  .join('\n');
// real table names: MySQL on Windows reports them in lower case, but Linux servers are case-sensitive
const tables = [...schema.matchAll(/CREATE TABLE `([^`]+)`/g)].map((m) => m[1]);
const PRIVATE = ['User', 'Order', 'OrderItem', 'Subscriber'];

const db = databaseConfig();
const tool = process.env.MYSQLDUMP || (fs.existsSync('C:/xampp/mysql/bin/mysqldump.exe') ? 'C:/xampp/mysql/bin/mysqldump.exe' : 'mysqldump');
const data = execFileSync(tool, [
  `--host=${db.host}`, `--port=${db.port}`, `--user=${db.user}`, '--default-character-set=utf8mb4',
  '--no-create-info', '--skip-comments', '--skip-add-locks', '--skip-triggers',
  ...PRIVATE.flatMap((t) => [`--ignore-table=${db.database}.${t}`]),
  db.database,
], { env: { ...process.env, MYSQL_PWD: db.password }, maxBuffer: 256 * 1024 * 1024 }).toString('utf8');

const proper = new Map(tables.map((t) => [t.toLowerCase(), t]));
const fixed = data.replace(/^(INSERT INTO |\/\*!\d+ ALTER TABLE )`([^`]+)`/gm, (all, start, name) => `${start}\`${proper.get(name.toLowerCase()) || name}\``);

const out = path.join(root, 'deploy');
fs.mkdirSync(out, { recursive: true });
// --replace writes a file that clears the Lidrah tables first (both spellings, so tables that were
// imported earlier with lower-case names go too)
const replace = process.argv.includes('--replace');
const file = replace ? 'lidrah-database-replace.sql' : 'lidrah-database.sql';
const drops = tables
  .flatMap((t) => [...new Set([t, t.toLowerCase()])])
  .map((t) => 'DROP TABLE IF EXISTS `' + t + '`;')
  .join('\n');
const header = replace
  ? '-- Lidrah: WARNING, this DELETES all Lidrah tables, including accounts and orders, then recreates them.\n' +
    '-- Back up first. Import only into the Lidrah database.\n\nSET FOREIGN_KEY_CHECKS = 0;\n' + drops + '\n'
  : '-- Lidrah: import once into an EMPTY database. Structure first, then catalogue and content.\n';
const footer = replace ? '\nSET FOREIGN_KEY_CHECKS = 1;\n' : '';
fs.writeFileSync(path.join(out, file), `${header}\n${schema}\n${fixed}${footer}`);

const uploads = path.join(root, 'public/uploads');
if (fs.existsSync(uploads)) fs.cpSync(uploads, path.join(out, 'uploads'), { recursive: true });
console.log(`Wrote deploy/${file}${fs.existsSync(uploads) ? ' and copied uploaded photos to deploy/uploads' : ''}`);
