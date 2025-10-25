import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import React from 'react'

interface AppState {
  // 黑名单数据
  blockedWebsites: string[]
  blockedSoftware: string[]
  
  // 专注状态
  isActive: boolean
  remainingTime: number
  focusTime: number
  
  // UI状态
  selectedNode: string | null
  
  // 动作
  setBlockedWebsites: (websites: string[]) => void
  setBlockedSoftware: (software: string[]) => void
  setFocusStatus: (isActive: boolean, remainingTime?: number) => void
  setFocusTime: (time: number) => void
  setSelectedNode: (nodeId: string | null) => void
  setIsActive: (isActive: boolean) => void
  setRemainingTime: (time: number) => void
  
  // 专注模式控制
  startFocusMode: () => Promise<void>
  stopFocusMode: () => Promise<void>
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
  // 初始状态 - 移除写死的黑名单数据
  blockedWebsites: [],
  blockedSoftware: [],
  isActive: false,
  remainingTime: 0,
  focusTime: 25, // 默认25分钟
  selectedNode: 'software-blacklist',
  
  // 设置方法
  setBlockedWebsites: (websites) => set({ blockedWebsites: websites }),
  setBlockedSoftware: (software) => set({ blockedSoftware: software }),
  setFocusStatus: (isActive, remainingTime = 0) => set({ isActive, remainingTime }),
  setFocusTime: (time) => set({ focusTime: time }),
  setSelectedNode: (nodeId) => set({ selectedNode: nodeId }),
  setIsActive: (isActive) => set({ isActive }),
  setRemainingTime: (time) => set({ remainingTime: time }),
  
  // 专注模式控制
  startFocusMode: async () => {
    const { focusTime, blockedWebsites, blockedSoftware } = get()
    try {
      if (window.api && window.api.startFocusMode) {
        await window.api.startFocusMode({
          duration: focusTime * 60, // 转换为秒
          blockedWebsites,
          blockedSoftware
        })
        set({ isActive: true, remainingTime: focusTime * 60 })
      }
    } catch (error) {
      console.error('启动专注模式失败:', error)
      throw error
    }
  },

  stopFocusMode: async () => {
    console.log('🟡 Store: stopFocusMode 被调用')
    try {
      // 设置手动停止标志，防止状态同步覆盖
      if ((window as any).setManualStopFlag) {
        (window as any).setManualStopFlag()
      }
      
      if (window.api && window.api.stopFocusMode) {
        console.log('🟡 Store: 调用 window.api.stopFocusMode')
        await window.api.stopFocusMode()
        console.log('🟡 Store: API 调用成功，更新状态')
        set({ isActive: false, remainingTime: 0 })
        console.log('🟡 Store: 状态更新完成')
      } else {
        console.error('🟡 Store: window.api 或 stopFocusMode 不存在')
        throw new Error('API 不可用')
      }
    } catch (error) {
      console.error('🟡 Store: 停止专注模式失败:', error)
      throw error
    }
  }
}),
    {
      name: 'focus-app-storage', // 存储键名
      partialize: (state) => ({
        blockedWebsites: state.blockedWebsites,
        blockedSoftware: state.blockedSoftware,
        focusTime: state.focusTime
      })
    }
  )
)

// 定期更新专注状态的hook - 修复竞争条件
export const useFocusStatusUpdater = () => {
  const { setFocusStatus, setRemainingTime, isActive } = useAppStore()
  const lastSyncTimeRef = React.useRef<number>(0)
  const manualStopRef = React.useRef<boolean>(false)
  
  React.useEffect(() => {
    const checkStatus = async () => {
      try {
        // 如果刚刚手动停止，跳过这次同步
        if (manualStopRef.current) {
          console.log('🟡 StatusUpdater: 跳过同步，因为刚刚手动停止')
          manualStopRef.current = false
          return
        }
        
        if (window.api && window.api.getFocusStatus) {
          const status = await window.api.getFocusStatus()
          if (status) {
            // 只有当后端状态确实改变时才更新前端状态
            const currentState = useAppStore.getState()
            if (status.isActive !== currentState.isActive || 
                Math.abs(status.remainingTime - currentState.remainingTime) > 2) {
              console.log('🟡 StatusUpdater: 同步后端状态', status)
              setFocusStatus(status.isActive, status.remainingTime)
            }
            lastSyncTimeRef.current = Date.now()
          }
        }
      } catch (error) {
        console.error('获取状态失败:', error)
      }
    }

    checkStatus()
    // 每5秒同步一次后端状态，避免频繁请求
    const interval = setInterval(checkStatus, 5000)
    return () => clearInterval(interval)
  }, [setFocusStatus])

  // 本地倒计时更新 - 只在专注模式激活时运行
  React.useEffect(() => {
    if (!isActive) return

    const timer = setInterval(() => {
      const currentState = useAppStore.getState()
      if (currentState.isActive && currentState.remainingTime > 0) {
        useAppStore.getState().setRemainingTime(Math.max(0, currentState.remainingTime - 1))
      }
    }, 1000)

    return () => clearInterval(timer)
  }, [isActive]) // 只依赖isActive，避免重复创建定时器
  
  // 暴露设置手动停止标志的方法
  React.useEffect(() => {
    // 将标志设置方法添加到全局，供stopFocusMode使用
    (window as any).setManualStopFlag = () => {
      manualStopRef.current = true
      console.log('🟡 StatusUpdater: 设置手动停止标志')
    }
  }, [])
}