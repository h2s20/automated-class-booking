import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { getDatabase } from "../database/config.js";

const JWT_SECRET =
  process.env.JWT_SECRET || "fallback-secret-key-not-for-production";

export class AuthService {
  static async login(email, password) {
    try {
      const database = await getDatabase();

      // Find user by email
      const user = await database.get("SELECT * FROM users WHERE email = ?", [
        email,
      ]);

      if (!user) {
        throw new Error("Invalid credentials");
      }

      // Verify password
      const isValidPassword = await bcrypt.compare(
        password,
        user.password_hash
      );
      if (!isValidPassword) {
        throw new Error("Invalid credentials");
      }

      // Generate JWT token
      const token = jwt.sign(
        { userId: user.id, email: user.email },
        JWT_SECRET,
        { expiresIn: "24h" }
      );

      // Store session in database
      const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours
      await database.run(
        "INSERT INTO sessions (user_id, token, expires_at) VALUES (?, ?, ?)",
        [user.id, token, expiresAt.toISOString()]
      );

      return {
        success: true,
        token,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
        },
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  static async verifyToken(token) {
    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      const database = await getDatabase();

      // Check if session exists and is valid
      const session = await database.get(
        "SELECT * FROM sessions WHERE token = ? AND expires_at > datetime('now')",
        [token]
      );

      if (!session) {
        throw new Error("Invalid or expired token");
      }

      // Get user details
      const user = await database.get(
        "SELECT id, email, name FROM users WHERE id = ?",
        [decoded.userId]
      );

      return {
        success: true,
        user,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  static async logout(token) {
    try {
      const database = await getDatabase();
      await database.run("DELETE FROM sessions WHERE token = ?", [token]);
      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }
}

export default AuthService;
