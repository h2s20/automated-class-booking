import { getDatabase } from "../database/config.js";

export class AutomationService {
  static async createAutomation(userId, automationData) {
    try {
      const database = await getDatabase();

      const {
        name,
        description,
        target_class_name,
        target_class_time,
        weekday,
        run_time,
        booking_username,
        booking_password,
      } = automationData;

      const result = await database.run(
        `INSERT INTO automations (name, description, user_id, target_class_name, target_class_time, weekday, run_time, booking_username, booking_password) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          name,
          description,
          userId,
          target_class_name,
          target_class_time,
          weekday,
          run_time,
          booking_username,
          booking_password,
        ]
      );

      return {
        success: true,
        automation: {
          id: result.lastID,
          name,
          description,
          target_class_name,
          target_class_time,
          weekday,
          run_time,
          booking_username,
          booking_password,
          is_active: true,
        },
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  static async getAutomations(userId) {
    try {
      const database = await getDatabase();

      const automations = await database.all(
        `SELECT * FROM automations WHERE user_id = ? ORDER BY created_at DESC`,
        [userId]
      );

      return {
        success: true,
        automations,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  static async updateAutomation(userId, automationId, updateData) {
    try {
      const database = await getDatabase();

      // Check if automation belongs to user
      const automation = await database.get(
        `SELECT id FROM automations WHERE id = ? AND user_id = ?`,
        [automationId, userId]
      );

      if (!automation) {
        return {
          success: false,
          error: "Automation not found",
        };
      }

      const fields = [];
      const values = [];

      Object.keys(updateData).forEach((key) => {
        if (updateData[key] !== undefined) {
          fields.push(`${key} = ?`);
          values.push(updateData[key]);
        }
      });

      if (fields.length === 0) {
        return {
          success: false,
          error: "No fields to update",
        };
      }

      values.push(automationId);

      await database.run(
        `UPDATE automations SET ${fields.join(
          ", "
        )}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
        values
      );

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  static async deleteAutomation(userId, automationId) {
    try {
      const database = await getDatabase();

      const result = await database.run(
        `DELETE FROM automations WHERE id = ? AND user_id = ?`,
        [automationId, userId]
      );

      if (result.changes === 0) {
        return {
          success: false,
          error: "Automation not found",
        };
      }

      return { success: true };
    } catch (error) {
      let errorMessage = error.message;

      // Provide more helpful error messages for common issues
      if (error.message.includes("SQLITE_READONLY")) {
        errorMessage =
          "Database is read-only. Please run 'node fix-database-permissions.js' to fix permissions, or try 'npm run seed:fresh' for a fresh start.";
      } else if (error.message.includes("SQLITE_BUSY")) {
        errorMessage =
          "Database is locked by another process. Please try again in a moment.";
      } else if (error.message.includes("SQLITE_CORRUPT")) {
        errorMessage =
          "Database is corrupted. Please run 'npm run seed:fresh' to recreate the database.";
      }

      return {
        success: false,
        error: errorMessage,
      };
    }
  }

  static async createExecution(automationId, metadata = {}) {
    try {
      const database = await getDatabase();

      const result = await database.run(
        `INSERT INTO executions (automation_id, status, metadata) VALUES (?, 'pending', ?)`,
        [automationId, JSON.stringify(metadata)]
      );

      return {
        success: true,
        execution: {
          id: result.lastID,
          automation_id: automationId,
          status: "pending",
          metadata,
        },
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  static async updateExecution(
    executionId,
    status,
    metadata = null,
    errorMessage = null
  ) {
    try {
      const database = await getDatabase();

      const updates = ["status = ?"];
      const values = [status];

      if (status === "running") {
        updates.push("started_at = CURRENT_TIMESTAMP");
      } else if (status === "success" || status === "failed" || status === "try_again_later") {
        updates.push("completed_at = CURRENT_TIMESTAMP");
      }

      if (metadata) {
        updates.push("metadata = ?");
        values.push(JSON.stringify(metadata));
      }

      if (errorMessage) {
        updates.push("error_message = ?");
        values.push(errorMessage);
      }

      values.push(executionId);

      await database.run(
        `UPDATE executions SET ${updates.join(", ")} WHERE id = ?`,
        values
      );

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  static async getExecutions(userId, limit = 50) {
    try {
      const database = await getDatabase();

      const executions = await database.all(
        `SELECT e.*, a.name as automation_name, a.target_class_name 
         FROM executions e 
         JOIN automations a ON e.automation_id = a.id 
         WHERE a.user_id = ? 
         ORDER BY e.created_at DESC 
         LIMIT ?`,
        [userId, limit]
      );

      // Parse metadata JSON
      executions.forEach((execution) => {
        if (execution.metadata) {
          try {
            execution.metadata = JSON.parse(execution.metadata);
          } catch (e) {
            execution.metadata = {};
          }
        }
      });

      return {
        success: true,
        executions,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  static async getExecutionById(executionId, userId) {
    try {
      const database = await getDatabase();

      const execution = await database.get(
        `SELECT * FROM executions 
         WHERE id = ? AND automation_id IN (
           SELECT id FROM automations WHERE user_id = ?
         )`,
        [executionId, userId]
      );

      if (!execution) {
        return null;
      }

      // Parse metadata JSON
      if (execution.metadata) {
        try {
          execution.metadata = JSON.parse(execution.metadata);
        } catch (e) {
          execution.metadata = {};
        }
      }

      return execution;
    } catch (error) {
      console.error("Get execution by ID error:", error);
      return null;
    }
  }

  static async deleteExecution(executionId, userId) {
    try {
      const database = await getDatabase();

      // First check if execution exists and belongs to user
      const execution = await this.getExecutionById(executionId, userId);
      if (!execution) {
        return {
          success: false,
          error: "Execution not found or access denied",
        };
      }

      // Delete the execution
      await database.run(
        `DELETE FROM executions 
         WHERE id = ? AND automation_id IN (
           SELECT id FROM automations WHERE user_id = ?
         )`,
        [executionId, userId]
      );

      return {
        success: true,
        message: "Execution deleted successfully",
      };
    } catch (error) {
      console.error("Delete execution error:", error);
      return {
        success: false,
        error: error.message,
      };
    }
  }
}

export default AutomationService;
