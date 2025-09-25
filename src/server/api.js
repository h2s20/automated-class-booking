import express from "express";
import cors from "cors";
import { AuthService } from "../services/auth.js";
import { AutomationService } from "../services/automation.js";
import { seedDatabase } from "../database/seeder.js";

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Add request logging middleware
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// Add error handling middleware
app.use((err, req, res, next) => {
  console.error(`${new Date().toISOString()} - Error:`, err);
  res.status(500).json({
    success: false,
    error: "Internal server error",
    message: err.message,
  });
});

// Initialize database and seed data
try {
  console.log("Initializing database...");
  await seedDatabase();
  console.log("Database initialized successfully");
} catch (error) {
  console.error("Database initialization failed:", error);
  process.exit(1);
}

// Auth routes
app.post("/api/auth/login", async (req, res) => {
  try {
    console.log("Login attempt:", {
      email: req.body.email,
      hasPassword: !!req.body.password,
    });

    const { email, password } = req.body;

    if (!email || !password) {
      console.log("Missing credentials:", {
        email: !!email,
        password: !!password,
      });
      return res.status(400).json({
        success: false,
        error: "Email and password are required",
      });
    }

    console.log("Attempting login for:", email);
    const result = await AuthService.login(email, password);
    console.log("Login result:", {
      success: result.success,
      error: result.error,
    });

    if (result.success) {
      res.json(result);
    } else {
      res.status(401).json(result);
    }
  } catch (error) {
    console.error("Login endpoint error:", error);
    res.status(500).json({
      success: false,
      error: "Internal server error",
      message: error.message,
    });
  }
});

app.get("/api/auth/verify", async (req, res) => {
  try {
    const token = req.headers.authorization?.replace("Bearer ", "");
    console.log("Token verification attempt:", { hasToken: !!token });

    if (!token) {
      return res.status(401).json({
        success: false,
        error: "No token provided",
      });
    }

    const result = await AuthService.verifyToken(token);
    console.log("Token verification result:", {
      success: result.success,
      error: result.error,
    });

    if (result.success) {
      res.json(result);
    } else {
      res.status(401).json(result);
    }
  } catch (error) {
    console.error("Token verification error:", error);
    res.status(500).json({
      success: false,
      error: "Internal server error",
      message: error.message,
    });
  }
});

app.post("/api/auth/logout", async (req, res) => {
  const token = req.headers.authorization?.replace("Bearer ", "");

  if (!token) {
    return res.status(400).json({
      success: false,
      error: "No token provided",
    });
  }

  const result = await AuthService.logout(token);
  res.json(result);
});

// Middleware to extract user from token
const authenticateToken = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.replace("Bearer ", "");
    
    if (!token) {
      return res.status(401).json({
        success: false,
        error: "No token provided"
      });
    }
    
    const result = await AuthService.verifyToken(token);
    
    if (!result.success) {
      return res.status(401).json(result);
    }
    
    req.user = result.user;
    next();
  } catch (error) {
    console.error("Token verification error:", error);
    res.status(401).json({
      success: false,
      error: "Invalid token"
    });
  }
};

// Automation routes
app.get("/api/automations", authenticateToken, async (req, res) => {
  try {
    const result = await AutomationService.getAutomations(req.user.id);
    res.json(result);
  } catch (error) {
    console.error("Get automations error:", error);
    res.status(500).json({
      success: false,
      error: "Internal server error",
      message: error.message
    });
  }
});

app.post("/api/automations", authenticateToken, async (req, res) => {
  try {
    const result = await AutomationService.createAutomation(req.user.id, req.body);
    res.json(result);
  } catch (error) {
    console.error("Create automation error:", error);
    res.status(500).json({
      success: false,
      error: "Internal server error",
      message: error.message
    });
  }
});

app.put("/api/automations/:id", authenticateToken, async (req, res) => {
  try {
    const result = await AutomationService.updateAutomation(req.user.id, req.params.id, req.body);
    res.json(result);
  } catch (error) {
    console.error("Update automation error:", error);
    res.status(500).json({
      success: false,
      error: "Internal server error",
      message: error.message
    });
  }
});

app.delete("/api/automations/:id", authenticateToken, async (req, res) => {
  try {
    const result = await AutomationService.deleteAutomation(req.user.id, req.params.id);
    res.json(result);
  } catch (error) {
    console.error("Delete automation error:", error);
    res.status(500).json({
      success: false,
      error: "Internal server error",
      message: error.message
    });
  }
});

app.get("/api/executions", authenticateToken, async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 50;
    const result = await AutomationService.getExecutions(req.user.id, limit);
    res.json(result);
  } catch (error) {
    console.error("Get executions error:", error);
    res.status(500).json({
      success: false,
      error: "Internal server error",
      message: error.message
    });
  }
});

// Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "OK", timestamp: new Date().toISOString() });
});

export const startServer = () => {
  app.listen(PORT, () => {
    console.log(`API server running on port ${PORT}`);
  });
};

// Start server if this file is run directly
if (import.meta.url === `file://${process.argv[1]}`) {
  startServer();
}

export default app;
