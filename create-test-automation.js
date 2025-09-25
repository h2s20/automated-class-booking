#!/usr/bin/env node

/**
 * Create Test Automation Script
 *
 * This script creates a test automation to verify the system works.
 * Run it with: node create-test-automation.js
 */

async function createTestAutomation() {
  console.log("🤖 Creating test automation...\n");

  try {
    // Step 1: Login to get a token
    console.log("1️⃣ Logging in...");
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
      return;
    }

    const loginData = await loginResponse.json();
    if (!loginData.success) {
      console.log("❌ Login failed:", loginData.error);
      return;
    }

    const token = loginData.token;
    console.log("✅ Login successful\n");

    // Step 2: Create a test automation
    console.log("2️⃣ Creating test automation...");
    const automationData = {
      name: "Test Tuesday Class Automation",
      description: "Automatically book Tuesday 6.30am class",
      target_class_name: "360 Strength - Tuesday 6.30am",
      target_class_time: "06:30",
      weekday: 2, // Tuesday
      run_time: "06:00",
      booking_username: "st_hattenberger@hotmail.com",
      booking_password: "password2025!",
    };

    const createResponse = await fetch(
      "http://localhost:3001/api/automations",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(automationData),
      }
    );

    if (!createResponse.ok) {
      console.log(
        "❌ Create automation failed with status:",
        createResponse.status
      );
      const errorData = await createResponse.json();
      console.log("Error details:", errorData);
      return;
    }

    const createData = await createResponse.json();
    if (!createData.success) {
      console.log("❌ Create automation failed:", createData.error);
      return;
    }

    console.log("✅ Test automation created successfully!");
    console.log(`   - ID: ${createData.automation.id}`);
    console.log(`   - Name: ${createData.automation.name}`);
    console.log(
      `   - Target Class: ${createData.automation.target_class_name}`
    );
    console.log(`   - Weekday: ${createData.automation.weekday} (Tuesday)`);
    console.log(`   - Run Time: ${createData.automation.run_time}`);
    console.log("");

    // Step 3: Verify the automation was created
    console.log("3️⃣ Verifying automation was created...");
    const getResponse = await fetch("http://localhost:3001/api/automations", {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!getResponse.ok) {
      console.log("❌ Get automations failed with status:", getResponse.status);
      return;
    }

    const getData = await getResponse.json();
    if (!getData.success) {
      console.log("❌ Get automations failed:", getData.error);
      return;
    }

    console.log(`✅ Found ${getData.automations.length} automation(s):`);
    getData.automations.forEach((automation) => {
      console.log(
        `   - ID: ${automation.id}, Name: ${automation.name}, Active: ${automation.is_active}`
      );
    });
    console.log("");

    console.log("🎉 Test automation creation completed!");
    console.log("\n📝 Next steps:");
    console.log("1. Refresh the frontend dashboard");
    console.log("2. You should now see the test automation in the list");
    console.log("3. You can create more automations through the frontend form");
  } catch (error) {
    console.error("❌ Test failed:", error);
    console.error("Stack trace:", error.stack);
    process.exit(1);
  }
}

// Run the test
createTestAutomation();
