import { drizzle } from 'drizzle-orm/mysql2/driver';
import mysql from 'mysql2/promise';
import * as schema from './schema';
import { config } from '../config';

let db: ReturnType<typeof drizzle>;

async function initializeDb() {
  if (!db) {
    const connection = await mysql.createConnection(config.database.url);
    db = drizzle(connection, { schema, mode: 'default' });
  }
  return db;
}

export { initializeDb };
export { db };
export default db;
