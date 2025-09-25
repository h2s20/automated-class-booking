import { getDatabase } from "./src/database/config.js";

async function simpleTest() {
  try {
    console.log("Testing database connection...");
    const db = await getDatabase();

    console.log("Checking users...");
    const users = await db.all("SELECT * FROM users");
    console.log("Users found:", users.length);
    users.forEach((u) => console.log("-", u.email, u.name));

    console.log("\nChecking classes...");
    const classes = await db.all("SELECT * FROM classes");
    console.log("Classes found:", classes.length);
    classes.forEach((c) => console.log("-", c.name));

    console.log("\nTest completed successfully!");
  } catch (error) {
    console.error("Test failed:", error);
  }
}

simpleTest();
