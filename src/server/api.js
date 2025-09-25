import express from "express";
import cors from "cors";
import { AuthService } from "../services/auth.js";
import { AutomationService } from "../services/automation.js";
import { PuppeteerExecutor } from "../services/puppeteer-executor.js";
import { seedDatabase } from "../database/seeder.js";
import { getDatabase } from "../database/config.js";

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
const initializeApp = async () => {
  try {
    console.log("Initializing database...");
    await seedDatabase();
    console.log("Database initialized successfully");

    // Start the server after initialization
    startServer();
  } catch (error) {
    console.error("Database initialization failed:", error);
    process.exit(1);
  }
};

// Initialize the app
initializeApp();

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
    const authHeader = req.headers.authorization;
    const token = authHeader ? authHeader.replace("Bearer ", "") : null;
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
  const authHeader = req.headers.authorization;
  const token = authHeader ? authHeader.replace("Bearer ", "") : null;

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
    const authHeader = req.headers.authorization;
    const token = authHeader ? authHeader.replace("Bearer ", "") : null;

    if (!token) {
      return res.status(401).json({
        success: false,
        error: "No token provided",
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
      error: "Invalid token",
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
      message: error.message,
    });
  }
});

app.post("/api/automations", authenticateToken, async (req, res) => {
  try {
    const result = await AutomationService.createAutomation(
      req.user.id,
      req.body
    );
    res.json(result);
  } catch (error) {
    console.error("Create automation error:", error);
    res.status(500).json({
      success: false,
      error: "Internal server error",
      message: error.message,
    });
  }
});

app.put("/api/automations/:id", authenticateToken, async (req, res) => {
  try {
    const result = await AutomationService.updateAutomation(
      req.user.id,
      req.params.id,
      req.body
    );
    res.json(result);
  } catch (error) {
    console.error("Update automation error:", error);
    res.status(500).json({
      success: false,
      error: "Internal server error",
      message: error.message,
    });
  }
});

app.delete("/api/automations/:id", authenticateToken, async (req, res) => {
  try {
    const result = await AutomationService.deleteAutomation(
      req.user.id,
      req.params.id
    );
    res.json(result);
  } catch (error) {
    console.error("Delete automation error:", error);
    res.status(500).json({
      success: false,
      error: "Internal server error",
      message: error.message,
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
      message: error.message,
    });
  }
});

app.delete("/api/executions/:id", authenticateToken, async (req, res) => {
  try {
    const executionId = req.params.id;
    const userId = req.user.id;

    console.log(
      `Delete execution requested for execution ${executionId} by user ${userId}`
    );

    // Get execution details first to check ownership and get screenshot paths
    const execution = await AutomationService.getExecutionById(
      executionId,
      userId
    );
    if (!execution) {
      return res.status(404).json({
        success: false,
        error: "Execution not found",
      });
    }

    // Delete associated screenshots
    if (execution.metadata && execution.metadata.screenshots) {
      const fs = await import("fs");
      const path = await import("path");

      for (const screenshot of execution.metadata.screenshots) {
        const screenshotPath = path.default.join(
          process.cwd(),
          "assets",
          "screenshots",
          screenshot
        );

        if (fs.default.existsSync(screenshotPath)) {
          try {
            fs.default.unlinkSync(screenshotPath);
            console.log(`Deleted screenshot: ${screenshotPath}`);
          } catch (err) {
            console.error(`Error deleting screenshot ${screenshotPath}:`, err);
          }
        }
      }

      // Try to delete the execution folder if it's empty
      const executionDir = path.default.join(
        process.cwd(),
        "assets",
        "screenshots",
        `execution-${executionId}`
      );

      try {
        if (fs.default.existsSync(executionDir)) {
          const files = fs.default.readdirSync(executionDir);
          if (files.length === 0) {
            fs.default.rmdirSync(executionDir);
            console.log(`Deleted empty execution directory: ${executionDir}`);
          }
        }
      } catch (err) {
        console.error(
          `Error deleting execution directory ${executionDir}:`,
          err
        );
      }
    }

    // Delete the execution from database
    const result = await AutomationService.deleteExecution(executionId, userId);

    if (result.success) {
      res.json({
        success: true,
        message: "Execution deleted successfully",
      });
    } else {
      res.status(500).json({
        success: false,
        error: "Failed to delete execution",
        message: result.message,
      });
    }
  } catch (error) {
    console.error("Delete execution error:", error);
    res.status(500).json({
      success: false,
      error: "Internal server error",
      message: error.message,
    });
  }
});

// Execute automation endpoint
app.post(
  "/api/automations/:id/execute",
  authenticateToken,
  async (req, res) => {
    try {
      const automationId = req.params.id;
      const userId = req.user.id;

      console.log(
        `Manual execution requested for automation ${automationId} by user ${userId}`
      );

      // Execute the automation
      const result = await PuppeteerExecutor.executeAutomation(
        automationId,
        userId
      );

      if (result.success) {
        res.json({
          success: true,
          message: result.message,
          executionId: result.executionId,
          metadata: result.metadata,
        });
      } else {
        res.status(500).json({
          success: false,
          error: result.error,
          executionId: result.executionId,
        });
      }
    } catch (error) {
      console.error("Execute automation error:", error);
      res.status(500).json({
        success: false,
        error: "Internal server error",
        message: error.message,
      });
    }
  }
);

// Classes endpoint - requires authentication
app.get("/api/classes", authenticateToken, async (req, res) => {
  try {
    const database = await getDatabase();
    const classes = await database.all("SELECT * FROM classes ORDER BY name");
    res.json({ success: true, classes });
  } catch (error) {
    console.error("Get classes error:", error);
    res.status(500).json({
      success: false,
      error: "Internal server error",
      message: error.message,
    });
  }
});

// Serve screenshots
app.get(/^\/api\/screenshots\/(.+)$/, authenticateToken, async (req, res) => {
  try {
    const filename = req.params[0];
    const path = await import("path");
    const fs = await import("fs");

    console.log("Screenshot request:", filename);

    // Security check - only allow specific image files with execution folders
    if (
      !/^execution-\d+\/[a-zA-Z0-9._-]+\.(png|jpg|jpeg|gif)$/.test(filename)
    ) {
      console.log("Invalid filename format:", filename);
      return res.status(400).json({ error: "Invalid filename format" });
    }

    const screenshotPath = path.default.join(
      process.cwd(),
      "assets",
      "screenshots",
      filename
    );

    console.log("Screenshot path:", screenshotPath);
    console.log("File exists:", fs.default.existsSync(screenshotPath));

    // Check if file exists
    if (!fs.default.existsSync(screenshotPath)) {
      console.log("Screenshot not found:", screenshotPath);
      return res.status(404).json({ error: "Screenshot not found" });
    }

    // Set appropriate headers
    res.setHeader("Content-Type", "image/png");
    res.setHeader("Cache-Control", "public, max-age=3600"); // Cache for 1 hour

    // Stream the file
    const fileStream = fs.default.createReadStream(screenshotPath);
    fileStream.pipe(res);

    fileStream.on("error", (err) => {
      console.error("Error serving screenshot:", err);
      res.status(500).json({ error: "Error serving screenshot" });
    });
  } catch (error) {
    console.error("Screenshot endpoint error:", error);
    res.status(500).json({ error: "Internal server error" });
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

// Server will be started after database initialization

export default app;
