/**
 * flow-browser.js
 * Browser automation for Google Flow AI (flow.google.com).
 * Uses Dev Shah's Profile 4 (devshah152004@gmail.com) copied to
 * /tmp/opencode/flow-chrome-profile to avoid the locked real Chrome config dir.
 *
 * CONFIRMED FLOW (verified by live diagnostic):
 *   - App root: https://flow.google.com/  (signed-in dashboard with projects)
 *   - Project page: https://flow.google.com/project/<ID>
 *   - Creation page input: [aria-label="What do you want to create?"]
 *   - Start generation button: [aria-label="Start generation"]
 *   - Generation processes on the project page (Stop button while running)
 *   - Result video appears in the project gallery when done
 *
 * Behavior per clip:
 *   1. Ensure on creation page (fill prompt)
 *   2. Upload reference image if available (ref-<N>.png)
 *   3. Click "Start generation"
 *   4. Poll up to 3 min for a downloadable result (video[src] / a[download] /
 *      download button on media card). Click download, capture download event,
 *      save to output/clips/clip-<N>.mp4
 *   5. If no auto-download within 3 min -> needsDownload=true (browser left open
 *      for manual download), resumable on next run.
 *
 * Exports:
 *   ensureAutoProfile(), launchBrowser(), gotoFlow(), openCreationPage(),
 *   generateClip(page, clip) -> {ok, file, error, needsDownload}, closeBrowser()
 */

import { chromium } from "playwright";
import * as fs from "node:fs";
import * as path from "node:path";
import { execFileSync } from "node:child_process";

const AUTO_CHROME_DIR = "/tmp/opencode/flow-chrome-profile";
const PROFILE = "Profile 4"; // Dev Shah -> gaia_name "Dev Shah", email devshah152004@gmail.com
const GOOGLE_CHROME = "/usr/bin/google-chrome-stable";
const FLOW_URL = "https://flow.google.com/";

export function ensureAutoProfile() {
  const target = path.join(AUTO_CHROME_DIR, PROFILE);
  const src = path.join("/home/devashah/.config/google-chrome", PROFILE);
  try {
    if (!fs.existsSync(target)) {
      fs.mkdirSync(AUTO_CHROME_DIR, { recursive: true });
      execFileSync("cp", ["-r", src, target], { stdio: "ignore" });
      for (const l of ["SingletonLock", "SingletonCookie", "SingletonSocket"]) {
        try { fs.unlinkSync(path.join(target, l)); } catch { /* ok */ }
      }
      console.error(`[flow-browser] copied Profile 4 -> ${target}`);
    }
  } catch (e) {
    console.error(`[flow-browser] WARN: could not copy profile (${e.message}); falling back`);
  }
}
ensureAutoProfile();
const CHROME_DIR = fs.existsSync(path.join(AUTO_CHROME_DIR, PROFILE)) ? AUTO_CHROME_DIR
  : "/home/devashah/.config/google-chrome";

const SELECTORS = {
  signinPage: [
    'input[type="email"]', 'input[aria-label="Email or phone"]', '#identifierId',
    'input[name="password"]',
  ],
  promptInput: [
    '[aria-label="Describe how to edit this video…"]',
    '[aria-label="What do you want to create?"]',
    'div[aria-label*="What do you want to create"]',
    'div[contenteditable="true"]',
    'textarea[placeholder*="prompt" i]',
    'textarea',
  ],
  imageRefInput: [
    '[aria-label="Add ingredients to the prompt box"]',
    'input[type="file"][accept*="image"]',
    '[aria-label*="reference image" i]',
  ],
  generateBtn: [
    '[aria-label="Start generation"]',
    'button[aria-label="Start generation"]',
    '[aria-label*="generate" i]',
  ],
  newProjectBtn: [
    'button:has-text("New project")',
    '[aria-label*="New project" i]',
    'button:has-text("Create project")',
    'button:has-text("Create with Google Flow")',
  ],
  openProjectLink: ['a[aria-label="Open project"]'],
  addClipBtn: ['[aria-label="Add clip"]', 'button:has-text("Add clip")'],
  newSceneMenu: ['text=New scene', '[role="menuitem"]:has-text("New scene")'],
  addMediaMenu: ['[aria-label="Add media menu"]'],
  downloadScene: ['[aria-label="Download scene"]', 'button:has-text("Download scene")'],
};

let log = (msg) => console.error(`[flow-browser] ${msg}`);
function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

async function tryClick(page, selectors, timeout = 8000) {
  const arr = Array.isArray(selectors) ? selectors : [selectors];
  for (const sel of arr) {
    try {
      const el = page.locator(sel).first();
      await el.waitFor({ state: "visible", timeout: 1500 });
      await el.click({ timeout });
      log(`clicked: ${sel}`);
      return true;
    } catch { /* try next */ }
  }
  return false;
}

async function tryFill(page, selectors, value, timeout = 8000) {
  const arr = Array.isArray(selectors) ? selectors : [selectors];
  for (const sel of arr) {
    try {
      const el = page.locator(sel).first();
      await el.waitFor({ state: "visible", timeout: 1500 });
      await el.click({ timeout: 3000 }).catch(() => {});
      // contenteditable div (Flow prompt) needs real key events; fill() can leave
      // Angular state unchanged and cause "loading forever" generations.
      const tag = await el.evaluate((n) => ({ tag: n.tagName.toLowerCase(), ce: n.getAttribute("contenteditable"), role: n.getAttribute("role") })).catch(() => ({ tag: "" }));
      const isContentEditable = tag.ce === "true" || tag.tag === "div";
      if (isContentEditable) {
        await page.keyboard.press("Control+A").catch(() => {});
        await page.keyboard.press("Backspace").catch(() => {});
        await page.keyboard.insertText(value);
      } else {
        await el.fill(value, { timeout });
      }
      await sleep(300);
      log(`filled: ${sel}`);
      return true;
    } catch { /* try next */ }
  }
  return false;
}

async function snapshot(page, tag, outDir) {
  try {
    const dir = outDir || path.join(process.cwd(), "output");
    const file = path.join(dir, `debug-${tag}-${Date.now()}.png`);
    await page.screenshot({ path: file, fullPage: true });
    log(`screenshot ${file}`);
    return file;
  } catch { return null; }
}

/** Launch Chrome + open Flow AI. Returns {context, page}. */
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
      "--disable-sync",
      "--disable-features=msForceBrowserSignIn,msEdgeUpdateLaunchServicesPreferredVersion",
    ],
    viewport: { width: 1440, height: 900 },
  });
  const page = await context.newPage();
  return { context, page };
}

export async function closeBrowser(context) {
  if (context) { try { await context.close(); } catch {}; }
}

/**
 * Navigate to Flow AI. Detect if signed in / on app or needs sign-in.
 * Returns { ok, needsSignin, url, message }.
 */
export async function gotoFlow(page) {
  log(`navigating to ${FLOW_URL}`);
  await page.goto(FLOW_URL, { waitUntil: "domcontentloaded", timeout: 60000 }).catch(() => {});
  await sleep(4000);
  const url = page.url();
  log(`current url: ${url}`);

  let onSignin = false;
  for (const sel of SELECTORS.signinPage) {
    try {
      const n = await page.locator(sel).count().catch(() => 0);
      if (n > 0) { onSignin = true; break; }
    } catch {}
  }
  if (onSignin || url.includes("accounts.google.com")) {
    await snapshot(page, "signin-needed", path.join(process.cwd(), "output"));
    return {
      ok: false, needsSignin: true, url,
      message: "Flow AI requires sign-in. Chrome window left OPEN. Sign in manually with Dev Shah's account (devshah152004@gmail.com), complete any 2FA/CAPTCHA, then re-run: flow_generate (resume=true). Cookies persist in the copied Profile 4.",
    };
  }
  await snapshot(page, "flow-app", path.join(process.cwd(), "output"));
  return { ok: true, needsSignin: false, url, message: "Signed into Flow AI app." };
}

/**
 * On the Flow app dashboard, open an existing project (conserves credits) or
 * create a new one, then confirm we're on the creation page (prompt input present).
 */
export async function openCreationPage(page, { projectUrl } = {}) {
  // ALWAYS use existing project (user requested). Never create new project.
  const target = projectUrl || (FLOW_URL + "project/3222b38e-2c27-4f91-a788-d6abb93b0a9f");
  const url = page.url();

  if (await isCreationPage(page) && url.includes('/project/') && !url.includes('/scene/')) {
    return { ok: true, message: "Already on project creation page." };
  }

  // Navigate directly to known project.
  try {
    if (!url.includes('/project/3222b38e-2c27-4f91-a788-d6abb93b0a9f') || url.includes('/scene/')) {
      log(`navigating directly to existing project: ${target}`);
      await page.goto(target, { waitUntil: "domcontentloaded", timeout: 60000 }).catch(()=>{});
      await sleep(6000);
    }
  } catch (e) { log(`direct project nav failed: ${e.message}`); }

  if (await isCreationPage(page)) return { ok: true, message: "Opened existing project." };

  // Fallback: click existing project card (never New project)
  for (let round = 1; round <= 2; round++) {
    await sleep(3000);
    try {
      const projectLinks = page.locator('a[aria-label="Open project"]');
      const n = await projectLinks.count().catch(() => 0);
      if (n > 0) {
        let clicked = false;
        for (let i=0;i<n;i++){
          const href = await projectLinks.nth(i).getAttribute('href').catch(()=> '');
          if (href && href.includes('3222b38e-2c27-4f91-a788-d6abb93b0a9f')) {
            await projectLinks.nth(i).click({ timeout: 8000, force: true }); clicked = true; break;
          }
        }
        if (!clicked) await projectLinks.first().click({ timeout: 8000, force: true });
        await sleep(6000);
        if (await isCreationPage(page)) {
          log("clicked Open project (existing project, no new project created)");
          return { ok: true, message: "Opened existing project." };
        }
      }
    } catch (e) { log(`open project failed: ${e.message}`); }
    if (await isCreationPage(page)) return { ok: true, message: "Opened existing project." };
  }

  await snapshot(page, "creation-not-reached", path.join(process.cwd(), "output"));
  return { ok: false, message: "Could not reach existing Flow project page (prompt input not found). No new project was created." };
}

async function isCreationPage(page) {
  try {
    for (const sel of SELECTORS.promptInput.slice(0,4)) {
      const n = await page.locator(sel).count().catch(() => 0);
      if (n > 0) return true;
    }
    return false;
  } catch { return false; }
}

async function isScenePage(page) {
  try { return /\/scene\//.test(page.url()); } catch { return false; }
}

/** Open/create a Scene (video clip editor) in the current project. */
export async function openNewScene(page) {
  if (await isScenePage(page)) return { ok: true, message: "Already on scene page." };
  // Try Add media menu -> New scene
  try {
    const addMedia = page.locator('[aria-label="Add media menu"]').first();
    if (await addMedia.count() > 0) {
      await addMedia.click({ timeout: 8000 });
      await sleep(1200);
      const newScene = page.locator('[role="menuitem"]').filter({ hasText: 'New scene' }).first();
      if (await newScene.count() > 0) {
        await newScene.click({ timeout: 8000 });
        await sleep(5000);
        if (await isScenePage(page)) { log("opened New scene"); return { ok: true, message: "New scene opened." }; }
      }
    }
  } catch (e) { log(`openNewScene menu failed: ${e.message}`); }
  // fallback: navigate from project page by clicking Scenes nav then create? just report
  await snapshot(page, "scene-not-opened", path.join(process.cwd(),"output"));
  return { ok: false, message: "Could not open New scene." };
}

/** Generate one reference image on project page and download to destPath. */
export async function generateReferenceImage(page, clip, destPath) {
  const { clipNo, scene, imagePrompt } = clip;
  const OUT = path.join(process.cwd(), "output");
  fs.mkdirSync(path.dirname(destPath), { recursive: true });
  log(`=== REF IMAGE ${clipNo}: ${scene} ===`);

  // Make sure on project creation page (not scene)
  if (isScenePage(page)) {
    await page.goto(FLOW_URL + "project/3222b38e-2c27-4f91-a788-d6abb93b0a9f", { waitUntil: "domcontentloaded", timeout: 60000 }).catch(()=>{});
    await sleep(6000);
  }
  // Ensure prompt box visible
  let filled = await tryFill(page, SELECTORS.promptInput, imagePrompt);
  if (!filled) {
    const reopened = await openCreationPage(page);
    if (!reopened.ok) return { ok: false, file: null, error: `ref ${clipNo}: cannot reach creation page` };
    filled = await tryFill(page, SELECTORS.promptInput, imagePrompt);
  }
  if (!filled) return { ok: false, file: null, error: `ref ${clipNo}: prompt input not found` };

  // Click generate
  if (!(await tryClick(page, SELECTORS.generateBtn))) {
    return { ok: false, file: null, error: `ref ${clipNo}: Start generation not found` };
  }
  await sleep(3000);
  await snapshot(page, `ref${clipNo}-after-generate`, OUT);

  const gen = await waitForGenerationComplete(page, 600000);
  if (!gen?.done) {
    await snapshot(page, `ref${clipNo}-timeout`, OUT);
    return { ok: false, file: null, error: `ref ${clipNo}: ${gen?.error || "generation did not complete"}`, needsHuman: true };
  }
  await sleep(3000);
  await snapshot(page, `ref${clipNo}-done`, OUT);
  // explicit ref screenshot for human review / resume context
  try { await page.screenshot({ path: path.join(process.cwd(), "output", "refs", `ref-${clipNo}-page.png`), fullPage: true }); } catch {}

  // Click newest/largest generated image thumbnail to open detail view, then download.
  const clicked = await clickNewestMediaThumbnail(page);
  if (!clicked) {
    await snapshot(page, `ref${clipNo}-no-thumb`, OUT);
    return { ok: false, file: null, error: `ref ${clipNo}: generated but could not open image thumbnail`, needsHuman: true };
  }
  await sleep(1500);
  try { await page.screenshot({ path: path.join(process.cwd(), "output", "refs", `ref-${clipNo}-detail.png`), fullPage: true }); } catch {}
  const dl = await downloadCurrentMedia(page, destPath);
  if (dl && fs.existsSync(dl) && fs.statSync(dl).size > 5000) {
    return { ok: true, file: dl, error: null };
  }
  // fallback: screenshot the opened image as ref (better than nothing)
  try {
    const img = page.locator('img').filter({ hasNot: page.locator('[alt=""]') }).first();
    const box = await img.boundingBox().catch(()=>null);
    if (box && box.width > 200) {
      await page.screenshot({ path: destPath, clip: { x: box.x, y: box.y, width: box.width, height: box.height } });
      if (fs.existsSync(destPath) && fs.statSync(destPath).size > 5000) {
        log(`saved ref screenshot -> ${destPath}`);
        return { ok: true, file: destPath, error: null, screenshot: true };
      }
    }
  } catch {}
  await snapshot(page, `ref${clipNo}-no-download`, OUT);
  return { ok: false, file: null, error: `ref ${clipNo}: image generated but download failed`, needsHuman: true };
}

async function clickNewestMediaThumbnail(page) {
  // Prefer largest visible image thumbnails in the main content (not avatars/icons).
  try {
    const boxes = await page.evaluate(() => {
      return [...document.querySelectorAll('img')].map((el, i) => {
        const r = el.getBoundingClientRect();
        return { i, x: r.x, y: r.y, w: r.width, h: r.height, src: (el.currentSrc||el.src||'').slice(0,100), vis: r.width>80 && r.height>80 && r.y>120 && r.y < (window.innerHeight-50) };
      }).filter(x => x.vis).sort((a,b) => (b.y+b.x) - (a.y+a.x)); // lower/rightmost tends to be newest
    });
    if (boxes.length > 0) {
      const pick = boxes[0];
      log(`clicking media thumbnail at ${JSON.stringify({x:pick.x,y:pick.y,w:pick.w,h:pick.h})}`);
      await page.mouse.click(pick.x + pick.w/2, pick.y + pick.h/2);
      return true;
    }
  } catch (e) { log(`clickNewestMediaThumbnail failed: ${e.message}`); }
  return false;
}

/** Generate ONE clip inside Flow Scene editor. */
export async function generateSceneClip(page, clip) {
  const { clipNo, scene, videoPrompt } = clip;
  const OUT = path.join(process.cwd(), "output");
  const CLIPS = path.join(OUT, "clips");
  fs.mkdirSync(CLIPS, { recursive: true });
  log(`=== SCENE CLIP ${clipNo}: ${scene} ===`);

  if (!(await isScenePage(page))) {
    return { ok: false, file: null, error: `clip ${clipNo}: not on scene page`, needsDownload: false };
  }

  // Click Add clip to ensure a clip slot/prompt is active.
  try {
    const addClip = page.locator('[aria-label="Add clip"]').first();
    if (await addClip.isVisible().catch(()=>false)) {
      await addClip.click({ timeout: 5000 });
      await sleep(1500);
      log("clicked Add clip");
    }
  } catch (e) { log(`add clip click skipped: ${e.message}`); }

  // Fill scene prompt (contenteditable ProseMirror).
  const filled = await tryFill(page, SELECTORS.promptInput, videoPrompt);
  if (!filled) {
    await snapshot(page, `c${clipNo}-no-prompt`, OUT);
    return { ok: false, file: null, error: `clip ${clipNo} (${scene}): scene prompt not found`, needsDownload: false };
  }

  // Optional reference image (from refs/ then clips/).
  const refPath = path.join(process.cwd(), "output", "refs", `ref-${clipNo}.png`);
  const imagePath = fs.existsSync(refPath) ? refPath : path.join(CLIPS, `ref-${clipNo}.png`);
  if (fs.existsSync(imagePath)) {
    try { await uploadReferenceImage(page, imagePath); } catch (e) { log(`ref upload skipped: ${e.message}`); }
  }

  if (!(await tryClick(page, SELECTORS.generateBtn))) {
    await snapshot(page, `c${clipNo}-no-generate`, OUT);
    return { ok: false, file: null, error: `clip ${clipNo} (${scene}): Start generation not found`, needsDownload: false };
  }
  await sleep(3000);
  await snapshot(page, `c${clipNo}-scene-after-generate`, OUT);

  const gen = await waitForGenerationComplete(page, 300000);
  if (!gen?.done) {
    const err = gen?.error || "generation did not complete";
    await snapshot(page, `c${clipNo}-scene-timeout`, OUT);
    return { ok: false, file: null, error: `clip ${clipNo} (${scene}): ${err}`, needsDownload: false };
  }
  await snapshot(page, `c${clipNo}-scene-done`, OUT);

  // Try download this clip/scene result.
  const clipPath = path.join(CLIPS, `clip-${clipNo}.mp4`);
  const saved = await waitForDownloadResult(page, clipPath, 30000);
  if (saved) return { ok: true, file: saved, error: null, needsDownload: false };
  log(`scene clip ${clipNo} generated; manual download may be needed`);
  return { ok: false, file: null, error: `clip ${clipNo} (${scene}): generated in scene, download manually`, needsDownload: true };
}

/** Generate ONE clip within the open project. Returns {ok, file, error, needsDownload}. */
export async function generateClip(page, clip) {
  const { clipNo, scene, videoPrompt, durationSec } = clip;
  const OUT = path.join(process.cwd(), "output");
  const CLIPS = path.join(OUT, "clips");
  fs.mkdirSync(CLIPS, { recursive: true });

  log(`=== CLIP ${clipNo}: ${scene} ===`);

  // Ensure we're on the creation page (re-navigate if generation navigated away).
  if (!(await tryFill(page, SELECTORS.promptInput, videoPrompt))) {
    log("prompt input missing; re-navigating to creation page");
    const reopened = await openCreationPage(page);
    if (!reopened.ok || !(await tryFill(page, SELECTORS.promptInput, videoPrompt))) {
      return { ok: false, file: null, error: `clip ${clipNo} (${scene}): prompt input not found`, needsDownload: false };
    }
  }

  // Optional reference image (ref-<clipNo>.png) if previously saved.
  const imagePath = path.join(CLIPS, `ref-${clipNo}.png`);
  if (fs.existsSync(imagePath)) {
    try { await uploadReferenceImage(page, imagePath); } catch (e) { log(`ref upload skipped: ${e.message}`); }
  }

  // Click Start generation.
  if (!(await tryClick(page, SELECTORS.generateBtn))) {
    return { ok: false, file: null, error: `clip ${clipNo} (${scene}): Start generation not found`, needsDownload: false };
  }
  await sleep(3000);
  await snapshot(page, `c${clipNo}-after-generate`, OUT);

  // Wait for Flow AI to FINISH generating (Stop appears then disappears).
  const gen = await waitForGenerationComplete(page, 300000);
  if (!gen?.done) {
    const err = gen?.error || "generation did not complete";
    await snapshot(page, `c${clipNo}-gen-timeout`, OUT);
    return { ok: false, file: null, error: `clip ${clipNo} (${scene}): ${err}`, needsDownload: false };
  }
  await snapshot(page, `c${clipNo}-done`, OUT);

  // Try auto-download (video or image result). Save deterministically.
  const clipPath = path.join(CLIPS, `clip-${clipNo}.mp4`);
  const saved = await waitForDownloadResult(page, clipPath, 30000);
  if (saved) {
    log(`saved clip ${saved}`);
    return { ok: true, file: saved, error: null, needsDownload: false };
  }
  log(`clip ${clipNo} generated in Flow AI gallery; needs manual download to ${clipPath}`);
  return { ok: false, file: null, error: `clip ${clipNo} (${scene}): generated in gallery, download manually`, needsDownload: true };
}

/**
 * Wait for Flow AI to finish generating the current clip.
 * Primary signal: Stop button appears then disappears.
 */
async function waitForGenerationComplete(page, ms) {
  const start = Date.now();
  let sawStop = false;
  try {
    while (Date.now() - start < ms) {
      await sleep(5000);
      const stopVisible = await page.locator('[aria-label="Stop"]').first().isVisible().catch(() => false);
      if (stopVisible) sawStop = true;
      // Generation finished when Stop was seen and is now gone.
      if (sawStop && !stopVisible) {
        await sleep(2000); // let result render
        log("generation complete (Stop disappeared)");
        return { done: true };
      }
      // Fallback: result video appeared.
      const hasVideo = await page.locator('video[src], video source[src]').count().catch(() => 0);
      if (hasVideo > 0) { log("generation complete (video present)"); return { done: true }; }
      const elapsed = Math.round((Date.now() - start) / 1000);
      if (elapsed % 30 === 0) log(`waiting for generation to complete (${elapsed}s, stop=${stopVisible})...`);
      // If never saw Stop after 45s, maybe generation didn't start or failed.
      if (!sawStop && elapsed > 45) {
        // check visible error/alert banners only (avoid matching unrelated page text)
        const err = await page.evaluate(() => {
          const nodes = [...document.querySelectorAll('[role="alert"], [aria-live="polite"], [aria-live="assertive"]')];
          const text = nodes.map(n => (n.innerText||'').trim()).filter(Boolean).join(' ').toLowerCase();
          return /couldn'?t|something went wrong|try again|quota|credit|limit reached|generation failed|error generating/.test(text);
        }).catch(() => false);
        if (err) { log("generation error detected on page"); return { done: false, error: "Flow AI reported error/quota/credit issue" }; }
        // also if Start generation is back enabled and no stop ever appeared, likely failed silently
        const startVisible = await page.locator('[aria-label="Start generation"]').first().isVisible().catch(()=>false);
        if (startVisible && elapsed > 60) { log("no Stop seen but Start is visible again; treating as failed"); return { done: false, error: "generation did not start (Start button still visible, no Stop seen)" }; }
      }
    }
    log("generation wait timed out");
    return { done: false, error: "generation timed out (Stop still visible or no completion signal)" };
  } catch (e) { log(`waitForGenerationComplete error: ${e.message}`); return { done: false, error: e.message }; }
}

/** Upload a reference image via "Add ingredients to the prompt box". */
async function uploadReferenceImage(page, imagePath) {
  let uploaded = false;
  const arr = Array.isArray(SELECTORS.imageRefInput) ? SELECTORS.imageRefInput : [SELECTORS.imageRefInput];
  for (const sel of arr) {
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
      return;
    } catch { /* try next */ }
  }
  if (!uploaded) {
    try {
      await page.locator('input[type="file"]').first().setInputFiles(imagePath);
      uploaded = true;
      log("reference image uploaded (setInputFiles)");
    } catch { log("could not upload reference image"); }
  }
}

/**
 * Try to download currently selected/open media (image or video detail view).
 * Saves to destPath. Returns destPath or null.
 */
async function downloadCurrentMedia(page, destPath) {
  fs.mkdirSync(path.dirname(destPath), { recursive: true });
  // Try direct download buttons
  const btns = [
    '[aria-label="Download media"]',
    '[aria-label="Download"]',
    'button:has-text("Download")',
    'a[download]'
  ];
  // setup download waiter
  try {
    const downloadPromise = page.waitForEvent('download', { timeout: 15000 });
    let clicked = false;
    for (const sel of btns) {
      try {
        const el = page.locator(sel).first();
        if (await el.isVisible().catch(()=>false)) {
          await el.click({ timeout: 3000 });
          clicked = true; log(`clicked download: ${sel}`); break;
        }
      } catch {}
    }
    if (!clicked) return null;
    const dl = await downloadPromise;
    await dl.saveAs(destPath);
    log(`downloaded media -> ${destPath}`);
    return destPath;
  } catch (e) {
    log(`downloadCurrentMedia failed: ${e.message}`);
    return null;
  }
}

/**
 * Poll up to `ms` for a downloadable generation result.
 * Strategies: download event -> inline video[src] -> download link/media-card button.
 */
async function waitForDownloadResult(page, clipPath, ms) {
  const start = Date.now();
  let dlResolved = false;
  const downloadWaiter = new Promise((resolve) => {
    page.on("download", (dl) => {
      if (!dlResolved) { dlResolved = true; resolve(dl); }
    });
  });
  try {
    while (Date.now() - start < ms) {
      await sleep(5000);
      const elapsed = Math.round((Date.now() - start) / 1000);

      if (dlResolved) {
        const dl = await downloadWaiter;
        if (dl) { await dl.saveAs(clipPath); return clipPath; }
      }
      // inline result video
      const videoSrc = await page.evaluate(() => {
        const v = document.querySelector('video[src]');
        return v ? v.src : null;
      });
      if (videoSrc) {
        try {
          const res = await fetch(videoSrc);
          if (res.ok && res.status === 200) {
            const buf = Buffer.from(await res.arrayBuffer());
            if (buf.length > 10000) { fs.writeFileSync(clipPath, buf); return clipPath; }
          }
        } catch { /* fall through */ }
      }
      // download link / media-card download button
      const href = await page.evaluate(() => {
        const a = document.querySelector('a[download], a[href*=".mp4"], a[href*="generation"], a[href*="download"]');
        return a ? a.href : null;
      });
      if (href) {
        try {
          const dl = await Promise.race([
            new Promise((res) => {
              const h = page.once("download", (d) => res(d));
              setTimeout(() => { try { page.removeListener("download", h); } catch {}; res(null); }, 45000);
            }),
            page.locator('a[download], a[href*=".mp4"], a[href*="generation"], a[href*="download"]').first().click().then(() => true),
          ]);
          if (dl) { await dl.saveAs(clipPath); return clipPath; }
        } catch { /* ignore */ }
      }
      // media-card download button (aria/text contains download)
      const cardSaved = await page.evaluate(() => {
        const cands = document.querySelectorAll('[role="button"], a, button, [data-testid*="download" i]');
        for (const el of cands) {
          const txt = (el.innerText || '').toLowerCase();
          const al = (el.getAttribute('aria-label') || '').toLowerCase();
          if (txt.includes('download') || al.includes('download') || txt.includes('save')) {
            try { el.click(); return true; } catch {}
          }
        }
        return false;
      }).catch(() => false);
      if (cardSaved) {
        await sleep(6000);
        if (dlResolved) {
          const dl = await downloadWaiter;
          if (dl) { await dl.saveAs(clipPath); return clipPath; }
        }
      }

      if (elapsed % 30 === 0) log(`still waiting for result (${elapsed}s)...`);
    }
  } finally {
    page.removeAllListeners("download");
  }
  return null;
}
