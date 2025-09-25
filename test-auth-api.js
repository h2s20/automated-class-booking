#!/usr/bin/env node

/**
 * Authenticated API Testing Script
 *
 * This script tests the API endpoints with proper authentication.
 * Run it with: node test-auth-api.js
 */

async function testAuthenticatedAPI() {
  console.log("🔐 Testing authenticated API endpoints...\n");

  try {
    // Step 1: Login to get a token
    console.log("1️⃣ Logging in to get authentication token...");
    const loginResponse = await fetch("http://localhost:3001/api/auth/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: "st_hattenberger@hotmail.com",
        password: "password2025!",
      }),
    });

    if (!loginResponse.ok) {
      console.log("❌ Login failed with status:", loginResponse.status);
      const errorData = await loginResponse.json();
      console.log("Error details:", errorData);
      return;
    }

    const loginData = await loginResponse.json();
    if (!loginData.success) {
      console.log("❌ Login failed:", loginData.error);
      return;
    }

    const token = loginData.token;
    console.log("✅ Login successful, token received\n");

    // Step 2: Test automations endpoint
    console.log("2️⃣ Testing automations endpoint...");
    const automationsResponse = await fetch(
      "http://localhost:3001/api/automations",
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (!automationsResponse.ok) {
      console.log(
        "❌ Automations endpoint failed with status:",
        automationsResponse.status
      );
      const errorData = await automationsResponse.json();
      console.log("Error details:", errorData);
    } else {
      const automationsData = await automationsResponse.json();
      console.log("✅ Automations endpoint successful");
      console.log(
        `📋 Found ${automationsData.automations?.length || 0} automations:`
      );
      if (automationsData.automations) {
        automationsData.automations.forEach((automation) => {
          console.log(
            `   - ID: ${automation.id}, Name: ${automation.name}, Active: ${automation.is_active}`
          );
        });
      }
    }
    console.log("");

    // Step 3: Test executions endpoint
    console.log("3️⃣ Testing executions endpoint...");
    const executionsResponse = await fetch(
      "http://localhost:3001/api/executions",
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (!executionsResponse.ok) {
      console.log(
        "❌ Executions endpoint failed with status:",
        executionsResponse.status
      );
      const errorData = await executionsResponse.json();
      console.log("Error details:", errorData);
    } else {
      const executionsData = await executionsResponse.json();
      console.log("✅ Executions endpoint successful");
      console.log(
        `📋 Found ${executionsData.executions?.length || 0} executions:`
      );
      if (executionsData.executions) {
        executionsData.executions.forEach((execution) => {
          console.log(
            `   - ID: ${execution.id}, Automation: ${execution.automation_name}, Status: ${execution.status}`
          );
        });
      }
    }
    console.log("");

    // Step 4: Test classes endpoint
    console.log("4️⃣ Testing classes endpoint...");
    const classesResponse = await fetch("http://localhost:3001/api/classes", {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!classesResponse.ok) {
      console.log(
        "❌ Classes endpoint failed with status:",
        classesResponse.status
      );
      const errorData = await classesResponse.json();
      console.log("Error details:", errorData);
    } else {
      const classesData = await classesResponse.json();
      console.log("✅ Classes endpoint successful");
      console.log(`📋 Found ${classesData.classes?.length || 0} classes:`);
      if (classesData.classes) {
        classesData.classes.forEach((cls) => {
          console.log(
            `   - ID: ${cls.id}, Name: ${cls.name}, Instructor: ${cls.instructor}`
          );
        });
      }
    }
    console.log("");

    console.log("🎉 Authenticated API test completed!");
    console.log("\n📝 Analysis:");
    console.log(
      "- If automations/executions are empty, that's normal for a fresh database"
    );
    console.log("- The frontend should show empty lists initially");
    console.log("- Users can create automations through the frontend form");
    console.log("- Check browser console for any JavaScript errors");
  } catch (error) {
    console.error("❌ Test failed:", error);
    console.error("Stack trace:", error.stack);
    process.exit(1);
  }
}

// Run the test
testAuthenticatedAPI();
