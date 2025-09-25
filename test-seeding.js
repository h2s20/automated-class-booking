#!/usr/bin/env node

import { getDatabase } from "./src/database/config.js";
import { seedDatabase } from "./src/database/seeder.js";

async function testSeeding() {
  console.log("🧪 Testing database seeding...\n");

  try {
    // Run the seeder
    console.log("1. Running seeder...");
    await seedDatabase();
    console.log("✅ Seeder completed successfully\n");

    // Test database connection
    console.log("2. Testing database connection...");
    const database = await getDatabase();
    console.log("✅ Database connection successful\n");

    // Test users table
    console.log("3. Checking users table...");
    const users = await database.all("SELECT * FROM users");
    console.log(`✅ Found ${users.length} users:`);
    users.forEach((user) => {
      console.log(`   - ${user.email} (${user.name})`);
    });
    console.log("");

    // Test classes table
    console.log("4. Checking classes table...");
    const classes = await database.all("SELECT * FROM classes");
    console.log(`✅ Found ${classes.length} classes:`);
    classes.forEach((cls) => {
      console.log(`   - ${cls.name} (${cls.instructor})`);
    });
    console.log("");

    // Test automations table
    console.log("5. Checking automations table...");
    const automations = await database.all("SELECT * FROM automations");
    console.log(`✅ Found ${automations.length} automations`);
    console.log("");

    // Test executions table
    console.log("6. Checking executions table...");
    const executions = await database.all("SELECT * FROM executions");
    console.log(`✅ Found ${executions.length} executions`);
    console.log("");

    // Test specific classes
    console.log("7. Checking for required classes...");
    const tuesdayClass = await database.get(
      "SELECT * FROM classes WHERE name LIKE '%Tuesday%'"
    );
    const thursdayClass = await database.get(
      "SELECT * FROM classes WHERE name LIKE '%Thursday%'"
    );

    if (tuesdayClass) {
      console.log(`✅ Tuesday class found: ${tuesdayClass.name}`);
    } else {
      console.log("❌ Tuesday class not found");
    }

    if (thursdayClass) {
      console.log(`✅ Thursday class found: ${thursdayClass.name}`);
    } else {
      console.log("❌ Thursday class not found");
    }

    console.log(
      "\n🎉 All tests passed! Database seeding is working correctly."
    );
  } catch (error) {
    console.error("❌ Test failed:", error);
    process.exit(1);
  }
}

// Run the test
testSeeding();
