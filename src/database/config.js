import sqlite3 from "sqlite3";
import { open } from "sqlite";

const DATABASE_URL = process.env.DATABASE_URL || "./database.sqlite";

let db = null;

export const getDatabase = async () => {
  if (!db) {
    db = await open({
      filename: DATABASE_URL,
      driver: sqlite3.Database,
    });
  }
  return db;
};

export const initializeDatabase = async () => {
  const database = await getDatabase();

  // Create tables for class booking system
  await database.exec(`
    CREATE TABLE IF NOT EXISTS classes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      instructor TEXT,
      capacity INTEGER DEFAULT 0,
      current_bookings INTEGER DEFAULT 0,
      start_time DATETIME,
      end_time DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await database.exec(`
    CREATE TABLE IF NOT EXISTS bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      class_id INTEGER,
      user_name TEXT NOT NULL,
      user_email TEXT NOT NULL,
      booking_date DATETIME DEFAULT CURRENT_TIMESTAMP,
      status TEXT DEFAULT 'active',
      FOREIGN KEY (class_id) REFERENCES classes (id)
    )
  `);

  console.log("Database initialized successfully");
};

export default { getDatabase, initializeDatabase };
