import bcrypt from "bcryptjs";
import { getDatabase, initializeDatabase } from "./config.js";
import fs from "fs";
import path from "path";

/**
 * Database Seeder
 *
 * This file allows you to easily configure users and classes by modifying the arrays below.
 * Simply add/remove/modify entries in the USERS and CLASSES arrays.
 *
 * To run the seeder: npm run seed
 *
 * The seeder will:
 * - Skip existing users/classes (won't duplicate)
 * - Hash passwords automatically
 * - Create all configured users and classes
 */

// User configuration - easily add/modify users here
const USERS = [
  {
    email: "st_hattenberger@hotmail.com",
    password: "password2025!",
    name: "Monica Moorfield",
  },
  {
    email: "admin@example.com",
    password: "admin123!",
    name: "Admin User",
  },
  // Add more users here as needed
  // {
  //   email: "another@example.com",
  //   password: "anotherpassword",
  //   name: "Another User"
  // }
];

// Automation configuration - easily add/modify automations here
const AUTOMATIONS = [
  {
    name: "Tuesday Morning Class Automation",
    description: "Automatically book Tuesday 6.30am strength class",
    target_class_name: "360 Strength - Tuesday 6.30am",
    target_class_time: "06:30",
    weekday: 2, // Tuesday
    run_time: "06:00",
    booking_username: "st_hattenberger@hotmail.com",
    booking_password: "password2025!",
    is_active: true,
  },
  {
    name: "Monday Morning Yoga Automation",
    description: "Automatically book Monday morning yoga class",
    target_class_name: "Yoga Flow - Monday 7.00am",
    target_class_time: "07:00",
    weekday: 1, // Monday
    run_time: "06:30",
    booking_username: "st_hattenberger@hotmail.com",
    booking_password: "password2025!",
    is_active: false,
  },
  // Add more automations here as needed
  // {
  //   name: "Weekend Workout Automation",
  //   description: "Book weekend workout classes",
  //   target_class_name: "Weekend Warrior - Saturday 8.00am",
  //   target_class_time: "08:00",
  //   weekday: 6, // Saturday
  //   run_time: "07:30",
  //   is_active: true
  // }
];

const dropDatabase = async () => {
  try {
    const databasePath = process.env.DATABASE_URL || "./database.sqlite";
    const fullPath = path.resolve(databasePath);

    if (fs.existsSync(fullPath)) {
      console.log("🗑️  Dropping existing database...");
      fs.unlinkSync(fullPath);
      console.log("✅ Database dropped successfully");
    } else {
      console.log("ℹ️  No existing database found");
    }
  } catch (error) {
    console.error("❌ Error dropping database:", error);
    throw error;
  }
};

export const seedDatabase = async (fresh = false) => {
  try {
    if (fresh) {
      await dropDatabase();
    }

    // Initialize database first
    await initializeDatabase();
    const database = await getDatabase();

    console.log("🌱 Starting database seeding...");
    console.log(
      `📊 Will seed ${USERS.length} users and ${AUTOMATIONS.length} automations`
    );

    // Seed users
    for (const user of USERS) {
      // Check if user already exists
      const existingUser = await database.get(
        "SELECT id FROM users WHERE email = ?",
        [user.email]
      );

      if (existingUser) {
        console.log(`User ${user.email} already exists, skipping`);
        continue;
      }

      // Hash the password
      const saltRounds = 12;
      const passwordHash = await bcrypt.hash(user.password, saltRounds);

      // Insert the user
      await database.run(
        `INSERT INTO users (email, password_hash, name) VALUES (?, ?, ?)`,
        [user.email, passwordHash, user.name]
      );

      console.log(`User created: ${user.email}`);
    }

    // Seed automations for the first user
    const firstUser = await database.get(
      "SELECT id FROM users WHERE email = ?",
      [USERS[0].email]
    );
    if (firstUser) {
      for (const automationData of AUTOMATIONS) {
        // Check if automation already exists
        const existingAutomation = await database.get(
          "SELECT id FROM automations WHERE name = ? AND user_id = ?",
          [automationData.name, firstUser.id]
        );

        if (existingAutomation) {
          console.log(
            `Automation ${automationData.name} already exists, skipping`
          );
          continue;
        }

        // Insert the automation
        await database.run(
          `INSERT INTO automations (name, description, user_id, target_class_name, target_class_time, weekday, run_time, booking_username, booking_password, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            automationData.name,
            automationData.description,
            firstUser.id,
            automationData.target_class_name,
            automationData.target_class_time,
            automationData.weekday,
            automationData.run_time,
            automationData.booking_username,
            automationData.booking_password,
            automationData.is_active ? 1 : 0,
          ]
        );

        console.log(`Automation created: ${automationData.name}`);
      }
    }

    console.log("Database seeded successfully");
    console.log(
      `Created ${USERS.length} user(s) and ${AUTOMATIONS.length} automation(s)`
    );
  } catch (error) {
    console.error("Error seeding database:", error);
  }
};

// Run seeder if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  const fresh = process.argv.includes("--fresh");
  seedDatabase(fresh);
}

export default seedDatabase;
