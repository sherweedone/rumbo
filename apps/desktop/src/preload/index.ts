import { contextBridge, ipcRenderer, webUtils } from 'electron'
import { CHANNELS, type RumboApi } from '../shared/api'

const call = <T>(channel: string, ...args: unknown[]): Promise<T> => ipcRenderer.invoke(channel, ...args)

const api: RumboApi = {
  leads: {
    list: (filter) => call(CHANNELS.leadsList, filter),
    create: (input) => call(CHANNELS.leadsCreate, input),
    move: (id, to) => call(CHANNELS.leadsMove, id, to),
    addNote: (id, text) => call(CHANNELS.leadsAddNote, id, text),
    timeline: (id) => call(CHANNELS.leadsTimeline, id)
  },
  metrics: { get: () => call(CHANNELS.metricsGet) },
  cv: {
    pick: () => call(CHANNELS.cvPick),
    importFile: (file) => call(CHANNELS.cvImportPath, webUtils.getPathForFile(file)),
    get: () => call(CHANNELS.cvGet),
    save: (text, facts) => call(CHANNELS.cvSave, text, facts)
  },
  settings: {
    getFilters: () => call(CHANNELS.settingsGetFilters),
    saveFilters: (f) => call(CHANNELS.settingsSaveFilters, f),
    isOnboarded: () => call(CHANNELS.settingsIsOnboarded),
    completeOnboarding: () => call(CHANNELS.settingsCompleteOnboarding),
    getBoards: () => call(CHANNELS.settingsGetBoards),
    saveBoards: (b) => call(CHANNELS.settingsSaveBoards, b)
  },
  offers: {
    list: (filter) => call(CHANNELS.offersList, filter),
    dismiss: (id) => call(CHANNELS.offersDismiss, id),
    promote: (id) => call(CHANNELS.offersPromote, id)
  },
  radar: {
    run: () => call(CHANNELS.radarRun),
    onProgress: (callback) => {
      const listener = (_e: unknown, event: Parameters<typeof callback>[0]) => callback(event)
      ipcRenderer.on(CHANNELS.radarProgress, listener)
      return () => ipcRenderer.removeListener(CHANNELS.radarProgress, listener)
    }
  }
}

contextBridge.exposeInMainWorld('rumbo', api)
