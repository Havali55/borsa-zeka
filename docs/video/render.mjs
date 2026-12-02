// scene.html'i kare kare çekip ffmpeg ile MP4 ve GIF üretir. Ek npm bağımlılığı yok:
// Chrome headless + DevTools Protocol (Node 22 yerleşik WebSocket) + ffmpeg.
// Kullanım: node docs/video/render.mjs [çıktı_klasörü] [--fps 30] [--only 12.5]
//   --only t : yalnızca t anının PNG'sini üretir (sahne ayarı için)
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const outDir = resolve(args.find((a, i) => !a.startsWith("--") && !(i > 0 && args[i - 1].startsWith("--"))) ?? join(here, "out"));
const FPS = Number(opt("--fps", 30));
const ONLY = opt("--only", null);
const SCALE = 1.5; // 1280x720 sahne → 1920x1080
mkdirSync(outDir, { recursive: true });

const CHROME = process.env.CHROME_PATH ?? [
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
].find(existsSync);
if (!CHROME) throw new Error("Chrome bulunamadı; CHROME_PATH ayarla.");

const port = 9300 + Math.floor(Math.random() * 500);
const chrome = spawn(CHROME, [
  "--headless=new", `--remote-debugging-port=${port}`, "--no-first-run", "--no-default-browser-check",
  "--allow-file-access-from-files", "--hide-scrollbars", `--user-data-dir=${join(outDir, ".chrome")}`, "about:blank",
], { stdio: "ignore" });

async function target() {
  for (let i = 0; i < 50; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
      const page = list.find((x) => x.type === "page");
      if (page) return page.webSocketDebuggerUrl;
    } catch { /* henüz açılmadı */ }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error("Chrome DevTools'a bağlanılamadı");
}

const ws = new WebSocket(await target());
await new Promise((r) => ws.addEventListener("open", r, { once: true }));
let seq = 0; const pending = new Map(); const waiters = [];
ws.addEventListener("message", (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); }
  else if (m.method) waiters.filter((w) => w.method === m.method).forEach((w) => { waiters.splice(waiters.indexOf(w), 1); w.res(m.params); });
});
const send = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; pending.set(id, { res, rej }); ws.send(JSON.stringify({ id, method, params })); });
const once = (method) => new Promise((res) => waiters.push({ method, res }));

await send("Page.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: SCALE, mobile: false });
const loaded = once("Page.loadEventFired");
await send("Page.navigate", { url: pathToFileURL(join(here, "scene.html")).href });
await loaded;
await send("Runtime.evaluate", { expression: "document.fonts.ready", awaitPromise: true });
const { result } = await send("Runtime.evaluate", { expression: "window.DURATION" });
const DURATION = result.value;

async function frame(t, format = "jpeg") {
  await send("Runtime.evaluate", { expression: `render(${t})` });
  const shot = await send("Page.captureScreenshot", { format, quality: format === "jpeg" ? 92 : undefined, captureBeyondViewport: false });
  return Buffer.from(shot.data, "base64");
}

const done = () => { ws.close(); chrome.kill(); };

if (ONLY !== null) {
  for (const t of ONLY.split(",")) writeFileSync(join(outDir, `kare-${t}.png`), await frame(Number(t), "png"));
  console.log(`kare(ler) yazıldı: ${outDir}`);
  done();
} else {
  const mp4 = join(outDir, "borsa-zeka-demo.mp4");
  const ff = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(FPS), "-i", "-",
    "-c:v", "libx264", "-pix_fmt", "yuv420p", "-preset", "slow", "-crf", "20", "-movflags", "+faststart", mp4], { stdio: ["pipe", "inherit", "inherit"] });
  const total = Math.round(DURATION * FPS);
  for (let i = 0; i < total; i++) {
    const buf = await frame(i / FPS);
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once("drain", r));
    if (i % (FPS * 5) === 0) process.stdout.write(`\r${Math.round((i / total) * 100)}%`);
  }
  ff.stdin.end();
  await new Promise((r) => ff.on("close", r));
  done();
  console.log(`\nMP4: ${mp4}`);
}
