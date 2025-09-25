import puppeteer from "puppeteer-extra";
import StealthPlugin from "puppeteer-extra-plugin-stealth";
import AdblockerPlugin from "puppeteer-extra-plugin-adblocker";
import AnonymizeUAPlugin from "puppeteer-extra-plugin-anonymize-ua";
import UserDataDirPlugin from "puppeteer-extra-plugin-user-data-dir";
import { AutomationService } from "./automation.js";

// Add stealth plugin to avoid detection
puppeteer.use(StealthPlugin());

// Add adblocker to improve performance
puppeteer.use(AdblockerPlugin({ blockTrackers: true }));

// Anonymize user agent
puppeteer.use(AnonymizeUAPlugin());

// Use user data directory for session persistence
puppeteer.use(UserDataDirPlugin());

export class PuppeteerExecutor {
  static async executeAutomation(automationId, userId) {
    let browser = null;
    let executionId = null;
    const executionLog = [];
    const startTime = new Date().toISOString();

    const logStep = (step, details = {}) => {
      const timestamp = new Date().toISOString();
      const logEntry = {
        timestamp,
        step,
        details,
      };
      executionLog.push(logEntry);
      console.log(`[${timestamp}] ${step}:`, details);
    };

    try {
      // Create execution record
      logStep("Creating execution record", { automationId, userId });
      const executionResult = await AutomationService.createExecution(
        automationId,
        {
          triggered_by: "manual",
          triggered_at: startTime,
          steps: executionLog,
        }
      );

      if (!executionResult.success) {
        throw new Error(
          `Failed to create execution record: ${executionResult.error}`
        );
      }

      executionId = executionResult.execution.id;
      logStep("Execution record created", { executionId });

      // Update execution status to running
      await AutomationService.updateExecution(executionId, "running", {
        steps: executionLog,
      });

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

      logStep("Automation details retrieved", {
        name: automation.name,
        target_class: automation.target_class_name,
        username: automation.booking_username,
      });

      // Launch browser with stealth configuration
      logStep("Launching browser", { headless: true });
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
      await page.setViewport({ width: 1366, height: 768 });
      logStep("Browser launched successfully", { viewport: "1366x768" });

      // Navigate to login page
      const loginUrl =
        "https://cityofsydneyleisure.perfectmind.com/38044/MemberRegistration/MemberSignIn";
      logStep("Navigating to login page", { url: loginUrl });
      await page.goto(loginUrl, { waitUntil: "networkidle2", timeout: 30000 });

      // Create execution-specific folder for screenshots
      const fs = await import("fs");
      const path = await import("path");
      const screenshotsDir = path.default.join(
        "assets",
        "screenshots",
        `execution-${executionId}`
      );

      // Ensure the directory exists
      if (!fs.default.existsSync(screenshotsDir)) {
        fs.default.mkdirSync(screenshotsDir, { recursive: true });
      }

      const loginScreenshotPath = path.default.join(
        screenshotsDir,
        "login-page.png"
      );
      await page.screenshot({ path: loginScreenshotPath, fullPage: true });
      logStep("Screenshot captured", {
        filename: "login-page.png",
        path: loginScreenshotPath,
      });

      // Wait a bit for the page to fully load
      await new Promise((resolve) => setTimeout(resolve, 3000));

      // Get page title and URL for debugging
      const pageTitle = await page.title();
      const currentUrl = page.url();
      logStep("Page loaded", {
        title: pageTitle,
        url: currentUrl,
      });

      // Find email input field with multiple selectors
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
      let emailSelector = null;
      for (const selector of emailSelectors) {
        try {
          emailInput = await page.$(selector);
          if (emailInput) {
            emailSelector = selector;
            break;
          }
        } catch (e) {
          continue;
        }
      }

      if (!emailInput) {
        // Fallback: try to find any text input
        const allInputs = await page.$$eval("input", (inputs) =>
          inputs.map((input) => ({
            type: input.type,
            name: input.name,
            id: input.id,
            placeholder: input.placeholder,
            className: input.className,
          }))
        );
        logStep("Email input not found with standard selectors", {
          availableInputs: allInputs,
        });

        const textInputs = await page.$$('input[type="text"]');
        if (textInputs.length > 0) {
          emailInput = textInputs[0];
          emailSelector = "first text input (fallback)";
          logStep("Using fallback email input", { selector: emailSelector });
        } else {
          throw new Error("Email input field not found");
        }
      } else {
        logStep("Email input found", { selector: emailSelector });
      }

      // Find password input field with multiple selectors
      const passwordSelectors = [
        'input[type="password"]',
        'input[name="password"]',
        'input[id*="password"]',
        "#password",
        ".password-input",
      ];

      let passwordInput = null;
      let passwordSelector = null;
      for (const selector of passwordSelectors) {
        try {
          passwordInput = await page.$(selector);
          if (passwordInput) {
            passwordSelector = selector;
            break;
          }
        } catch (e) {
          continue;
        }
      }

      if (!passwordInput) {
        // Fallback: try to find any input that's not the email input
        const allInputs = await page.$$("input");
        const nonEmailInputs = allInputs.filter(async (input, index) => {
          if (index === 0) return false; // Skip first input (likely email)
          const type = await page.evaluate((el) => el.type, input);
          return type !== "email" && type !== "text";
        });

        if (nonEmailInputs.length > 0) {
          passwordInput = nonEmailInputs[0];
          passwordSelector = "second input (fallback)";
          logStep("Using fallback password input", {
            selector: passwordSelector,
          });
        } else {
          throw new Error("Password input field not found");
        }
      } else {
        logStep("Password input found", { selector: passwordSelector });
      }

      // Find login button with multiple selectors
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
      let buttonSelector = null;
      for (const selector of buttonSelectors) {
        try {
          loginButton = await page.$(selector);
          if (loginButton) {
            buttonSelector = selector;
            break;
          }
        } catch (e) {
          continue;
        }
      }

      if (!loginButton) {
        // Fallback: try to find any button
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
        logStep("Login button not found with standard selectors", {
          availableButtons: allButtons,
        });

        const allButtonsElements = await page.$$(
          'button, input[type="submit"]'
        );
        if (allButtonsElements.length > 0) {
          loginButton = allButtonsElements[0];
          buttonSelector = "first button (fallback)";
          logStep("Using fallback login button", { selector: buttonSelector });
        } else {
          throw new Error("Login button not found");
        }
      } else {
        logStep("Login button found", { selector: buttonSelector });
      }

      // Fill in credentials
      logStep("Filling in credentials", {
        username: automation.booking_username,
        passwordLength: automation.booking_password.length,
      });

      // Clear and fill email field
      await emailInput.click({ clickCount: 3 }); // Select all text
      await emailInput.type(automation.booking_username);

      // Clear and fill password field
      await passwordInput.click({ clickCount: 3 }); // Select all text
      await passwordInput.type(automation.booking_password);

      logStep("Credentials filled", { step: "form_filled" });

      // Submit form
      logStep("Submitting login form");
      await loginButton.click();

      // Wait for navigation after login
      try {
        await page.waitForNavigation({
          waitUntil: "networkidle2",
          timeout: 30000,
        });
        logStep("Navigation completed", { status: "success" });
      } catch (navError) {
        logStep("Navigation timeout", { error: navError.message });
      }

      // Take another screenshot after login attempt
      const afterLoginScreenshotPath = path.default.join(
        screenshotsDir,
        "after-login.png"
      );
      await page.screenshot({ path: afterLoginScreenshotPath, fullPage: true });
      logStep("Post-login screenshot captured", {
        filename: "after-login.png",
        path: afterLoginScreenshotPath,
      });

      // Check if login was successful
      const finalUrl = page.url();
      const finalPageTitle = await page.title();
      logStep("Post-login page analysis", {
        url: finalUrl,
        title: finalPageTitle,
      });

      // Check for error messages - only look for visible, relevant errors
      const errorSelectors = [
        'div[class*="error"]:not([style*="display: none"])',
        'div[class*="alert"]:not([style*="display: none"])',
        'span[class*="error"]:not([style*="display: none"])',
        ".error-message:not([style*='display: none'])",
        ".alert-danger:not([style*='display: none'])",
        ".login-error:not([style*='display: none'])",
        '[role="alert"]:not([style*="display: none"])',
      ];

      let loginError = null;
      for (const selector of errorSelectors) {
        try {
          const errorElement = await page.$(selector);
          if (errorElement) {
            // Check if the element is actually visible
            const isVisible = await page.evaluate((el) => {
              const style = window.getComputedStyle(el);
              return (
                style.display !== "none" &&
                style.visibility !== "hidden" &&
                style.opacity !== "0" &&
                el.offsetWidth > 0 &&
                el.offsetHeight > 0
              );
            }, errorElement);

            if (isVisible) {
              const errorText = await page.evaluate(
                (el) => el.textContent,
                errorElement
              );
              if (errorText && errorText.trim()) {
                loginError = errorText.trim();
                logStep("Visible error message found", {
                  error: loginError,
                  selector,
                });
                break;
              }
            }
          }
        } catch (e) {
          continue;
        }
      }

      if (loginError) {
        throw new Error(`Login failed: ${loginError}`);
      }

      // Check if login was successful by comparing URLs
      const initialUrl =
        "https://cityofsydneyleisure.perfectmind.com/38044/MemberRegistration/MemberSignIn";
      const isStillOnLoginPage =
        finalUrl.includes("MemberSignIn") ||
        finalUrl.includes("login") ||
        finalUrl.includes("signin");

      logStep("Login status check", {
        initialUrl,
        finalUrl,
        isStillOnLoginPage,
        urlChanged: finalUrl !== initialUrl,
      });

      if (isStillOnLoginPage) {
        // We're still on the login page, so login likely failed
        // Look for visible error messages on the page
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

      logStep("Login successful", {
        finalUrl,
        finalTitle: finalPageTitle,
      });

      // Navigate to class booking page
      const classBookingUrl =
        "https://cityofsydneyleisure.perfectmind.com/38044/Clients/BookMe4BookingPages/Classes?widgetId=2fcfcd14-ad73-4325-ba9c-c0c27436192b&calendarId=819c55aa-be84-4007-8187-33e973bcc8bd&singleCalendarWidget=False";
      logStep("Navigating to class booking page", { url: classBookingUrl });
      await page.goto(classBookingUrl, {
        waitUntil: "networkidle2",
        timeout: 30000,
      });

      // Wait for page to load
      await new Promise((resolve) => setTimeout(resolve, 3000));

      // Search for target class name
      const targetClassName = automation.target_class_name;
      logStep("Searching for target class", { targetClassName });

      let classFound = false;
      let loadMoreAttempts = 0;
      const maxLoadMoreAttempts = 5;

      while (!classFound && loadMoreAttempts < maxLoadMoreAttempts) {
        // Look for the target class name on the page
        const classElements = await page.$$eval("*", (elements) =>
          elements
            .filter((el) => {
              const text = el.textContent ? el.textContent.trim() : "";
              return text.includes("360 Strength") || text.includes("Book");
            })
            .map((el) => ({
              text: el.textContent ? el.textContent.trim() : "",
              tagName: el.tagName,
              className: el.className,
            }))
        );

        logStep("Found class-related elements", {
          count: classElements.length,
          elements: classElements.slice(0, 5), // Log first 5 elements
        });

        // Check if target class is found
        const targetClassElement = classElements.find((el) =>
          el.text.includes(targetClassName)
        );

        if (targetClassElement) {
          logStep("Target class found", {
            targetClassName,
            elementText: targetClassElement.text,
          });
          classFound = true;
          break;
        }

        // If not found, try to click "Load More" button
        const loadMoreButton = await page.evaluateHandle(() => {
          const buttons = Array.from(document.querySelectorAll("a, button"));
          return buttons.find(
            (btn) =>
              btn.textContent &&
              btn.textContent.toLowerCase().includes("load more")
          );
        });

        if (loadMoreButton) {
          loadMoreAttempts++;
          logStep("Clicking Load More button", { attempt: loadMoreAttempts });

          try {
            await loadMoreButton.click();
            await page.waitForTimeout(3000); // Wait for new content to load
          } catch (error) {
            logStep("Error clicking Load More", { error: error.message });
            break;
          }
        } else {
          logStep("Load More button not found", { attempt: loadMoreAttempts });
          break;
        }
      }

      if (!classFound) {
        logStep("Target class not found after all attempts", {
          targetClassName,
          loadMoreAttempts,
        });
        throw new Error(
          `Target class "${targetClassName}" not found after ${loadMoreAttempts} load more attempts`
        );
      }

      // Take screenshot of class booking page
      const classBookingScreenshotPath = path.default.join(
        screenshotsDir,
        "class-booking-page.png"
      );
      await page.screenshot({
        path: classBookingScreenshotPath,
        fullPage: true,
      });
      logStep("Class booking page screenshot captured", {
        filename: "class-booking-page.png",
        path: classBookingScreenshotPath,
      });

      const endTime = new Date().toISOString();
      // Get final page info after class booking navigation
      const finalClassBookingUrl = page.url();
      const finalClassBookingTitle = await page.title();

      logStep("Class booking page loaded", {
        url: finalClassBookingUrl,
        title: finalClassBookingTitle,
        classFound: true,
        loadMoreAttempts,
      });

      const executionMetadata = {
        login_successful: true,
        class_found: true,
        target_class: targetClassName,
        final_url: finalClassBookingUrl,
        final_title: finalClassBookingTitle,
        execution_time: endTime,
        duration_seconds: Math.round(
          (new Date(endTime) - new Date(startTime)) / 1000
        ),
        steps: executionLog,
        screenshots: [
          `execution-${executionId}/login-page.png`,
          `execution-${executionId}/after-login.png`,
          `execution-${executionId}/class-booking-page.png`,
        ],
        form_elements: {
          email_selector: emailSelector,
          password_selector: passwordSelector,
          button_selector: buttonSelector,
        },
        class_search: {
          target_class: targetClassName,
          class_found: true,
          load_more_attempts: loadMoreAttempts,
        },
      };

      // Update execution with success
      await AutomationService.updateExecution(
        executionId,
        "success",
        executionMetadata
      );

      return {
        success: true,
        message: "Automation executed successfully",
        executionId,
        metadata: executionMetadata,
      };
    } catch (error) {
      console.error("Automation execution failed:", error);

      const endTime = new Date().toISOString();
      const executionMetadata = {
        login_successful: false,
        error_message: error.message,
        execution_time: endTime,
        duration_seconds: Math.round(
          (new Date(endTime) - new Date(startTime)) / 1000
        ),
        steps: executionLog,
        screenshots: [
          `execution-${executionId}/login-page.png`,
          `execution-${executionId}/after-login.png`,
          `execution-${executionId}/class-booking-page.png`,
        ],
      };

      // Update execution with failure
      if (executionId) {
        await AutomationService.updateExecution(
          executionId,
          "failed",
          executionMetadata,
          error.message
        );
      }

      return {
        success: false,
        error: error.message,
        executionId,
        metadata: executionMetadata,
      };
    } finally {
      if (browser) {
        await browser.close();
        logStep("Browser closed");
      }
    }
  }
}
