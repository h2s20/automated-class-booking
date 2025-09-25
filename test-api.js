#!/usr/bin/env node

/**
 * API Testing Script
 *
 * This script tests the API endpoints to see if they're working correctly.
 * Run it with: node test-api.js
 */

import { getDatabase } from "./src/database/config.js";

async function testAPI() {
  console.log("🔍 Testing API endpoints...\n");

  try {
    // Test database connection
    console.log("1️⃣ Testing database connection...");
    const database = await getDatabase();
    console.log("✅ Database connection successful\n");

    // Test automations table
    console.log("2️⃣ Checking automations table...");
    const automations = await database.all("SELECT * FROM automations");
    console.log(`📋 Found ${automations.length} automations in database:`);
    automations.forEach((automation) => {
      console.log(
        `   - ID: ${automation.id}, Name: ${automation.name}, User: ${automation.user_id}`
      );
    });
    console.log("");

    // Test executions table
    console.log("3️⃣ Checking executions table...");
    const executions = await database.all("SELECT * FROM executions");
    console.log(`📋 Found ${executions.length} executions in database:`);
    executions.forEach((execution) => {
      console.log(
        `   - ID: ${execution.id}, Automation: ${execution.automation_id}, Status: ${execution.status}`
      );
    });
    console.log("");

    // Test users table
    console.log("4️⃣ Checking users table...");
    const users = await database.all("SELECT id, email, name FROM users");
    console.log(`👥 Found ${users.length} users:`);
    users.forEach((user) => {
      console.log(
        `   - ID: ${user.id}, Email: ${user.email}, Name: ${user.name}`
      );
    });
    console.log("");

    // Test API server
    console.log("5️⃣ Testing API server...");
    try {
      const healthResponse = await fetch("http://localhost:3001/api/health");
      if (healthResponse.ok) {
        console.log("✅ API server is running");

        // Test automations endpoint (this will fail without auth, but we can see the response)
        console.log("6️⃣ Testing automations endpoint...");
        try {
          const automationsResponse = await fetch(
            "http://localhost:3001/api/automations",
            {
              headers: {
                Authorization: "Bearer invalid-token",
              },
            }
          );
          console.log(
            `📡 Automations endpoint status: ${automationsResponse.status}`
          );

          if (automationsResponse.status === 401) {
            console.log(
              "✅ Authentication is working (401 Unauthorized as expected)"
            );
          } else {
            console.log(`⚠️  Unexpected status: ${automationsResponse.status}`);
          }
        } catch (error) {
          console.log("❌ Error testing automations endpoint:", error.message);
        }

        // Test executions endpoint
        console.log("7️⃣ Testing executions endpoint...");
        try {
          const executionsResponse = await fetch(
            "http://localhost:3001/api/executions",
            {
              headers: {
                Authorization: "Bearer invalid-token",
              },
            }
          );
          console.log(
            `📡 Executions endpoint status: ${executionsResponse.status}`
          );

          if (executionsResponse.status === 401) {
            console.log(
              "✅ Authentication is working (401 Unauthorized as expected)"
            );
          } else {
            console.log(`⚠️  Unexpected status: ${executionsResponse.status}`);
          }
        } catch (error) {
          console.log("❌ Error testing executions endpoint:", error.message);
        }
      } else {
        console.log("❌ API server not responding");
      }
    } catch (error) {
      console.log("❌ API server not running or not accessible");
      console.log("   Make sure to start the API server with: npm run dev:api");
    }
    console.log("");

    console.log("🎉 API test completed!");
    console.log("\n📝 Next steps:");
    console.log("1. If no automations exist, create some through the frontend");
    console.log(
      "2. If API server is not running, start it with: npm run dev:api"
    );
    console.log(
      "3. If frontend shows no data, check browser console for errors"
    );
    console.log("4. Check if authentication tokens are being sent correctly");
  } catch (error) {
    console.error("❌ Test failed:", error);
    console.error("Stack trace:", error.stack);
    process.exit(1);
  }
}

// Run the test
testAPI();
