import BrowserAutomation from "./utils.js";

export class ClassBookingAutomation {
  constructor() {
    this.browser = new BrowserAutomation();
  }

  async init() {
    await this.browser.init();
    return this;
  }

  async bookClass(bookingDetails) {
    try {
      const { url, username, password, className, bookingTime } =
        bookingDetails;

      // Navigate to booking site
      await this.browser.navigateTo(url);

      // Login if required
      if (username && password) {
        await this.login(username, password);
      }

      // Navigate to class booking section
      await this.navigateToBookingSection();

      // Search for the class
      await this.searchForClass(className);

      // Select booking time
      await this.selectBookingTime(bookingTime);

      // Complete booking
      await this.completeBooking();

      console.log("Class booking completed successfully");
      return true;
    } catch (error) {
      console.error("Class booking failed:", error);
      return false;
    }
  }

  async login(username, password) {
    // Wait for login form
    await this.browser.waitForElement(
      'input[type="email"], input[name="username"], input[name="email"]'
    );

    // Fill username
    await this.browser.type(
      'input[type="email"], input[name="username"], input[name="email"]',
      username
    );

    // Fill password
    await this.browser.type('input[type="password"]', password);

    // Submit login
    await this.browser.click(
      'button[type="submit"], input[type="submit"], .login-button'
    );

    // Wait for navigation
    await this.browser.waitForNavigation();
  }

  async navigateToBookingSection() {
    // Look for common booking navigation elements
    const bookingSelectors = [
      'a[href*="book"]',
      'a[href*="class"]',
      'a[href*="schedule"]',
      ".booking-link",
      ".class-booking",
      'button:contains("Book Class")',
    ];

    for (const selector of bookingSelectors) {
      try {
        await this.browser.click(selector);
        await this.browser.waitForNavigation();
        break;
      } catch (error) {
        continue;
      }
    }
  }

  async searchForClass(className) {
    // Look for search input
    const searchSelectors = [
      'input[placeholder*="search"]',
      'input[placeholder*="class"]',
      'input[name="search"]',
      ".search-input",
    ];

    for (const selector of searchSelectors) {
      try {
        await this.browser.type(selector, className);
        await this.browser.click('button[type="submit"], .search-button');
        break;
      } catch (error) {
        continue;
      }
    }
  }

  async selectBookingTime(bookingTime) {
    // Look for time selection elements
    const timeSelectors = [
      `[data-time="${bookingTime}"]`,
      `[value="${bookingTime}"]`,
      `button:contains("${bookingTime}")`,
      `.time-slot:contains("${bookingTime}")`,
    ];

    for (const selector of timeSelectors) {
      try {
        await this.browser.click(selector);
        break;
      } catch (error) {
        continue;
      }
    }
  }

  async completeBooking() {
    // Look for booking confirmation elements
    const bookingSelectors = [
      'button:contains("Book")',
      'button:contains("Confirm")',
      'button:contains("Reserve")',
      ".book-button",
      ".confirm-booking",
    ];

    for (const selector of bookingSelectors) {
      try {
        await this.browser.click(selector);
        break;
      } catch (error) {
        continue;
      }
    }

    // Wait for confirmation
    await this.browser.waitForElement(
      ".success, .confirmation, .booking-confirmed"
    );
  }

  async close() {
    await this.browser.close();
  }
}

export default ClassBookingAutomation;
