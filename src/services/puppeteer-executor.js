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
    const capturedScreenshots = [];
    const failedScreenshots = [];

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

    // Helper function to take screenshots with error handling
    const takeScreenshot = async (
      page,
      screenshotPath,
      filename,
      description
    ) => {
      try {
        await page.screenshot({
          path: screenshotPath,
          fullPage: true,
        });
        logStep(`${description} screenshot captured successfully`, {
          filename,
          path: screenshotPath,
        });
        capturedScreenshots.push({
          filename,
          path: screenshotPath,
          description,
        });
        return { success: true, filename, path: screenshotPath };
      } catch (error) {
        logStep(`Failed to capture ${description} screenshot`, {
          filename,
          error: error.message,
        });
        failedScreenshots.push({
          filename,
          error: error.message,
          description,
        });
        return { success: false, filename, error: error.message };
      }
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

      // Update execution status to running (don't send steps yet, they're incomplete)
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
      await takeScreenshot(
        page,
        loginScreenshotPath,
        "login-page.png",
        "Login page"
      );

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
      await takeScreenshot(
        page,
        afterLoginScreenshotPath,
        "after-login.png",
        "After login"
      );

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
      const maxLoadMoreAttempts = 10; // Increased to handle more load more clicks

      while (!classFound && loadMoreAttempts < maxLoadMoreAttempts) {
        // Look for the target class name using specific selectors for the booking system
        const classRows = await page.$$eval("tr.bm-class-row", (rows) =>
          rows.map((row) => {
            const classTitleElement = row.querySelector(
              ".bm-event-description"
            );
            const timeElement = row.querySelector(".anchor span");
            const locationElement = row.querySelector(".location-block span");
            const spotsElement = row.querySelector(".bm-spots-left-label span");
            const bookButton = row.querySelector(
              'input[type="button"][value="Book Now"], .bm-button, .bm-book-button'
            );

            return {
              classTitle: classTitleElement
                ? classTitleElement.textContent.trim()
                : "",
              time: timeElement ? timeElement.textContent.trim() : "",
              location: locationElement
                ? locationElement.textContent.trim()
                : "",
              spotsLeft: spotsElement ? spotsElement.textContent.trim() : "",
              bookButtonId: bookButton ? bookButton.id : "",
              bookButtonValue: bookButton ? bookButton.value : "",
              rowHtml: row.outerHTML.substring(0, 200) + "...", // First 200 chars for debugging
            };
          })
        );

        logStep("Found class rows", {
          count: classRows.length,
          classes: classRows.map((c) => ({
            title: c.classTitle,
            time: c.time,
            spotsLeft: c.spotsLeft,
          })),
        });

        // Check if target class is found in any of the rows
        const targetClassRow = classRows.find((row) =>
          row.classTitle.toLowerCase().includes(targetClassName.toLowerCase())
        );

        if (targetClassRow) {
          logStep("Target class found", {
            targetClassName,
            foundClass: targetClassRow.classTitle,
            time: targetClassRow.time,
            location: targetClassRow.location,
            spotsLeft: targetClassRow.spotsLeft,
            bookButtonId: targetClassRow.bookButtonId,
          });

          // Check if the class has spots available
          if (targetClassRow.spotsLeft) {
            // Parse the spots left text to check if it's actually 0
            const spotsMatch = targetClassRow.spotsLeft.match(/(\d+)\s*spot/i);
            const spotsNumber = spotsMatch ? parseInt(spotsMatch[1]) : null;

            if (
              spotsNumber === 0 ||
              targetClassRow.spotsLeft.toLowerCase().includes("no spots") ||
              targetClassRow.spotsLeft.toLowerCase().includes("full")
            ) {
              logStep("Class found but no spots available", {
                spotsLeft: targetClassRow.spotsLeft,
              });
              throw new Error(
                `Class "${targetClassName}" found but no spots available`
              );
            } else {
              logStep("Class found with available spots", {
                spotsLeft: targetClassRow.spotsLeft,
                spotsNumber: spotsNumber,
              });
            }
          }

          // Mark class as found - the booking will be handled after the loop
          classFound = true;
          break;
        }

        // If not found, try to click "Load More" button using specific selector
        const loadMoreButton = await page.$("#load-more.bm-box-title");

        if (!loadMoreButton) {
          // Fallback to generic load more search
          const fallbackLoadMore = await page.evaluateHandle(() => {
            const buttons = Array.from(document.querySelectorAll("a, button"));
            return buttons.find(
              (btn) =>
                btn.textContent &&
                btn.textContent.toLowerCase().includes("load more")
            );
          });

          if (fallbackLoadMore && fallbackLoadMore.asElement) {
            loadMoreAttempts++;
            logStep("Clicking Load More button (fallback selector)", {
              attempt: loadMoreAttempts,
            });

            try {
              // Use evaluate to click the button to avoid potential page script errors
              const element = fallbackLoadMore.asElement();
              await page.evaluate((el) => el.click(), element);
              logStep("Load More button clicked, waiting for new content", {
                attempt: loadMoreAttempts,
              });

              // Wait for new content to load by checking if new rows appear
              const initialRows = await page.$$("tr.bm-class-row");
              let previousRowCount = initialRows.length;
              let attempts = 0;
              const maxWaitAttempts = 10;

              while (attempts < maxWaitAttempts) {
                await new Promise((resolve) => setTimeout(resolve, 1000));
                const currentRows = await page.$$("tr.bm-class-row");
                const currentRowCount = currentRows.length;

                if (currentRowCount > previousRowCount) {
                  logStep("New content loaded", {
                    previousRows: previousRowCount,
                    currentRows: currentRowCount,
                  });
                  break;
                }

                previousRowCount = currentRowCount;
                attempts++;
              }

              if (attempts >= maxWaitAttempts) {
                logStep("Timeout waiting for new content", {
                  attempt: loadMoreAttempts,
                });
              }
            } catch (error) {
              logStep("Error clicking Load More (fallback)", {
                error: error.message,
              });
              break;
            }
          } else {
            logStep("Load More button not found", {
              attempt: loadMoreAttempts,
            });
            break;
          }
        } else {
          loadMoreAttempts++;
          logStep("Clicking Load More button", { attempt: loadMoreAttempts });

          try {
            // Use evaluate to click the button to avoid potential page script errors
            await page.evaluate((btn) => btn.click(), loadMoreButton);
            logStep("Load More button clicked, waiting for new content", {
              attempt: loadMoreAttempts,
            });

            // Wait for new content to load by checking if new rows appear
            const initialRows = await page.$$("tr.bm-class-row");
            let previousRowCount = initialRows.length;
            let attempts = 0;
            const maxWaitAttempts = 10;

            while (attempts < maxWaitAttempts) {
              await new Promise((resolve) => setTimeout(resolve, 1000));
              const currentRows = await page.$$("tr.bm-class-row");
              const currentRowCount = currentRows.length;

              if (currentRowCount > previousRowCount) {
                logStep("New content loaded", {
                  previousRows: previousRowCount,
                  currentRows: currentRowCount,
                });
                break;
              }

              previousRowCount = currentRowCount;
              attempts++;
            }

            if (attempts >= maxWaitAttempts) {
              logStep("Timeout waiting for new content", {
                attempt: loadMoreAttempts,
              });
            }
          } catch (error) {
            logStep("Error clicking Load More", { error: error.message });
            break;
          }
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

      // Click the Book Now button for the found class
      logStep("Clicking Book Now button for the target class", {
        targetClassName,
      });

      try {
        // Find the Book Now button for the specific class
        const bookNowButton = await page.evaluate((className) => {
          const rows = document.querySelectorAll("tr.bm-class-row");
          for (const row of rows) {
            const titleElement = row.querySelector(".bm-event-description");
            if (titleElement && titleElement.textContent.trim() === className) {
              // Find the Book Now button in this row
              const button = row.querySelector('input[value="Book Now"]');
              if (button) {
                button.click();
                return true;
              }
            }
          }
          return false;
        }, targetClassName);

        if (!bookNowButton) {
          throw new Error("Book Now button not found for the target class");
        }

        logStep("Book Now button clicked, waiting for navigation");

        // Wait for navigation to the booking page
        await page.waitForNavigation({
          waitUntil: "networkidle2",
          timeout: 30000,
        });

        logStep("Navigated to booking page");

        // Take screenshot of the booking page
        const bookingPageScreenshotPath = path.default.join(
          screenshotsDir,
          "booking-details-page.png"
        );
        await takeScreenshot(
          page,
          bookingPageScreenshotPath,
          "booking-details-page.png",
          "Booking details page"
        );

        // Now click the Book Now button on the booking page
        logStep("Looking for Book Now button on booking details page");

        // Wait for the page to fully load
        await new Promise((resolve) => setTimeout(resolve, 2000));

        // Try multiple selectors for the Book Now button, including the specific #bookEventButton
        const bookingPageButtonSelectors = [
          '#bookEventButton',
          'a.bm-book-button',
          '.bm-button.bm-book-button',
          'input[value="Book Now"]',
          'button:contains("Book Now")',
          '.bm-button:contains("Book Now")',
          'input[type="button"][value="Book Now"]',
          'input[type="submit"][value="Book Now"]',
        ];

        let finalBookButtonClicked = false;
        for (const selector of bookingPageButtonSelectors) {
          try {
            const button = await page.$(selector);
            if (button) {
              // Check if it's a link (anchor tag) or button
              const tagName = await page.evaluate(el => el.tagName.toLowerCase(), button);

              if (tagName === 'a') {
                // For anchor tags, we need to click them differently
                await page.evaluate((el) => el.click(), button);
              } else {
                await page.evaluate((el) => el.click(), button);
              }

              finalBookButtonClicked = true;
              logStep("Final Book Now button clicked", { selector, tagName });
              break;
            }
          } catch (e) {
            continue;
          }
        }

        if (!finalBookButtonClicked) {
          // Fallback: try to find any element with "Book Now" text
          finalBookButtonClicked = await page.evaluate(() => {
            // First try the specific ID
            const bookEventBtn = document.getElementById('bookEventButton');
            if (bookEventBtn) {
              bookEventBtn.click();
              return true;
            }

            // Then try other elements
            const elements = Array.from(
              document.querySelectorAll(
                'a, button, input[type="button"], input[type="submit"]'
              )
            );
            const bookElement = elements.find(
              (el) =>
                el.textContent?.toLowerCase().includes("book now") ||
                el.value?.toLowerCase().includes("book now")
            );
            if (bookElement) {
              bookElement.click();
              return true;
            }
            return false;
          });

          if (finalBookButtonClicked) {
            logStep("Final Book Now button clicked (fallback)");
          }
        }

        if (finalBookButtonClicked) {
          // Wait for navigation or page change
          try {
            await page.waitForNavigation({
              waitUntil: "networkidle2",
              timeout: 10000,
            });
          } catch (navError) {
            // Navigation might not happen if it's a SPA
            await new Promise((resolve) => setTimeout(resolve, 3000));
          }

          // Take screenshot of the final booking confirmation page
          const finalBookingScreenshotPath = path.default.join(
            screenshotsDir,
            "booking-confirmation-page.png"
          );
          await takeScreenshot(
            page,
            finalBookingScreenshotPath,
            "booking-confirmation-page.png",
            "Final booking confirmation page"
          );

          // Check for "booking unavailable" message
          const bookingUnavailable = await page.evaluate(() => {
            const pageText = document.body?.innerText || "";
            const unavailableMessages = [
              "booking is currently unavailable",
              "registration may not have opened yet",
              "please try again later",
              "booking unavailable",
              "not available for booking",
              "registration not open"
            ];

            const lowerPageText = pageText.toLowerCase();
            for (const msg of unavailableMessages) {
              if (lowerPageText.includes(msg)) {
                return true;
              }
            }
            return false;
          });

          if (bookingUnavailable) {
            logStep("Booking unavailable - registration not open yet", {
              status: "try_again_later",
              message: "Booking is currently unavailable. Registration may not have opened yet."
            });

            // Don't throw error, just mark the status
            // We want to complete the execution with "try_again_later" status
            // not fail it
          } else {
            // Check for successful booking confirmation
            const bookingConfirmed = await page.evaluate(() => {
              const pageText = document.body?.innerText || "";
              const confirmationMessages = [
                "booking confirmed",
                "successfully booked",
                "reservation complete",
                "thank you for booking",
                "booking successful",
                "you are booked"
              ];

              const lowerPageText = pageText.toLowerCase();
              for (const msg of confirmationMessages) {
                if (lowerPageText.includes(msg)) {
                  return true;
                }
              }
              return false;
            });

            if (bookingConfirmed) {
              logStep("Booking confirmed successfully!", {
                status: "success",
                message: "Class booking completed successfully"
              });
            } else {
              logStep("Booking page loaded - status unclear", {
                status: "unknown",
                message: "Check screenshot for booking status"
              });
            }
          }
        } else {
          logStep(
            "Warning: Could not find final Book Now button on booking details page"
          );
        }
      } catch (error) {
        logStep("Error during booking process", { error: error.message });
        throw error;
      }

      const endTime = new Date().toISOString();
      // Get final page info after booking process
      const finalClassBookingUrl = page.url();
      const finalClassBookingTitle = await page.title();

      logStep("Booking process completed", {
        url: finalClassBookingUrl,
        title: finalClassBookingTitle,
        classFound: true,
        loadMoreAttempts,
      });

      // Determine booking status based on execution results
      let bookingStatus = "unknown";
      let bookingMessage = "Booking status unclear - check screenshots";
      let executionStatus = "success"; // Default to success unless we find issues

      // Check if we have any specific booking status from the logs
      const lastSteps = executionLog.slice(-10);
      for (const step of lastSteps) {
        if (step.step.includes("Booking confirmed successfully")) {
          bookingStatus = "confirmed";
          bookingMessage = "Booking confirmed successfully";
          executionStatus = "success";
          break;
        } else if (step.step.includes("Booking unavailable - registration not open yet")) {
          bookingStatus = "try_again_later";
          bookingMessage = "Registration not yet open - try again later";
          executionStatus = "try_again_later";
          break;
        } else if (step.step.includes("Could not find final Book Now button")) {
          bookingStatus = "incomplete";
          bookingMessage = "Could not complete booking - button not found";
          executionStatus = "failed";
          break;
        }
      }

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
        screenshots_captured: capturedScreenshots.map((s) => ({
          filename: `execution-${executionId}/${s.filename}`,
          description: s.description,
        })),
        screenshots_failed: failedScreenshots.map((s) => ({
          filename: `execution-${executionId}/${s.filename}`,
          description: s.description,
          error: s.error,
        })),
        screenshots_attempted: [
          `execution-${executionId}/login-page.png`,
          `execution-${executionId}/after-login.png`,
          `execution-${executionId}/booking-details-page.png`,
          `execution-${executionId}/booking-confirmation-page.png`,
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
          booking_attempted: true,
          booking_successful: bookingStatus === "confirmed",
          booking_status: bookingStatus,
          booking_message: bookingMessage,
        },
      };

      // Update execution with determined status
      logStep("Updating execution status to completion", {
        executionStatus,
        totalSteps: executionLog.length,
        bookingStatus
      });

      const updateResult = await AutomationService.updateExecution(
        executionId,
        executionStatus,
        executionMetadata
      );

      if (!updateResult.success) {
        console.error("Failed to update execution status:", updateResult.error);
      }

      return {
        success: executionStatus !== "failed",
        message: bookingMessage,
        status: executionStatus,
        executionId,
        metadata: executionMetadata,
      };
    } catch (error) {
      console.error("Automation execution failed:", error);

      const endTime = new Date().toISOString();

      // Check if this is a "try again later" scenario
      const isBookingUnavailable = error.message.includes("BOOKING_UNAVAILABLE");
      const executionStatus = isBookingUnavailable ? "try_again_later" : "failed";

      const executionMetadata = {
        login_successful: executionLog.some(log => log.step.includes("Login successful")),
        error_message: error.message,
        execution_time: endTime,
        duration_seconds: Math.round(
          (new Date(endTime) - new Date(startTime)) / 1000
        ),
        steps: executionLog,
        screenshots_captured: capturedScreenshots.map((s) => ({
          filename: `execution-${executionId}/${s.filename}`,
          description: s.description,
        })),
        screenshots_failed: failedScreenshots.map((s) => ({
          filename: `execution-${executionId}/${s.filename}`,
          description: s.description,
          error: s.error,
        })),
        screenshots_attempted: [
          `execution-${executionId}/login-page.png`,
          `execution-${executionId}/after-login.png`,
          `execution-${executionId}/booking-details-page.png`,
          `execution-${executionId}/booking-confirmation-page.png`,
        ],
        booking_status: isBookingUnavailable ? "try_again_later" : "failed",
        booking_message: isBookingUnavailable
          ? "Registration not yet open - try again later"
          : error.message,
      };

      // Update execution with appropriate status
      if (executionId) {
        logStep("Updating execution status after error", {
          executionStatus,
          totalSteps: executionLog.length,
          error: error.message
        });

        const updateResult = await AutomationService.updateExecution(
          executionId,
          executionStatus,
          executionMetadata,
          error.message
        );

        if (!updateResult.success) {
          console.error("Failed to update execution status after error:", updateResult.error);
        }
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
