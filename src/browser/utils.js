import { createBrowser, createPage } from "./config.js";

export class BrowserAutomation {
  constructor() {
    this.browser = null;
    this.page = null;
  }

  async init() {
    this.browser = await createBrowser();
    this.page = await createPage(this.browser);
    return this;
  }

  async navigateTo(url) {
    if (!this.page) throw new Error("Browser not initialized");
    const timeout = parseInt(process.env.BROWSER_TIMEOUT) || 30000;
    await this.page.goto(url, {
      waitUntil: "networkidle2",
      timeout: timeout,
    });
  }

  async waitForElement(selector, timeout = 10000) {
    if (!this.page) throw new Error("Browser not initialized");
    return await this.page.waitForSelector(selector, { timeout });
  }

  async click(selector) {
    if (!this.page) throw new Error("Browser not initialized");
    await this.page.waitForSelector(selector);
    await this.page.click(selector);
  }

  async type(selector, text) {
    if (!this.page) throw new Error("Browser not initialized");
    await this.page.waitForSelector(selector);
    await this.page.type(selector, text, { delay: 100 });
  }

  async selectOption(selector, value) {
    if (!this.page) throw new Error("Browser not initialized");
    await this.page.waitForSelector(selector);
    await this.page.select(selector, value);
  }

  async getText(selector) {
    if (!this.page) throw new Error("Browser not initialized");
    await this.page.waitForSelector(selector);
    return await this.page.$eval(selector, (el) => el.textContent);
  }

  async getValue(selector) {
    if (!this.page) throw new Error("Browser not initialized");
    await this.page.waitForSelector(selector);
    return await this.page.$eval(selector, (el) => el.value);
  }

  async screenshot(path) {
    if (!this.page) throw new Error("Browser not initialized");
    return await this.page.screenshot({ path, fullPage: true });
  }

  async waitForNavigation() {
    if (!this.page) throw new Error("Browser not initialized");
    return await this.page.waitForNavigation({ waitUntil: "networkidle2" });
  }

  async evaluate(fn) {
    if (!this.page) throw new Error("Browser not initialized");
    return await this.page.evaluate(fn);
  }

  async close() {
    if (this.browser) {
      await this.browser.close();
    }
  }
}

export default BrowserAutomation;
