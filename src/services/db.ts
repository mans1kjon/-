import Database from 'better-sqlite3';
import path from 'path';

const db = new Database('diagnostic.db');

// Initialize tables
db.exec(`
  CREATE TABLE IF NOT EXISTS history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    brand TEXT,
    model TEXT,
    year TEXT,
    engine_type TEXT,
    volume TEXT,
    symptoms TEXT,
    obd_code TEXT,
    system TEXT,
    causes_json TEXT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

export default db;
