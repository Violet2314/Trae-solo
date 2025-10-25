import { app, shell, BrowserWindow, ipcMain, Tray, Menu, dialog } from 'electron'
import { join } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import WebSocket from 'ws'
// ps-list 将通过动态导入使用
import { exec } from 'child_process'
import { promisify } from 'util'

const execAsync = promisify(exec)

// For now, we'll use a placeholder for the icon
const icon = join(__dirname, '../../resources/icon.png')

let mainWindow: BrowserWindow
let tray: Tray | null = null
let isQuitting = false
let hasShownTrayNotification = false
let wss: WebSocket.Server | null = null
let focusMode = {
  isActive: false,
  endTime: 0,
  blockedWebsites: [] as string[],
  blockedSoftware: [] as string[]
}

let processMonitorInterval: NodeJS.Timeout | null = null

function createTray(): void {
  tray = new Tray(icon)
  
  const contextMenu = Menu.buildFromTemplate([
    {
      label: '显示窗口',
      click: () => {
        if (mainWindow) {
          mainWindow.show()
          mainWindow.focus()
        }
      }
    },
    {
      label: '隐藏窗口',
      click: () => {
        if (mainWindow) {
          mainWindow.hide()
        }
      }
    },
    { type: 'separator' },
    {
      label: '退出应用',
      click: () => {
        if (focusMode.isActive) {
          dialog.showMessageBoxSync(mainWindow, {
            type: 'warning',
            title: '专注模式进行中',
            message: '专注模式正在进行中，无法退出应用！',
            detail: '请等待专注模式结束后再尝试退出。',
            buttons: ['确定']
          })
          return
        }
        isQuitting = true
        app.quit()
      }
    }
  ])
  
  tray.setContextMenu(contextMenu)
  tray.setToolTip('专注助手')
  
  // 双击托盘图标显示/隐藏窗口
  tray.on('double-click', () => {
    if (mainWindow) {
      if (mainWindow.isVisible()) {
        mainWindow.hide()
      } else {
        mainWindow.show()
        mainWindow.focus()
      }
    }
  })
}

function createWindow(): void {
  // Create the browser window.
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    show: false,
    autoHideMenuBar: true,
    ...(process.platform === 'linux' ? { icon } : {}),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false,
      nodeIntegration: false,
      contextIsolation: true
    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow.show()
  })

  // 处理窗口关闭事件
  mainWindow.on('close', (event) => {
    if (!isQuitting) {
      event.preventDefault()
      
      // 如果专注模式激活，禁止关闭
      if (focusMode.isActive) {
        dialog.showMessageBoxSync(mainWindow, {
          type: 'warning',
          title: '专注模式进行中',
          message: '专注模式正在进行中，无法关闭应用！',
          detail: '请等待专注模式结束后再尝试关闭。',
          buttons: ['确定']
        })
        return
      }
      
      // 最小化到托盘
      mainWindow.hide()
      
      // 首次最小化时显示提示
      if (!hasShownTrayNotification) {
        tray?.displayBalloon({
          title: '专注助手',
          content: '应用已最小化到系统托盘，双击托盘图标可重新打开窗口。'
        })
        hasShownTrayNotification = true
      }
    }
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  // HMR for renderer base on electron-vite cli.
  // Load the remote URL for development or the local html file for production.
  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

// WebSocket 服务器
function startWebSocketServer() {
  wss = new WebSocket.Server({ port: 8080 })
  
  wss.on('connection', (ws) => {
    console.log('浏览器插件已连接')
    
    // 立即发送当前状态
    const currentStatus = {
      type: focusMode.isActive ? 'START_FOCUS_MODE' : 'STOP_FOCUS_MODE',
      data: {
        isActive: focusMode.isActive,
        endTime: focusMode.endTime,
        blockedSites: focusMode.blockedWebsites,
        blockedSoftware: focusMode.blockedSoftware
      }
    }
    console.log('插件连接时发送状态:', currentStatus)
    ws.send(JSON.stringify(currentStatus))
    
    ws.on('message', (message) => {
      try {
        const data = JSON.parse(message.toString())
        console.log('收到插件消息:', data)
        
        // 处理插件请求
        if (data.type === 'getStatus') {
          ws.send(JSON.stringify(currentStatus))
        }
      } catch (error) {
        console.error('解析消息失败:', error)
      }
    })
    
    ws.on('close', () => {
      console.log('插件连接断开')
    })
    
    ws.on('error', (error) => {
      console.error('WebSocket错误:', error)
    })
  })
  
  console.log('WebSocket 服务器启动在端口 8080')
}

// 进程监控功能
async function getRunningProcesses() {
  try {
    const { default: psList } = await import('ps-list')
    const processes = await psList()
    
    // 过滤和增强进程信息
    const enhancedProcesses = processes
      .filter(proc => proc.name && proc.name.trim() !== '') // 过滤空名称
      .map(proc => {
        // 提取可执行文件名（去掉路径）
        const executableName = proc.name.split(/[/\\]/).pop() || proc.name
        
        // 提取软件显示名称（去掉.exe等扩展名）
        const displayName = executableName.replace(/\.(exe|app|dmg)$/i, '')
        
        return {
          pid: proc.pid,
          name: proc.name,
          executableName,
          displayName,
          cmd: proc.cmd || '',
          // 添加软件类型判断
          category: categorizeProcess(executableName.toLowerCase())
        }
      })
      // 按显示名称排序，常用软件排在前面
      .sort((a, b) => {
        const categoryOrder = { 'application': 0, 'browser': 1, 'media': 2, 'game': 3, 'system': 4, 'other': 5 }
        const aCat = categoryOrder[a.category] || 5
        const bCat = categoryOrder[b.category] || 5
        
        if (aCat !== bCat) return aCat - bCat
        return a.displayName.localeCompare(b.displayName)
      })
    
    return enhancedProcesses
  } catch (error) {
    console.error('获取进程列表失败:', error)
    return []
  }
}

// 进程分类函数
function categorizeProcess(executableName: string): string {
  const browsers = ['chrome', 'firefox', 'edge', 'safari', 'opera', 'brave']
  const media = ['vlc', 'potplayer', 'cloudmusic', 'spotify', 'itunes', 'foobar', 'aimp']
  const games = ['steam', 'origin', 'uplay', 'epicgames', 'battle.net', 'lol', 'dota', 'csgo']
  const applications = ['code', 'notepad', 'photoshop', 'word', 'excel', 'powerpoint', 'discord', 'qq', 'wechat']
  const system = ['explorer', 'winlogon', 'csrss', 'smss', 'services', 'lsass', 'svchost']
  
  if (browsers.some(browser => executableName.includes(browser))) return 'browser'
  if (media.some(app => executableName.includes(app))) return 'media'
  if (games.some(game => executableName.includes(game))) return 'game'
  if (applications.some(app => executableName.includes(app))) return 'application'
  if (system.some(sys => executableName.includes(sys))) return 'system'
  
  return 'other'
}

async function killProcess(processName: string) {
  try {
    if (process.platform === 'win32') {
      await execAsync(`taskkill /f /im "${processName}"`)
    } else {
      await execAsync(`pkill -f "${processName}"`)
    }
    console.log(`已终止进程: ${processName}`)
    return true
  } catch (error) {
    console.error(`终止进程失败 ${processName}:`, error)
    return false
  }
}

function startProcessMonitoring() {
  if (processMonitorInterval) {
    clearInterval(processMonitorInterval)
  }
  
  processMonitorInterval = setInterval(async () => {
    if (!focusMode.isActive || focusMode.blockedSoftware.length === 0) {
      return
    }
    
    const processes = await getRunningProcesses()
    
    for (const blockedSoftware of focusMode.blockedSoftware) {
      const runningProcess = processes.find(proc => {
        const blockedLower = blockedSoftware.toLowerCase()
        const procNameLower = proc.name.toLowerCase()
        const executableLower = proc.executableName.toLowerCase()
        const displayLower = proc.displayName.toLowerCase()
        
        // 多种匹配方式：
        // 1. 完整名称匹配
        if (procNameLower === blockedLower || executableLower === blockedLower || displayLower === blockedLower) {
          return true
        }
        
        // 2. 包含匹配
        if (procNameLower.includes(blockedLower) || executableLower.includes(blockedLower) || displayLower.includes(blockedLower)) {
          return true
        }
        
        // 3. 模糊匹配（去掉常见后缀）
        const cleanBlocked = blockedLower.replace(/\.(exe|app|dmg)$/i, '')
        const cleanExecutable = executableLower.replace(/\.(exe|app|dmg)$/i, '')
        const cleanDisplay = displayLower.replace(/\.(exe|app|dmg)$/i, '')
        
        if (cleanExecutable.includes(cleanBlocked) || cleanDisplay.includes(cleanBlocked) || cleanBlocked.includes(cleanExecutable)) {
          return true
        }
        
        // 4. 命令行路径匹配
        if (proc.cmd && proc.cmd.toLowerCase().includes(blockedLower)) {
          return true
        }
        
        return false
      })
      
      if (runningProcess) {
        console.log(`检测到黑名单软件运行: ${runningProcess.displayName} (${runningProcess.executableName})`)
        await killProcess(runningProcess.name)
      }
    }
  }, 2000) // 每2秒检查一次
}

function stopProcessMonitoring() {
  if (processMonitorInterval) {
    clearInterval(processMonitorInterval)
    processMonitorInterval = null
  }
}

// IPC 处理器
ipcMain.handle('start-focus-mode', async (_, data) => {
  focusMode = {
    isActive: true,
    endTime: Date.now() + data.duration * 1000,
    blockedWebsites: data.blockedWebsites || [],
    blockedSoftware: data.blockedSoftware || []
  }
  
  // 开始进程监控
  startProcessMonitoring()
  
  // 通知所有连接的插件
  if (wss) {
    wss.clients.forEach(client => {
      if (client.readyState === WebSocket.OPEN) {
        const message = {
          type: 'START_FOCUS_MODE',
          data: {
            isActive: focusMode.isActive,
            endTime: focusMode.endTime,
            blockedSites: focusMode.blockedWebsites, // 使用插件期望的字段名
            blockedSoftware: focusMode.blockedSoftware
          }
        }
        console.log('发送给插件的消息:', message)
        client.send(JSON.stringify(message))
      }
    })
  }
  
  // 设置定时器自动停止
  setTimeout(() => {
    if (focusMode.isActive) {
      stopFocusMode()
    }
  }, data.duration * 1000)
  
  return { success: true }
})

ipcMain.handle('stop-focus-mode', async () => {
  console.log('🟢 Main: 收到停止专注模式请求')
  stopFocusMode()
  console.log('🟢 Main: stopFocusMode 调用完成')
  return { success: true }
})

ipcMain.handle('get-focus-status', async () => {
  if (focusMode.isActive && focusMode.endTime > 0) {
    const now = Date.now()
    const remainingTime = Math.max(0, Math.floor((focusMode.endTime - now) / 1000))
    
    // 如果时间到了，自动停止专注模式
    if (remainingTime <= 0) {
      stopFocusMode()
      return { ...focusMode, remainingTime: 0 }
    }
    
    return { ...focusMode, remainingTime }
  }
  
  return { ...focusMode, remainingTime: 0 }
})

ipcMain.handle('get-running-processes', async () => {
  return await getRunningProcesses()
})

ipcMain.handle('kill-process', async (_, processName: string) => {
  return await killProcess(processName)
})

function stopFocusMode() {
  console.log('🟢 Main: stopFocusMode 函数开始执行')
  console.log('🟢 Main: 当前专注状态:', focusMode.isActive)
  
  focusMode.isActive = false
  focusMode.endTime = 0
  console.log('🟢 Main: 专注状态已重置')
  
  // 停止进程监控
  stopProcessMonitoring()
  console.log('🟢 Main: 进程监控已停止')
  
  // 通知所有连接的插件
  if (wss) {
    console.log('🟢 Main: 通知浏览器插件停止专注模式')
    wss.clients.forEach(client => {
      if (client.readyState === WebSocket.OPEN) {
        const message = {
          type: 'STOP_FOCUS_MODE',
          data: {
            isActive: focusMode.isActive,
            endTime: focusMode.endTime,
            blockedSites: focusMode.blockedWebsites,
            blockedSoftware: focusMode.blockedSoftware
          }
        }
        console.log('🟢 Main: 发送停止消息给插件:', message)
        client.send(JSON.stringify(message))
      }
    })
  } else {
    console.log('🟢 Main: WebSocket 服务器不存在')
  }
  
  console.log('🟢 Main: stopFocusMode 函数执行完成')
}

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
app.whenReady().then(() => {
  // Set app user model id for windows
  electronApp.setAppUserModelId('com.electron')

  // Default open or close DevTools by F12 in development
  // and ignore CommandOrControl + R in production.
  // see https://github.com/alex8088/electron-toolkit/tree/master/packages/utils
  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  createWindow()
  createTray()
  startWebSocketServer()

  app.on('activate', function () {
    // On macOS it's common to re-create a window in the app when the
    // dock icon is clicked and there are no other windows open.
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    } else if (mainWindow) {
      mainWindow.show()
      mainWindow.focus()
    }
  })
})

// 修改窗口关闭行为 - 不自动退出应用，保持托盘运行
app.on('window-all-closed', () => {
  // 不自动退出应用，让它在托盘中继续运行
  // 只有在明确退出时才关闭应用
})

app.on('before-quit', (event) => {
  // 如果专注模式激活且不是强制退出，阻止退出
  if (focusMode.isActive && !isQuitting) {
    event.preventDefault()
    dialog.showMessageBoxSync(mainWindow, {
      type: 'warning',
      title: '专注模式进行中',
      message: '专注模式正在进行中，无法退出应用！',
      detail: '请等待专注模式结束后再尝试退出。',
      buttons: ['确定']
    })
    return
  }
  
  // 清理资源
  if (wss) {
    wss.close()
  }
  
  if (tray) {
    tray.destroy()
  }
})

// In this file you can include the rest of your app"s main process
// code. You can also put them in separate files and require them here.