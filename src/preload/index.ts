import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'

// Custom APIs for renderer
const api = {
  startFocusMode: (data: { duration: number; blockedWebsites: string[]; blockedSoftware: string[] }) => 
    ipcRenderer.invoke('start-focus-mode', data),
  stopFocusMode: () => 
    ipcRenderer.invoke('stop-focus-mode'),
  getFocusStatus: () => 
    ipcRenderer.invoke('get-focus-status'),
  getRunningProcesses: () =>
    ipcRenderer.invoke('get-running-processes'),
  killProcess: (processName: string) =>
    ipcRenderer.invoke('kill-process', processName)
}

// Use `contextBridge` APIs to expose Electron APIs to
// renderer only if context isolation is enabled, otherwise
// just add to the DOM global.
if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  // @ts-ignore (define in dts)
  window.electron = electronAPI
  // @ts-ignore (define in dts)
  window.api = api
}