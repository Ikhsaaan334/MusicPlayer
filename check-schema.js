import { drizzle } from 'drizzle-orm/better-sqlite3';
import Database from 'better-sqlite3';
import { tracks } from './lib/db/schema';

const sqlite = new Database('data/schale.sqlite');
const db = drizzle(sqlite);

// Get the table info
const tableInfo = db.prepare(`PRAGMA table_info(tables)`).all();
console.log('Tables:', tableInfo);

// Get the columns of the tracks table
const columns = db.prepare(`PRAGMA table_info(tracks)`).all();
console.log('Columns in tracks:', columns);