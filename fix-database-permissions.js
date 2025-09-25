#!/usr/bin/env node

/**
 * Fix Database Permissions Script
 *
 * This script fixes SQLite database permissions issues.
 * Run it with: node fix-database-permissions.js
 */

import fs from "fs";
import path from "path";

async function fixDatabasePermissions() {
  console.log("🔧 Fixing database permissions...\n");

  try {
    const databasePath = process.env.DATABASE_URL || "./database.sqlite";
    const fullPath = path.resolve(databasePath);

    // Check if database exists
    if (!fs.existsSync(fullPath)) {
      console.log("❌ Database file not found at:", fullPath);
      console.log("💡 Run 'npm run seed' first to create the database");
      return;
    }

    // Get current permissions
    const stats = fs.statSync(fullPath);
    console.log("📊 Current database permissions:");
    console.log(
      `   - Read: ${stats.mode & fs.constants.S_IRUSR ? "Yes" : "No"}`
    );
    console.log(
      `   - Write: ${stats.mode & fs.constants.S_IWUSR ? "Yes" : "No"}`
    );
    console.log(
      `   - Execute: ${stats.mode & fs.constants.S_IXUSR ? "Yes" : "No"}`
    );
    console.log("");

    // Fix permissions (read, write, execute for owner)
    const newMode = 0o644; // rw-r--r--
    fs.chmodSync(fullPath, newMode);

    console.log("✅ Database permissions fixed!");
    console.log(
      "📊 New permissions: rw-r--r-- (read/write for owner, read for others)"
    );
    console.log("");

    // Verify the fix
    const newStats = fs.statSync(fullPath);
    console.log("🔍 Verification:");
    console.log(
      `   - Read: ${newStats.mode & fs.constants.S_IRUSR ? "Yes" : "No"}`
    );
    console.log(
      `   - Write: ${newStats.mode & fs.constants.S_IWUSR ? "Yes" : "No"}`
    );
    console.log(
      `   - Execute: ${newStats.mode & fs.constants.S_IXUSR ? "Yes" : "No"}`
    );
    console.log("");

    console.log("🎉 Database permissions fixed successfully!");
    console.log("\n📝 Next steps:");
    console.log("1. Try deleting an automation again");
    console.log("2. If issues persist, try: npm run seed:fresh");
    console.log(
      "3. Check if the database file is not locked by another process"
    );
  } catch (error) {
    console.error("❌ Error fixing database permissions:", error);
    console.error("Stack trace:", error.stack);
    process.exit(1);
  }
}

// Run the fix
fixDatabasePermissions();
