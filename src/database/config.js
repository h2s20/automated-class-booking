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
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      name TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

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
      user_id INTEGER,
      user_name TEXT NOT NULL,
      user_email TEXT NOT NULL,
      booking_date DATETIME DEFAULT CURRENT_TIMESTAMP,
      status TEXT DEFAULT 'active',
      FOREIGN KEY (class_id) REFERENCES classes (id),
      FOREIGN KEY (user_id) REFERENCES users (id)
    )
  `);

  await database.exec(`
    CREATE TABLE IF NOT EXISTS sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      token TEXT UNIQUE NOT NULL,
      expires_at DATETIME NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users (id)
    )
  `);

  await database.exec(`
    CREATE TABLE IF NOT EXISTS automations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      user_id INTEGER NOT NULL,
      target_class_name TEXT NOT NULL,
      target_class_time TEXT NOT NULL,
      weekday INTEGER NOT NULL CHECK (weekday >= 0 AND weekday <= 6),
      run_time TEXT NOT NULL,
      booking_username TEXT NOT NULL,
      booking_password TEXT NOT NULL,
      is_active BOOLEAN DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users (id)
    )
  `);

  await database.exec(`
    CREATE TABLE IF NOT EXISTS executions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      automation_id INTEGER NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('pending', 'running', 'success', 'failed', 'try_again_later')),
      started_at DATETIME,
      completed_at DATETIME,
      metadata TEXT,
      error_message TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (automation_id) REFERENCES automations (id)
    )
  `);

  console.log("Database initialized successfully");
};

export default { getDatabase, initializeDatabase };
