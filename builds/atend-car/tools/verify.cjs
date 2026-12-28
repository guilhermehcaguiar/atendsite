#!/usr/bin/env node
/*
 * Smoke test in a real browser (desktop 1440x900 and phone 390x844).
 *   npm run dev            (in another terminal)
 *   npm run verify
 *
 * Checks: console errors, horizontal overflow, the WhatsApp message builder,
 * 3D parts matching the HTML list, every 3D system opening by click and
 * stepping through parts, "Incluir no agendamento", scrolling past the 3D
 * section, touch drag rotating the model, and the guide tabs. Screenshots go to lab/verify/ (git-ignored).
 *
 * Needs playwright-core (devDependency) and an installed Chrome or Edge.
 * Set BROWSER_PATH to point at another Chromium-based browser.
 * WebGL runs on SwiftShader, so it is slow but deterministic.
 */
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright-core");

const URL = (process.env.URL || "http://localhost:4500") + "/?lowgl";
const OUT = path.resolve(__dirname, "..", "lab", "verify");
const BROWSERS = [
  process.env.BROWSER_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser", "/usr/bin/brave",
].filter(Boolean);
const exe = BROWSERS.find((p) => fs.existsSync(p));
if (!exe) { console.error("Nenhum Chrome/Edge encontrado. Defina BROWSER_PATH."); process.exit(1); }

let failures = 0;
// scroll through Lenis when it is running, so the page is not fighting the smoother
async function jump(page, id) {
  await page.evaluate((id) => {
    const y = document.getElementById(id).getBoundingClientRect().top + scrollY;
    if (window.__lenis) window.__lenis.scrollTo(y, { immediate: true, force: true }); else scrollTo(0, y);
  }, id);
  await page.waitForTimeout(1500);
}
const ok = (cond, msg) => { console.log(`${cond ? "  ok " : "FAIL "} ${msg}`); if (!cond) failures++; };

(async () => {
  fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ executablePath: exe, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });

  for (const vp of [{ name: "desktop", width: 1440, height: 900 }, { name: "phone", width: 390, height: 844, mobile: true }]) {
    console.log(`\n${vp.name} ${vp.width}x${vp.height}`);
    const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, hasTouch: !!vp.mobile, isMobile: !!vp.mobile });
    const page = await ctx.newPage();
    const errors = [], requested = [];
    page.on("request", (r) => requested.push(r.url()));
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(URL, { waitUntil: "networkidle" });
    await page.waitForTimeout(1000);
    await page.screenshot({ path: `${OUT}/${vp.name}-00-quem-somos.png` });

    ok(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 0, "sem rolagem horizontal");
    ok(!requested.some((u) => u.includes("three.module")), "3D não carrega na abertura");
    await jump(page, "especialidades");
    await page.waitForFunction(() => !!window.__stage, null, { timeout: 30000 }).catch(() => {});
    ok(await page.evaluate(() => !!window.__stage), "cena 3D montada (WebGL)");
    // each builder's part() calls must match the <li> list of its system in the HTML
    const mism = await page.evaluate(() => (window.__stage ? window.__stage.subs : []).filter((s) => s.parts.length !== s.data.parts.length).map((s) => `${s.def.key} (3D ${s.parts.length}, HTML ${s.data.parts.length})`));
    ok(mism.length === 0, `peças do 3D batem com a lista do HTML${mism.length ? ": " + mism.join(", ") : ""}`);

    // 3D: open each system by click, step through two parts
    await jump(page, "especialidades");
    const systems = await page.$$eval(".sel > ol > li > button", (b) => b.map((x) => x.textContent.trim()));
    for (const [i, name] of systems.entries()) {
      await page.click(`.sel > ol > li:nth-child(${i + 1}) > button`);
      await page.waitForTimeout(1800);
      await page.click(".info [data-next]"); await page.waitForTimeout(900);
      await page.click(".info [data-next]"); await page.waitForTimeout(1200);
      const state = await page.evaluate(() => ({ sys: window.__stage.sys, part: window.__stage.part, title: document.querySelector(".info__swap > :last-child .info__title")?.textContent }));
      ok(state.sys === i && state.part === 1 && !!state.title, `${name}: abre e mostra a peça 2 ("${state.title}")`);
      await page.screenshot({ path: `${OUT}/${vp.name}-1${i}-${name.replace(/\W+/g, "-")}.png` });
    }
    await page.click(".info__add"); await page.waitForTimeout(200);
    const key = await page.evaluate(() => window.__stage.subs[window.__stage.sys].def.key);
    ok(await page.evaluate((k) => window.AtendCar.has(k), key), "Incluir no agendamento marca o serviço");

    if (vp.mobile) {
      const cdp = await ctx.newCDPSession(page);
      const y0 = await page.evaluate(() => window.__stage.user.yaw);
      const box = await page.$eval(".stage__canvas", (c) => { const r = c.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: box.x - 80, y: box.y, id: 1 }] });
      for (let s = 1; s <= 10; s++) { await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: box.x - 80 + s * 16, y: box.y, id: 1 }] }); await page.waitForTimeout(16); }
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      await page.waitForTimeout(300);
      ok(Math.abs((await page.evaluate(() => window.__stage.user.yaw)) - y0) > 0.3, "arrastar com o dedo gira o modelo");
    }

    // scrolling never opens anything: the page just carries on
    const before = await page.evaluate(() => scrollY);
    await page.mouse.wheel(0, 1200); await page.waitForTimeout(1200);
    ok((await page.evaluate(() => scrollY)) > before, "rolar passa pela seção 3D");

    // guide tabs
    await jump(page, "preventiva");
    await page.click("#gt-ar"); await page.waitForTimeout(400);
    ok(await page.evaluate(() => !document.getElementById("gp-ar").hidden && document.getElementById("gp-cambio").hidden), "abas do guia preventivo");

    // WhatsApp message
    await jump(page, "agendar");
    await page.click('#servicos .chip[data-key="freios"]');
    await page.click('#chips .chip >> nth=0');
    await page.fill("#modelo", "Corolla 2018");
    const href = decodeURIComponent(await page.getAttribute("#enviar", "href"));
    ok(href.startsWith("https://wa.me/5581992394626?text=") && href.includes("freios") && href.includes("Corolla 2018"), "mensagem do WhatsApp montada");
    await page.screenshot({ path: `${OUT}/${vp.name}-90-agendar.png` });

    ok(!requested.some((u) => u.includes("googletagmanager")), "sem Analytics sem consentimento");

    // speciality pages
    for (const [slug, svc] of [["cambio-automatico", "câmbio automático ou CVT"], ["ar-condicionado-automotivo", "ar-condicionado"]]) {
      await page.goto(URL.replace("/?lowgl", "/" + slug), { waitUntil: "networkidle" });
      await page.waitForTimeout(1500);
      const link = decodeURIComponent(await page.getAttribute("[data-cta-main]", "href"));
      const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      ok(link.includes("Serviço: " + svc) && wide <= 0, `página ${slug}: mensagem com o serviço e sem rolagem horizontal`);
      await page.screenshot({ path: `${OUT}/${vp.name}-95-${slug}.png` });
    }

    ok(errors.length === 0, `sem erros no console${errors.length ? ": " + errors.slice(0, 3).join(" | ") : ""}`);
    await ctx.close();
  }
  await browser.close();
  console.log(`\n${failures ? failures + " falha(s)" : "tudo certo"} · capturas em ${OUT}`);
  process.exit(failures ? 1 : 0);
})();
