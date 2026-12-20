// Draws a flyer with no one's window open, for Claude's last check in the background job: Cloudflare's headless browser
// (Browser Rendering, binding BROWSER) opens public/n/flyer/pintar.html on this Worker's own address, which draws it
// with the studio's renderer and the Lechuza fonts, and hands back the JPEG and the measured box of every element.
import puppeteer from '@cloudflare/puppeteer';

export async function pintarEnServidor(env, { imagen64, maqueta, alto = 1350 }) {
  if (!env.BROWSER) throw new Error('Falta el navegador de Cloudflare (binding BROWSER) para revisar el flyer.');
  const origen = env.PULSO_ORIGEN || 'https://reservaciones.dos-buhos.workers.dev';
  const browser = await puppeteer.launch(env.BROWSER);
  try {
    const page = await browser.newPage();
    page.setDefaultNavigationTimeout(30000);
    await page.setViewport({ width: 1080, height: alto });
    await page.goto(new URL('/n/flyer/pintar.html', origen).href, { waitUntil: 'load' });
    await page.waitForFunction('window.listo === true', { timeout: 20000 });
    return await page.evaluate((src, maq, h) => window.pintarFlyer(src, maq, h), `data:image/jpeg;base64,${imagen64}`, maqueta, alto);
  } finally { try { await browser.close(); } catch { /* already gone */ } }
}
