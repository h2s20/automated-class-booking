#!/usr/bin/env node

/**
 * Debug Seeding Script
 *
 * This script will help you debug the database seeding process.
 * Run it with: node debug-seeding.js
 */

import { getDatabase } from "./src/database/config.js";
import { seedDatabase } from "./src/database/seeder.js";

async function debugSeeding() {
  console.log("🔍 DEBUG: Starting database seeding debug...\n");

  try {
    // Step 1: Test database connection
    console.log("1️⃣ Testing database connection...");
    const database = await getDatabase();
    console.log("✅ Database connection successful\n");

    // Step 2: Check if tables exist
    console.log("2️⃣ Checking database tables...");
    const tables = await database.all(
      "SELECT name FROM sqlite_master WHERE type='table'"
    );
    console.log("📋 Found tables:", tables.map((t) => t.name).join(", "));
    console.log("");

    // Step 3: Run the seeder
    console.log("3️⃣ Running database seeder...");
    await seedDatabase();
    console.log("✅ Seeder completed\n");

    // Step 4: Verify users were created
    console.log("4️⃣ Verifying users...");
    const users = await database.all("SELECT id, email, name FROM users");
    console.log(`👥 Found ${users.length} users:`);
    users.forEach((user) => {
      console.log(
        `   - ID: ${user.id}, Email: ${user.email}, Name: ${user.name}`
      );
    });
    console.log("");

    // Step 5: Verify classes were created
    console.log("5️⃣ Verifying classes...");
    const classes = await database.all(
      "SELECT id, name, instructor FROM classes"
    );
    console.log(`🏋️ Found ${classes.length} classes:`);
    classes.forEach((cls) => {
      console.log(
        `   - ID: ${cls.id}, Name: ${cls.name}, Instructor: ${cls.instructor}`
      );
    });
    console.log("");

    // Step 6: Test specific required classes
    console.log("6️⃣ Checking for required classes...");
    const tuesdayClass = await database.get(
      "SELECT * FROM classes WHERE name LIKE '%Tuesday%'"
    );
    const thursdayClass = await database.get(
      "SELECT * FROM classes WHERE name LIKE '%Thursday%'"
    );

    if (tuesdayClass) {
      console.log(`✅ Tuesday class found: ${tuesdayClass.name}`);
    } else {
      console.log("❌ Tuesday class NOT found");
    }

    if (thursdayClass) {
      console.log(`✅ Thursday class found: ${thursdayClass.name}`);
    } else {
      console.log("❌ Thursday class NOT found");
    }
    console.log("");

    // Step 7: Test API endpoints (if server is running)
    console.log("7️⃣ Testing API endpoints...");
    try {
      const response = await fetch("http://localhost:3001/api/health");
      if (response.ok) {
        console.log("✅ API server is running");

        // Test classes endpoint
        const classesResponse = await fetch(
          "http://localhost:3001/api/classes",
          {
            headers: {
              Authorization: "Bearer test-token", // This will fail but we can see the response
            },
          }
        );
        console.log(`📡 Classes endpoint status: ${classesResponse.status}`);
      } else {
        console.log("⚠️  API server not responding");
      }
    } catch (error) {
      console.log("⚠️  API server not running or not accessible");
    }
    console.log("");

    console.log("🎉 Debug completed! Check the results above.");
    console.log("\n📝 Next steps:");
    console.log(
      "1. If users/classes are missing, check the seeder configuration"
    );
    console.log(
      "2. If API server is not running, start it with: npm run dev:api"
    );
    console.log(
      "3. If frontend shows no data, check browser console for errors"
    );
  } catch (error) {
    console.error("❌ Debug failed:", error);
    console.error("Stack trace:", error.stack);
    process.exit(1);
  }
}

// Run the debug
debugSeeding();
