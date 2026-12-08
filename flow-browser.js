/**
 * flow-browser.js
 * Browser automation for Google Flow AI (flow.google.com).
 * Uses Dev Shah's logged-in Chrome profile (~/.config/google-chrome/Profile 4 = devshah152004@gmail.com).
 * Headless=false by default so the user can complete login / CAPTCHA if needed.
 * Selectors are best-effort; Flow AI UI may change — adjust SELECTORS if needed.
 */

import { chromium } from "playwright";
import * as fs from "node:fs";
import * as path from "node:path";

const CHROME_DIR = "/home/devashah/.config/google-chrome";
const PROFILE = "Profile 4"; // Dev Shah profile -> gaia_name "Dev Shah", email devshah152004@gmail.com (matches your image)
const FLOW_URL = "https://flow.google.com";
const OUTPUT = path.join(process.cwd(), "output");
const CLIPS = path.join(OUTPUT, "clips");
fs.mkdirSync(CLIPS, { recursive: true });

const SELECTORS = {
  // Candidate selectors for Flow AI (order = try first). Update after first live run.
  promptInput: [
    'textarea[placeholder*="prompt" i]',
    'input[placeholder*="prompt" i]',
    'textarea[aria-label*="prompt" i]',
    'div[contenteditable="true"]',
    'textarea',
  ],
  imageRefInput: [
    'input[type="file"][accept*="image"]',
    'button:has-text("reference image")',
    'button:has-text("Reference image")',
    '[aria-label*="reference image" i]',
  ],
  generateBtn: [
    'button:has-text("Generate")',
    'button:has-text("Create")',
    'button:has-text("Make video")',
    '[aria-label*="generate" i]',
  ],
  duration: [
    'input[name="duration"]',
    'select[name="duration"]',
    'input[type="range"]',
  ],
  quality: [
    'select[name="quality"]',
    'select[name="resolution"]',
    'text=360p',
  ],
  resultVideo: 'video[src], a[href*=".mp4"], a[download]',
};

let context = null;

const GOOGLE_CHROME = "/usr/bin/google-chrome-stable";

export async function launchBrowser({ headless = false } = {}) {
  const context = await chromium.launchPersistentContext(CHROME_DIR, {
    executablePath: GOOGLE_CHROME,
    headless,
    args: [
      "--profile-directory=" + PROFILE,
      "--no-sandbox",
      "--disable-dev-shm-usage",
      "--disable-blink-features=AutomationControlled",
      "--disable-web-security",
      "--no-first-run",
      "--no-default-browser-check",
    ],
    viewport: { width: 1280, height: 800 },
  });
  return context;
}

export async function closeBrowser() {
  if (context) { try { await context.close(); } catch {}; context = null; }
}

function log(msg) { console.error(`[flow-browser] ${msg}`); }

async function waitForPageReady(page, ms = 30000) {
  await page.waitForLoadState("domcontentloaded", { timeout: ms }).catch(() => {});
  await page.waitForTimeout(2000);
}

async function tryClick(page, selectors, timeout = 8000) {
  for (const sel of selectors) {
    try {
      const el = page.locator(sel).first();
      await el.waitFor({ state: "visible", timeout: 2000 });
      await el.click({ timeout });
      log(`clicked: ${sel}`);
      return true;
    } catch { /* try next */ }
  }
  return false;
}

async function tryFill(page, selectors, value, timeout = 8000) {
  for (const sel of selectors) {
    try {
      const el = page.locator(sel).first();
      await el.waitFor({ state: "visible", timeout: 2000 });
      await el.fill(value, { timeout });
      log(`filled: ${sel}`);
      return true;
    } catch { /* try next */ }
  }
  return false;
}

async function snapshot(page, tag) {
  try {
    const file = path.join(OUTPUT, `debug-${tag}-${Date.now()}.png`);
    await page.screenshot({ path: file, fullPage: true });
    log(`screenshot ${file}`);
    return file;
  } catch { return null; }
}

/**
 * Generate a reference image via Flow AI image generation (uses Flow AI itself as image ref source).
 * Returns saved image path or null.
 */
async function genReferenceImage(page, prompt) {
  log(`generating reference image: ${prompt.slice(0, 80)}`);
  const filled = await tryFill(page, SELECTORS.promptInput, prompt);
  if (!filled) {
    log("no prompt input found for image generation");
    await snapshot(page, "no-image-input");
    return null;
  }
  await tryClick(page, SELECTORS.generateBtn);
  await page.waitForTimeout(6000);
  await snapshot(page, "after-image-gen");
  // Try to download first result image
  const dl = await waitForDownload(page, 40000);
  if (dl) {
    const p = path.join(CLIPS, `ref-${Date.now()}.png`);
    await dl.saveAs(p);
    log(`saved reference image ${p}`);
    return p;
  }
  return null;
}

async function waitForDownload(page, ms) {
  return new Promise((resolve) => {
    let done = false;
    const onDownload = (dl) => { if (!done) { done = true; resolve(dl); } };
    page.once("download", onDownload);
    setTimeout(() => { if (!done) { done = true; resolve(null); } }, ms);
  });
}

/**
 * Generate one video clip from a reference image at 360p, durationSec.
 * Returns saved mp4 path or null.
 */
async function genClipFromImage(page, imagePath, videoPrompt, durationSec) {
  log(`generating clip from image ${imagePath} (${durationSec}s)`);
  // Upload reference image
  let uploaded = false;
  for (const sel of SELECTORS.imageRefInput) {
    try {
      const el = page.locator(sel).first();
      await el.waitFor({ state: "visible", timeout: 2500 });
      const [fileChooser] = await Promise.all([
        page.waitForEvent("filechooser"),
        el.click(),
      ]);
      await fileChooser.setFiles(imagePath);
      uploaded = true;
      log("reference image uploaded");
      break;
    } catch { /* try next */ }
  }
  if (!uploaded) {
    // try setInputFiles directly
    try {
      const el = page.locator('input[type="file"]').first();
      await el.setInputFiles(imagePath);
      uploaded = true;
    } catch { log("could not upload reference image"); }
  }

  // Fill video prompt
  await tryFill(page, SELECTORS.promptInput, videoPrompt);
  // Set duration if possible
  try {
    const el = page.locator(SELECTORS.duration[0]).first();
    await el.waitFor({ state: "visible", timeout: 2000 });
    await el.fill(String(durationSec));
  } catch {}
  // Set 360p if possible
  await tryClick(page, SELECTORS.quality);
  // Generate
  await tryClick(page, SELECTORS.generateBtn);
  await page.waitForTimeout(6000);
  await snapshot(page, "after-video-gen");

  const dl = await waitForDownload(page, 120000);
  if (dl) {
    const p = path.join(CLIPS, `clip-${Date.now()}.mp4`);
    await dl.saveAs(p);
    log(`saved clip ${p}`);
    return p;
  }
  return null;
}

export async function runFlowAutomation(story, { headless = false } = {}) {
  await launchBrowser({ headless });
  const page = await context.newPage();
  try {
    log(`navigating to ${FLOW_URL}`);
    await page.goto(FLOW_URL, { waitUntil: "domcontentloaded", timeout: 60000 });
    await waitForPageReady(page, 40000);
    await snapshot(page, "landing");

    // Quick login check: if a login/select-account screen is present, pause for user.
    const title = await page.title().catch(() => "");
    log(`page title: ${title}`);

    const clips = [];
    for (const clip of story.clips) {
      log(`=== CLIP ${clip.clipNo}: ${clip.scene} ===`);

      // Step 1: reference image (use Flow AI image gen; falls back to prompt-only video)
      let imagePath = null;
      try { imagePath = await genReferenceImage(page, clip.imagePrompt); } catch (e) { log(`image gen failed: ${e.message}`); }

      // Step 2: video clip from image reference
      let clipPath = null;
      if (imagePath) {
        try { clipPath = await genClipFromImage(page, imagePath, clip.videoPrompt, clip.durationSec); } catch (e) { log(`clip gen failed: ${e.message}`); }
      }
      if (!clipPath) {
        // Fallback: text-to-video directly
        log("falling back to text-to-video for this clip");
        try {
          await tryFill(page, SELECTORS.promptInput, clip.videoPrompt);
          await tryClick(page, SELECTORS.generateBtn);
          await page.waitForTimeout(6000);
          const dl = await waitForDownload(page, 120000);
          if (dl) {
            clipPath = path.join(CLIPS, `clip-${Date.now()}.mp4`);
            await dl.saveAs(clipPath);
          }
        } catch (e) { log(`fallback clip failed: ${e.message}`); }
      }

      if (clipPath) clips.push({ ...clip, file: clipPath });
      else log(`clip ${clip.clipNo} NOT produced`);
    }

    return {
      ok: clips.length > 0,
      clipsDir: CLIPS,
      clips,
      produced: clips.length,
      total: story.clipCount,
      message: clips.length ? `${clips.length}/${story.clipCount} clips produced.` : "No clips produced. Check debug screenshots in output/ and update SELECTORS in flow-browser.js.",
    };
  } finally {
    // Leave browser open for inspection unless headless; close only if headless.
    if (headless) { await closeBrowser(); }
    else { log("Browser left open (Dev Shah profile). Close manually when done."); }
  }
}
