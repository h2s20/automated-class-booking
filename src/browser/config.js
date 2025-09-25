import puppeteer from "puppeteer-extra";
import StealthPlugin from "puppeteer-extra-plugin-stealth";
import UserDataDirPlugin from "puppeteer-extra-plugin-user-data-dir";
import AnonymizeUAPlugin from "puppeteer-extra-plugin-anonymize-ua";
import BlockResourcesPlugin from "puppeteer-extra-plugin-block-resources";
import AdblockerPlugin from "puppeteer-extra-plugin-adblocker";

// Configure stealth plugin
puppeteer.use(StealthPlugin());

// Configure user data directory for persistent sessions
puppeteer.use(
  UserDataDirPlugin({
    userDataDir: "./browser-data",
  })
);

// Configure anonymize user agent
puppeteer.use(AnonymizeUAPlugin());

// Block unnecessary resources for faster loading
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

// Configure adblocker
puppeteer.use(
  AdblockerPlugin({
    blockTrackers: true,
    blockTrackersAndAnnoyances: true,
  })
);

export const getBrowserConfig = () => ({
  headless: process.env.BROWSER_HEADLESS === "true" || false,
  args: [
    "--no-sandbox",
    "--disable-setuid-sandbox",
    "--disable-dev-shm-usage",
    "--disable-accelerated-2d-canvas",
    "--no-first-run",
    "--no-zygote",
    "--disable-gpu",
    "--disable-features=VizDisplayCompositor",
    "--disable-background-timer-throttling",
    "--disable-backgrounding-occluded-windows",
    "--disable-renderer-backgrounding",
    "--disable-field-trial-config",
    "--disable-back-forward-cache",
    "--disable-ipc-flooding-protection",
    "--enable-features=NetworkService,NetworkServiceLogging",
    "--force-color-profile=srgb",
    "--metrics-recording-only",
    "--use-mock-keychain",
    "--disable-extensions-except",
    "--disable-plugins-discovery",
    "--disable-default-apps",
    "--disable-sync",
    "--disable-translate",
    "--hide-scrollbars",
    "--mute-audio",
    "--no-default-browser-check",
    "--no-pings",
    "--password-store=basic",
    "--use-mock-keychain",
    "--disable-component-extensions-with-background-pages",
    "--disable-background-networking",
    "--disable-default-apps",
    "--disable-sync",
    "--disable-translate",
    "--hide-scrollbars",
    "--mute-audio",
    "--no-default-browser-check",
    "--no-pings",
    "--password-store=basic",
    "--use-mock-keychain",
  ],
  ignoreDefaultArgs: ["--enable-automation"],
  ignoreHTTPSErrors: true,
  defaultViewport: {
    width: 1366,
    height: 768,
    deviceScaleFactor: 1,
    isMobile: false,
    hasTouch: false,
    isLandscape: true,
  },
});

export const createBrowser = async () => {
  const config = getBrowserConfig();
  return await puppeteer.launch(config);
};

export const createPage = async (browser) => {
  const page = await browser.newPage();

  // Set realistic user agent
  await page.setUserAgent(
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
  );

  // Set extra headers
  await page.setExtraHTTPHeaders({
    "Accept-Language": "en-US,en;q=0.9",
    "Accept-Encoding": "gzip, deflate, br",
    Accept:
      "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,image/apng,*/*;q=0.8",
    "Upgrade-Insecure-Requests": "1",
    "Cache-Control": "max-age=0",
  });

  // Set viewport
  await page.setViewport({
    width: 1366,
    height: 768,
    deviceScaleFactor: 1,
  });

  return page;
};

export default { createBrowser, createPage, getBrowserConfig };
