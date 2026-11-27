import { app, BrowserWindow, dialog, ipcMain, shell } from 'electron'
import { countNewOffers, openDb } from '@rumbo/db'
import { ALL_SOURCES } from '@rumbo/sources'
import { badgeText } from './badge'
import { createRadarService } from './radarService'
import { CHANNELS } from '../shared/api'
import { registerIpc } from './ipc'
import { isInternalUrl } from './navigation'
import { join } from 'node:path'

app.setName('Rumbo')

function createWindow(): void {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 960,
    minHeight: 600,
    title: 'Rumbo',
    titleBarStyle: 'hiddenInset',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  })
  win.webContents.on('will-navigate', (event, url) => {
    if (!isInternalUrl(url, process.env['ELECTRON_RENDERER_URL'])) event.preventDefault()
  })
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//.test(url)) void shell.openExternal(url)
    return { action: 'deny' }
  })
  if (process.env['ELECTRON_RENDERER_URL']) {
    void win.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    void win.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

app.whenReady().then(() => {
  const db = openDb(join(app.getPath('userData'), 'rumbo.db'))
  const refreshBadge = () => app.dock?.setBadge(badgeText(countNewOffers(db)))
  const radar = createRadarService(db, {
    sources: ALL_SOURCES,
    emit: (event) => BrowserWindow.getAllWindows().forEach((w) => w.webContents.send(CHANNELS.radarProgress, event)),
    onFinished: refreshBadge
  })
  refreshBadge()
  registerIpc(ipcMain, db, {
    radar,
    onOffersChanged: refreshBadge,
    pickFile: async () => {
      const r = await dialog.showOpenDialog({
        title: 'Elige tu CV',
        properties: ['openFile'],
        filters: [{ name: 'CV', extensions: ['pdf', 'docx', 'txt'] }]
      })
      return r.canceled ? null : (r.filePaths[0] ?? null)
    }
  })
  createWindow()
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
