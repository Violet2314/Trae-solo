import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Plus, Trash2, Monitor, Play, Square, RefreshCw, Zap, Download, Upload, Star } from 'lucide-react'
import { useAppStore } from '../store/useAppStore'

// 使用全局类型定义，移除本地接口

export function SoftwareBlacklist() {
  const { blockedSoftware, setBlockedSoftware, blockedWebsites, setBlockedWebsites } = useAppStore()
  const [runningProcesses, setRunningProcesses] = useState<Process[]>([])
  const [filteredProcesses, setFilteredProcesses] = useState<Process[]>([])
  const [newSoftware, setNewSoftware] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string>('all')
  const [isLoading, setIsLoading] = useState(false)

  const loadRunningProcesses = async () => {
    setIsLoading(true)
    try {
      if (window.api && window.api.getRunningProcesses) {
        const processes = await window.api.getRunningProcesses()
        setRunningProcesses(processes)
      }
    } catch (error) {
      console.error('获取进程列表失败:', error)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadRunningProcesses()
    const interval = setInterval(loadRunningProcesses, 5000) // 每5秒刷新
    return () => clearInterval(interval)
  }, [])

  // 搜索和过滤进程
  useEffect(() => {
    let filtered = runningProcesses

    // 按类别过滤
    if (selectedCategory !== 'all') {
      filtered = filtered.filter(process => process.category === selectedCategory)
    }

    // 按搜索词过滤
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase()
      filtered = filtered.filter(process => 
        process.displayName.toLowerCase().includes(term) ||
        process.executableName.toLowerCase().includes(term) ||
        process.name.toLowerCase().includes(term)
      )
    }

    setFilteredProcesses(filtered)
  }, [runningProcesses, searchTerm, selectedCategory])

  const addSoftware = () => {
    if (newSoftware.trim() && !blockedSoftware.includes(newSoftware.trim())) {
      setBlockedSoftware([...blockedSoftware, newSoftware.trim()])
      setNewSoftware('')
    }
  }

  const removeSoftware = (software: string) => {
    setBlockedSoftware(blockedSoftware.filter(s => s !== software))
  }

  const addProcessToBlacklist = (process: Process) => {
    // 使用显示名称而不是完整路径
    const softwareName = process.displayName
    if (!blockedSoftware.includes(softwareName)) {
      setBlockedSoftware([...blockedSoftware, softwareName])
    }
  }

  const killProcess = async (processName: string) => {
    try {
      if (window.api && window.api.killProcess) {
        await window.api.killProcess(processName)
        // 重新加载进程列表
        loadRunningProcesses()
      }
    } catch (error) {
      console.error('终止进程失败:', error)
    }
  }

  // 高亮搜索词
  const highlightText = (text: string, searchTerm: string) => {
    if (!searchTerm.trim()) return text
    
    const regex = new RegExp(`(${searchTerm})`, 'gi')
    const parts = text.split(regex)
    
    return parts.map((part, index) => 
      regex.test(part) ? 
        <span key={index} className="bg-yellow-200 text-yellow-800 px-1 rounded">{part}</span> : 
        part
    )
  }

  // 获取类别图标
  const getCategoryIcon = (category: string) => {
    const icons = {
      application: '💻',
      browser: '🌐', 
      media: '🎵',
      game: '🎮',
      system: '⚙️',
      other: '📄'
    }
    return icons[category] || '📄'
  }

  // 获取类别显示名称
  const getCategoryName = (category: string) => {
    const names = {
      application: '应用程序',
      browser: '浏览器',
      media: '媒体软件',
      game: '游戏',
      system: '系统进程',
      other: '其他'
    }
    return names[category] || '其他'
  }

  // 常用软件列表
  const commonSoftware = [
    { name: 'Chrome', displayName: '谷歌浏览器', category: 'browser', icon: '🌐' },
    { name: 'Firefox', displayName: '火狐浏览器', category: 'browser', icon: '🦊' },
    { name: 'Edge', displayName: '微软Edge', category: 'browser', icon: '🌐' },
    { name: 'CloudMusic', displayName: '网易云音乐', category: 'media', icon: '🎵' },
    { name: 'QQMusic', displayName: 'QQ音乐', category: 'media', icon: '🎵' },
    { name: 'Steam', displayName: 'Steam游戏平台', category: 'game', icon: '🎮' },
    { name: 'WeChat', displayName: '微信', category: 'application', icon: '💬' },
    { name: 'QQ', displayName: 'QQ', category: 'application', icon: '🐧' },
    { name: 'DingTalk', displayName: '钉钉', category: 'application', icon: '💼' },
    { name: 'TikTok', displayName: '抖音', category: 'media', icon: '🎬' },
    { name: 'Bilibili', displayName: '哔哩哔哩', category: 'media', icon: '📺' },
    { name: 'Photoshop', displayName: 'Adobe Photoshop', category: 'application', icon: '🎨' }
  ]

  // 导出黑名单配置
  const exportBlacklist = () => {
    const config = {
      blockedWebsites,
      blockedSoftware,
      exportTime: new Date().toISOString(),
      version: '1.0'
    }
    
    const dataStr = JSON.stringify(config, null, 2)
    const dataBlob = new Blob([dataStr], { type: 'application/json' })
    const url = URL.createObjectURL(dataBlob)
    
    const link = document.createElement('a')
    link.href = url
    link.download = `focus-blacklist-${new Date().toISOString().split('T')[0]}.json`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  // 导入黑名单配置
  const importBlacklist = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = (e) => {
      try {
        const config = JSON.parse(e.target?.result as string)
        if (config.blockedWebsites && Array.isArray(config.blockedWebsites)) {
          setBlockedWebsites(config.blockedWebsites)
        }
        if (config.blockedSoftware && Array.isArray(config.blockedSoftware)) {
          setBlockedSoftware(config.blockedSoftware)
        }
        alert('黑名单配置导入成功！')
      } catch (error) {
        alert('导入失败：文件格式不正确')
      }
    }
    reader.readAsText(file)
    // 清空input值，允许重复选择同一文件
    event.target.value = ''
  }

  // 添加常用软件到黑名单
  const addCommonSoftware = (software: typeof commonSoftware[0]) => {
    if (!blockedSoftware.includes(software.name)) {
      setBlockedSoftware([...blockedSoftware, software.name])
    }
  }

  return (
    <div className="space-y-8">
      {/* 添加新程序 */}
      <div className="apple-card p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center">
            <Plus className="w-4 h-4 text-white" />
          </div>
          <h3 className="text-title text-gray-800">添加程序到黑名单</h3>
        </div>
        
        <div className="flex gap-3">
          <input
            type="text"
            value={newSoftware}
            onChange={(e) => setNewSoftware(e.target.value)}
            placeholder="输入程序名称（如：chrome.exe）"
            className="apple-input flex-1"
            onKeyPress={(e) => e.key === 'Enter' && addSoftware()}
          />
          <motion.button
            onClick={addSoftware}
            className="apple-button-primary flex items-center gap-2"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            <Plus className="w-4 h-4" />
            添加
          </motion.button>
        </div>
      </div>

      {/* 常用软件快速选择 */}
      <div className="apple-card p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-lg flex items-center justify-center">
            <Star className="w-4 h-4 text-white" />
          </div>
          <h3 className="text-title text-gray-800">常用软件快速添加</h3>
        </div>
        
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
          {commonSoftware.map((software) => (
            <motion.button
              key={software.name}
              onClick={() => addCommonSoftware(software)}
              disabled={blockedSoftware.includes(software.name)}
              className={`p-3 rounded-xl border transition-all duration-200 ${
                blockedSoftware.includes(software.name)
                  ? 'bg-gray-100 border-gray-200 text-gray-400 cursor-not-allowed'
                  : 'bg-white border-gray-200 hover:border-purple-300 hover:bg-purple-50 text-gray-700'
              }`}
              whileHover={!blockedSoftware.includes(software.name) ? { scale: 1.02 } : {}}
              whileTap={!blockedSoftware.includes(software.name) ? { scale: 0.98 } : {}}
            >
              <div className="text-2xl mb-2">{software.icon}</div>
              <div className="text-sm font-medium">{software.displayName}</div>
              <div className="text-xs text-gray-500 mt-1">{getCategoryName(software.category)}</div>
              {blockedSoftware.includes(software.name) && (
                <div className="text-xs text-green-600 mt-1">✓ 已添加</div>
              )}
            </motion.button>
          ))}
        </div>
      </div>

      {/* 黑名单列表 */}
      <div className="apple-card p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-gradient-to-br from-red-500 to-pink-600 rounded-lg flex items-center justify-center">
              <Monitor className="w-4 h-4 text-white" />
            </div>
            <h3 className="text-title text-gray-800">程序黑名单</h3>
            <div className="status-indicator bg-red-100 text-red-700">
              {blockedSoftware.length} 个程序
            </div>
          </div>
          
          {/* 导入/导出按钮 */}
          <div className="flex gap-2">
            <input
              type="file"
              accept=".json"
              onChange={importBlacklist}
              className="hidden"
              id="import-blacklist"
            />
            <motion.label
              htmlFor="import-blacklist"
              className="apple-button-secondary flex items-center gap-2 cursor-pointer"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              <Upload className="w-4 h-4" />
              导入
            </motion.label>
            <motion.button
              onClick={exportBlacklist}
              className="apple-button-secondary flex items-center gap-2"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              <Download className="w-4 h-4" />
              导出
            </motion.button>
          </div>
        </div>

        <div className="space-y-3">
          {blockedSoftware.map((software, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="flex items-center justify-between p-4 bg-red-50 rounded-xl border border-red-200 hover:bg-red-100 transition-all duration-200"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-red-500 rounded-lg flex items-center justify-center">
                  <Monitor className="w-5 h-5 text-white" />
                </div>
                <div>
                  <div className="text-subtitle font-semibold text-gray-900">{software}</div>
                  <div className="text-caption text-gray-500">已阻止的程序</div>
                </div>
              </div>
              <motion.button
                onClick={() => removeSoftware(software)}
                className="p-2 text-red-500 hover:bg-red-200 rounded-lg transition-colors"
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
              >
                <Trash2 className="w-4 h-4" />
              </motion.button>
            </motion.div>
          ))}
          
          {blockedSoftware.length === 0 && (
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-gray-100 rounded-2xl mx-auto mb-4 flex items-center justify-center">
                <Monitor className="w-8 h-8 text-gray-400" />
              </div>
              <h4 className="text-subtitle text-gray-600 mb-2">暂无黑名单程序</h4>
              <p className="text-caption text-gray-500">添加程序到黑名单以在专注模式下阻止它们运行</p>
            </div>
          )}
        </div>
      </div>

      {/* 当前运行的进程 */}
      <div className="apple-card p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-gradient-to-br from-green-500 to-emerald-600 rounded-lg flex items-center justify-center">
              <Play className="w-4 h-4 text-white" />
            </div>
            <h3 className="text-title text-gray-800">运行中的进程</h3>
            <div className="status-active">
              {filteredProcesses.length} / {runningProcesses.length} 个进程
            </div>
          </div>
          
          <motion.button
            onClick={() => window.location.reload()}
            className="apple-button-secondary flex items-center gap-2"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            <RefreshCw className="w-4 h-4" />
            刷新
          </motion.button>
        </div>

        {/* 搜索和过滤 */}
        <div className="space-y-4 mb-6">
          {/* 搜索框 */}
          <div className="relative">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="搜索软件名称（如：网易云、Chrome、QQ）"
              className="apple-input w-full pl-10"
            />
            <div className="absolute left-3 top-1/2 transform -translate-y-1/2">
              <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
          </div>

          {/* 类别过滤 */}
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setSelectedCategory('all')}
              className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
                selectedCategory === 'all' 
                  ? 'bg-blue-500 text-white' 
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              全部
            </button>
            {['application', 'browser', 'media', 'game', 'system', 'other'].map(category => (
              <button
                key={category}
                onClick={() => setSelectedCategory(category)}
                className={`px-3 py-1.5 rounded-lg text-sm transition-colors flex items-center gap-1 ${
                  selectedCategory === category 
                    ? 'bg-blue-500 text-white' 
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                <span>{getCategoryIcon(category)}</span>
                {getCategoryName(category)}
              </button>
            ))}
          </div>
        </div>
        
        <div className="max-h-96 overflow-y-auto space-y-2">
          {filteredProcesses.map((process) => (
            <motion.div
              key={process.pid}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="flex items-center justify-between p-4 bg-green-50 rounded-xl border border-green-200 hover:bg-green-100 transition-all duration-200"
            >
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <div className="w-10 h-10 bg-green-500 rounded-lg flex items-center justify-center text-lg">
                  {getCategoryIcon(process.category)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-subtitle font-semibold text-gray-900">
                    {highlightText(process.displayName, searchTerm)}
                  </div>
                  <div className="text-caption text-gray-500 truncate">
                    {process.executableName} • PID: {process.pid}
                  </div>
                  {process.cmd && (
                    <div className="text-caption text-gray-400 truncate mt-1" title={process.cmd}>
                      路径: {process.cmd}
                    </div>
                  )}
                </div>
                <div className="flex-shrink-0">
                  <span className={`px-2 py-1 rounded-full text-xs ${
                    process.category === 'system' ? 'bg-gray-100 text-gray-600' :
                    process.category === 'application' ? 'bg-blue-100 text-blue-600' :
                    process.category === 'browser' ? 'bg-purple-100 text-purple-600' :
                    process.category === 'media' ? 'bg-pink-100 text-pink-600' :
                    process.category === 'game' ? 'bg-orange-100 text-orange-600' :
                    'bg-gray-100 text-gray-600'
                  }`}>
                    {getCategoryName(process.category)}
                  </span>
                </div>
              </div>
              
              <div className="flex gap-2 flex-shrink-0 ml-4">
                <motion.button
                  onClick={() => addProcessToBlacklist(process)}
                  className="px-3 py-1.5 bg-orange-500 text-white text-sm rounded-lg hover:bg-orange-600 transition-colors"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  title="添加到黑名单"
                >
                  加入黑名单
                </motion.button>
                <motion.button
                  onClick={() => killProcess(process.name)}
                  className="p-1.5 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  title="终止进程"
                >
                  <Zap className="w-4 h-4" />
                </motion.button>
              </div>
            </motion.div>
          ))}
          
          {filteredProcesses.length === 0 && runningProcesses.length > 0 && (
            <div className="text-center py-8">
              <div className="w-12 h-12 bg-gray-100 rounded-xl mx-auto mb-3 flex items-center justify-center">
                <svg className="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
              <p className="text-caption text-gray-500">没有找到匹配的进程</p>
              <p className="text-caption text-gray-400 mt-1">尝试调整搜索词或选择不同的类别</p>
            </div>
          )}
          
          {runningProcesses.length === 0 && (
            <div className="text-center py-8">
              <div className="w-12 h-12 bg-gray-100 rounded-xl mx-auto mb-3 flex items-center justify-center">
                <Play className="w-6 h-6 text-gray-400" />
              </div>
              <p className="text-caption text-gray-500">暂无运行中的进程</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}