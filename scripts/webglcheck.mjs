import puppeteer from 'puppeteer-core'

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'

const configs = [
  { name: 'headless(default)', args: [] },
  { name: 'headless(swiftshader)', args: ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'] },
]

for (const cfg of configs) {
  const browser = await puppeteer.launch({
    executablePath: EDGE,
    headless: true,
    args: ['--no-first-run', '--no-default-browser-check', ...cfg.args],
  })
  const page = await browser.newPage()
  await page.goto('data:text/html,<canvas id=c></canvas>')
  const info = await page.evaluate(() => {
    const c = document.createElement('canvas')
    const gl = c.getContext('webgl2') || c.getContext('webgl')
    if (!gl) return { ok: false }
    const dbg = gl.getExtension('WEBGL_debug_renderer_info')
    return {
      ok: true,
      version: gl.getParameter(gl.VERSION),
      renderer: dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : 'n/a',
    }
  })
  console.log(cfg.name, JSON.stringify(info))
  await browser.close()
}
