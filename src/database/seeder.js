import bcrypt from "bcryptjs";
import { getDatabase, initializeDatabase } from "./config.js";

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

// Class configuration - easily add/modify classes here
const CLASSES = [
  {
    name: "360 Strength - Tuesday 6.30am",
    description: "High-intensity strength training class",
    instructor: "John Smith",
    capacity: 20,
    start_time: "2024-01-01 06:30:00",
    end_time: "2024-01-01 07:30:00",
  },
  {
    name: "360 Strength - Thursday 6.30am",
    description: "High-intensity strength training class",
    instructor: "John Smith",
    capacity: 20,
    start_time: "2024-01-01 06:30:00",
    end_time: "2024-01-01 07:30:00",
  },
  // Add more classes here as needed
  // {
  //   name: "Yoga Flow - Monday 7.00am",
  //   description: "Gentle yoga flow for all levels",
  //   instructor: "Jane Doe",
  //   capacity: 15,
  //   start_time: "2024-01-01 07:00:00",
  //   end_time: "2024-01-01 08:00:00"
  // }
];

export const seedDatabase = async () => {
  try {
    // Initialize database first
    await initializeDatabase();
    const database = await getDatabase();

    console.log("Starting database seeding...");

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

    // Seed classes
    for (const classData of CLASSES) {
      // Check if class already exists
      const existingClass = await database.get(
        "SELECT id FROM classes WHERE name = ?",
        [classData.name]
      );

      if (existingClass) {
        console.log(`Class ${classData.name} already exists, skipping`);
        continue;
      }

      // Insert the class
      await database.run(
        `INSERT INTO classes (name, description, instructor, capacity, start_time, end_time) VALUES (?, ?, ?, ?, ?, ?)`,
        [
          classData.name,
          classData.description,
          classData.instructor,
          classData.capacity,
          classData.start_time,
          classData.end_time,
        ]
      );

      console.log(`Class created: ${classData.name}`);
    }

    console.log("Database seeded successfully");
    console.log(
      `Created ${USERS.length} user(s) and ${CLASSES.length} class(es)`
    );
  } catch (error) {
    console.error("Error seeding database:", error);
  }
};

// Run seeder if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  seedDatabase();
}

export default seedDatabase;
