import { ElectronAPI } from '@electron-toolkit/preload'

declare global {
  interface Window {
    electron: ElectronAPI
    api: {
      startFocusMode: (data: { duration: number; blockedWebsites: string[] }) => Promise<{ success: boolean }>
      stopFocusMode: () => Promise<{ success: boolean }>
      getFocusStatus: () => Promise<{ isActive: boolean; endTime: number; blockedWebsites: string[] }>
    }
  }
}