// Electron 主进程：起一个本地静态服务，再用窗口加载它。
// 这样 dist 里的绝对路径（/assets/...）不用改，file:// 的跨域限制也绕开了。
const { app, BrowserWindow, Menu } = require('electron')
const http = require('node:http')
const fs = require('node:fs')
const path = require('node:path')

const ROOT = path.join(__dirname, '..', 'dist')
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
  '.mp4': 'video/mp4',
  '.woff2': 'font/woff2',
}

function serve() {
  return new Promise((resolveServer) => {
    const server = http.createServer((req, res) => {
      const url = decodeURIComponent((req.url || '/').split('?')[0])
      let file = path.join(ROOT, url === '/' ? 'index.html' : url)
      if (!file.startsWith(ROOT)) {
        res.writeHead(403)
        res.end()
        return
      }
      if (fs.existsSync(file) && fs.statSync(file).isDirectory()) {
        file = path.join(file, 'index.html')
      }
      fs.readFile(file, (err, data) => {
        if (err) {
          // 找不到就回 index.html，交给前端路由
          fs.readFile(path.join(ROOT, 'index.html'), (e2, html) => {
            if (e2) {
              res.writeHead(404)
              res.end('not found')
              return
            }
            res.writeHead(200, { 'Content-Type': MIME['.html'] })
            res.end(html)
          })
          return
        }
        res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' })
        res.end(data)
      })
    })
    server.listen(0, '127.0.0.1', () => resolveServer(server))
  })
}

async function createWindow() {
  const server = await serve()
  const { port } = server.address()

  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    backgroundColor: '#05070a',
    autoHideMenuBar: true,
    title: '偶布吉岛',
    webPreferences: { contextIsolation: true, nodeIntegration: false },
  })

  Menu.setApplicationMenu(null)
  win.loadURL(`http://127.0.0.1:${port}/`)
  // 全屏按钮留着，F11 也能用
  win.webContents.on('before-input-event', (event, input) => {
    if (input.key === 'F11') {
      win.setFullScreen(!win.isFullScreen())
      event.preventDefault()
    }
  })
}

app.whenReady().then(createWindow)
app.on('window-all-closed', () => app.quit())
