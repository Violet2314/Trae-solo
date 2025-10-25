interface Process {
  pid: number
  name: string
  executableName: string
  displayName: string
  cmd?: string
  category: 'application' | 'browser' | 'media' | 'game' | 'system' | 'other'
}

interface FocusStatus {
  isActive: boolean
  remainingTime: number
  endTime?: number
}

interface ElectronAPI {
  startFocusMode: (data: { duration: number; blockedWebsites: string[]; blockedSoftware: string[] }) => Promise<void>
  stopFocusMode: () => Promise<void>
  getFocusStatus: () => Promise<FocusStatus>
  getRunningProcesses: () => Promise<Process[]>
  killProcess: (processName: string) => Promise<void>
}

declare global {
  interface Window {
    api: ElectronAPI
    electron: any
  }
}

export {}