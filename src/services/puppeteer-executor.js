import puppeteer from "puppeteer-extra";
import StealthPlugin from "puppeteer-extra-plugin-stealth";
import AdblockerPlugin from "puppeteer-extra-plugin-adblocker";
import AnonymizeUAPlugin from "puppeteer-extra-plugin-anonymize-ua";
import BlockResourcesPlugin from "puppeteer-extra-plugin-block-resources";
import UserDataDirPlugin from "puppeteer-extra-plugin-user-data-dir";
import { AutomationService } from "./automation.js";

// Add stealth plugin to avoid detection
puppeteer.use(StealthPlugin());

// Add adblocker to improve performance
puppeteer.use(AdblockerPlugin({ blockTrackers: true }));

// Anonymize user agent
puppeteer.use(AnonymizeUAPlugin());

// Block unnecessary resources
puppeteer.use(
  BlockResourcesPlugin({
    blockedTypes: [
      "image",
      "media",
      "font",
      "texttrack",
      "object",
      "beacon",
      "csp_report",
      "imageset",
    ],
  })
);

// Use user data directory for session persistence
puppeteer.use(UserDataDirPlugin());

export class PuppeteerExecutor {
  static async executeAutomation(automationId, userId) {
    let browser = null;
    let executionId = null;

    try {
      // Create execution record
      const executionResult = await AutomationService.createExecution(
        automationId,
        {
          triggered_by: "manual",
          triggered_at: new Date().toISOString(),
        }
      );

      if (!executionResult.success) {
        throw new Error(
          `Failed to create execution record: ${executionResult.error}`
        );
      }

      executionId = executionResult.execution.id;

      // Update execution status to running
      await AutomationService.updateExecution(executionId, "running");

      // Get automation details
      const database = await import("../database/config.js").then((m) =>
        m.getDatabase()
      );
      const automation = await database.get(
        `SELECT * FROM automations WHERE id = ? AND user_id = ?`,
        [automationId, userId]
      );

      if (!automation) {
        throw new Error("Automation not found or access denied");
      }

      console.log(`Starting automation execution for: ${automation.name}`);

      // Launch browser with Docker-optimized settings
      browser = await puppeteer.launch({
        headless: true,
        args: [
          "--no-sandbox",
          "--disable-setuid-sandbox",
          "--disable-dev-shm-usage",
          "--disable-accelerated-2d-canvas",
          "--no-first-run",
          "--no-zygote",
          "--disable-gpu",
          "--disable-web-security",
          "--disable-features=VizDisplayCompositor",
          "--disable-extensions",
          "--disable-plugins",
          "--disable-images",
          "--disable-javascript",
          "--disable-default-apps",
          "--disable-background-timer-throttling",
          "--disable-backgrounding-occluded-windows",
          "--disable-renderer-backgrounding",
          "--disable-field-trial-config",
          "--disable-ipc-flooding-protection",
          "--memory-pressure-off",
          "--max_old_space_size=4096",
        ],
        executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || undefined,
      });

      const page = await browser.newPage();

      // Set viewport
      await page.setViewport({ width: 1366, height: 768 });

      // Navigate to login page
      const loginUrl =
        "https://cityofsydneyleisure.perfectmind.com/38044/MemberRegistration/MemberSignIn";
      console.log("Navigating to login page...");
      await page.goto(loginUrl, { waitUntil: "networkidle2", timeout: 30000 });

      // Take a screenshot for debugging
      await page.screenshot({ path: "login-page.png", fullPage: true });
      console.log("Screenshot saved as login-page.png");

      // Wait a bit for the page to fully load
      await page.waitForTimeout(3000);

      // Get page title and URL for debugging
      const pageTitle = await page.title();
      const currentUrl = page.url();
      console.log("Page title:", pageTitle);
      console.log("Current URL:", currentUrl);

      // Try multiple selectors for email/username field
      const emailSelectors = [
        'input[type="email"]',
        'input[name="email"]',
        'input[name="username"]',
        'input[id*="email"]',
        'input[id*="username"]',
        'input[placeholder*="email" i]',
        'input[placeholder*="username" i]',
        'input[placeholder*="login" i]',
        "#email",
        "#username",
        "#login",
        ".email-input",
        ".username-input",
      ];

      let emailInput = null;
      for (const selector of emailSelectors) {
        try {
          emailInput = await page.$(selector);
          if (emailInput) {
            console.log(`Found email field with selector: ${selector}`);
            break;
          }
        } catch (e) {
          continue;
        }
      }

      if (!emailInput) {
        // Log all input fields on the page for debugging
        const allInputs = await page.$$eval("input", (inputs) =>
          inputs.map((input) => ({
            type: input.type,
            name: input.name,
            id: input.id,
            placeholder: input.placeholder,
            className: input.className,
          }))
        );
        console.log("All input fields found:", allInputs);

        // Try to find any text input that could be for username/email
        const textInputs = await page.$$('input[type="text"]');
        if (textInputs.length > 0) {
          console.log("Trying first text input as email field...");
          emailInput = textInputs[0];
        } else {
          throw new Error("Email input field not found");
        }
      }

      // Clear and fill email field
      console.log("Filling in login credentials...");
      await emailInput.click({ clickCount: 3 }); // Select all text
      await emailInput.type(automation.booking_username);

      // Try multiple selectors for password field
      const passwordSelectors = [
        'input[type="password"]',
        'input[name="password"]',
        'input[id*="password"]',
        "#password",
        ".password-input",
      ];

      let passwordInput = null;
      for (const selector of passwordSelectors) {
        try {
          passwordInput = await page.$(selector);
          if (passwordInput) {
            console.log(`Found password field with selector: ${selector}`);
            break;
          }
        } catch (e) {
          continue;
        }
      }

      if (!passwordInput) {
        // Try to find any input that's not the email field
        const allInputs = await page.$$("input");
        const nonEmailInputs = allInputs.filter(async (input, index) => {
          if (index === 0) return false; // Skip first input (email)
          const type = await page.evaluate((el) => el.type, input);
          return type !== "email" && type !== "text";
        });

        if (nonEmailInputs.length > 0) {
          console.log("Trying second input as password field...");
          passwordInput = nonEmailInputs[0];
        } else {
          throw new Error("Password input field not found");
        }
      }

      // Clear and fill password field
      await passwordInput.click({ clickCount: 3 }); // Select all text
      await passwordInput.type(automation.booking_password);

      // Try multiple selectors for login button
      const buttonSelectors = [
        'button[type="submit"]',
        'input[type="submit"]',
        'button:contains("Sign In")',
        'button:contains("Login")',
        'button:contains("Submit")',
        'button:contains("Log In")',
        ".login-button",
        ".submit-button",
        "#login-button",
        "#submit-button",
      ];

      let loginButton = null;
      for (const selector of buttonSelectors) {
        try {
          loginButton = await page.$(selector);
          if (loginButton) {
            console.log(`Found login button with selector: ${selector}`);
            break;
          }
        } catch (e) {
          continue;
        }
      }

      if (!loginButton) {
        // Log all buttons on the page for debugging
        const allButtons = await page.$$eval(
          'button, input[type="submit"]',
          (buttons) =>
            buttons.map((button) => ({
              type: button.type,
              text: button.textContent ? button.textContent.trim() : "",
              className: button.className,
              id: button.id,
            }))
        );
        console.log("All buttons found:", allButtons);

        // Try to find any button that could be a submit button
        const allButtonsElements = await page.$$(
          'button, input[type="submit"]'
        );
        if (allButtonsElements.length > 0) {
          console.log("Trying first button as login button...");
          loginButton = allButtonsElements[0];
        } else {
          throw new Error("Login button not found");
        }
      }

      console.log("Submitting login form...");
      await loginButton.click();

      // Wait for navigation after login with better error handling
      try {
        await page.waitForNavigation({
          waitUntil: "networkidle2",
          timeout: 30000,
        });
      } catch (navError) {
        console.log("Navigation timeout, checking current state...");
      }

      // Take another screenshot after login attempt
      await page.screenshot({ path: "after-login.png", fullPage: true });
      console.log("Screenshot saved as after-login.png");

      // Check if login was successful by looking for dashboard or error messages
      const finalUrl = page.url();
      const finalPageTitle = await page.title();
      console.log("Current URL after login:", finalUrl);
      console.log("Page title after login:", finalPageTitle);

      // Look for common error indicators
      const errorSelectors = [
        'div[class*="error"]',
        'div[class*="alert"]',
        'span[class*="error"]',
        ".error-message",
        ".alert-danger",
        ".validation-error",
        ".login-error",
        '[role="alert"]',
      ];

      let loginError = null;
      for (const selector of errorSelectors) {
        try {
          const errorElement = await page.$(selector);
          if (errorElement) {
            const errorText = await page.evaluate(
              (el) => el.textContent,
              errorElement
            );
            if (errorText && errorText.trim()) {
              loginError = errorText.trim();
              console.log(`Found error message: ${loginError}`);
              break;
            }
          }
        } catch (e) {
          continue;
        }
      }

      if (loginError) {
        throw new Error(`Login failed: ${loginError}`);
      }

      // If we're still on the login page, login likely failed
      if (
        finalUrl.includes("MemberSignIn") ||
        finalUrl.includes("login") ||
        finalUrl.includes("signin")
      ) {
        // Check if there are any visible error messages we missed
        const visibleErrors = await page.$$eval("*", (elements) =>
          elements
            .filter((el) => {
              const text = el.textContent ? el.textContent.toLowerCase() : "";
              return (
                text.includes("error") ||
                text.includes("invalid") ||
                text.includes("incorrect") ||
                text.includes("failed")
              );
            })
            .map((el) => (el.textContent ? el.textContent.trim() : ""))
            .filter((text) => text && text.length > 0)
        );

        if (visibleErrors.length > 0) {
          throw new Error(
            `Login failed - still on login page. Possible errors: ${visibleErrors.join(
              ", "
            )}`
          );
        } else {
          throw new Error("Login failed - still on login page");
        }
      }

      console.log("Login successful!");

      // Update execution with success
      await AutomationService.updateExecution(executionId, "success", {
        login_successful: true,
        final_url: finalUrl,
        execution_time: new Date().toISOString(),
      });

      return {
        success: true,
        message: "Automation executed successfully",
        executionId,
        metadata: {
          login_successful: true,
          final_url: finalUrl,
          execution_time: new Date().toISOString(),
        },
      };
    } catch (error) {
      console.error("Automation execution failed:", error);

      // Update execution with failure
      if (executionId) {
        await AutomationService.updateExecution(
          executionId,
          "failed",
          null,
          error.message
        );
      }

      return {
        success: false,
        error: error.message,
        executionId,
      };
    } finally {
      // Close browser
      if (browser) {
        await browser.close();
      }
    }
  }
}

export default PuppeteerExecutor;
