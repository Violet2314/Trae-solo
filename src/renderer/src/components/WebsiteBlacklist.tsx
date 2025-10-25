import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { Plus, Trash2, Globe, Star, Zap } from 'lucide-react'
import { useAppStore } from '../store/useAppStore'

export function WebsiteBlacklist() {
  const { blockedWebsites, setBlockedWebsites } = useAppStore()
  const [newWebsite, setNewWebsite] = useState('')

  const addWebsite = () => {
    if (newWebsite.trim() && !blockedWebsites.includes(newWebsite.trim())) {
      setBlockedWebsites([...blockedWebsites, newWebsite.trim()])
      setNewWebsite('')
    }
  }

  const removeWebsite = (website: string) => {
    setBlockedWebsites(blockedWebsites.filter(w => w !== website))
  }

  const commonWebsites = [
    { name: 'facebook.com', category: '社交媒体', color: 'blue' },
    { name: 'twitter.com', category: '社交媒体', color: 'blue' },
    { name: 'instagram.com', category: '社交媒体', color: 'pink' },
    { name: 'youtube.com', category: '视频娱乐', color: 'red' },
    { name: 'tiktok.com', category: '短视频', color: 'purple' },
    { name: 'reddit.com', category: '论坛社区', color: 'orange' },
    { name: 'netflix.com', category: '流媒体', color: 'red' },
    { name: 'twitch.tv', category: '直播平台', color: 'purple' }
  ]

  const addCommonWebsite = (website: string) => {
    if (!blockedWebsites.includes(website)) {
      setBlockedWebsites([...blockedWebsites, website])
    }
  }

  const getColorClasses = (color: string) => {
    const colorMap: Record<string, string> = {
      blue: 'bg-blue-100 text-blue-700 border-blue-200',
      pink: 'bg-pink-100 text-pink-700 border-pink-200',
      red: 'bg-red-100 text-red-700 border-red-200',
      purple: 'bg-purple-100 text-purple-700 border-purple-200',
      orange: 'bg-orange-100 text-orange-700 border-orange-200'
    }
    return colorMap[color] || 'bg-gray-100 text-gray-700 border-gray-200'
  }

  return (
    <div className="space-y-8">
      {/* 添加新网站 */}
      <div className="apple-card p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-8 h-8 bg-gradient-to-br from-green-500 to-emerald-600 rounded-lg flex items-center justify-center">
            <Plus className="w-4 h-4 text-white" />
          </div>
          <h3 className="text-title text-gray-800">添加网站到黑名单</h3>
        </div>
        
        <div className="flex gap-3">
          <input
            type="text"
            value={newWebsite}
            onChange={(e) => setNewWebsite(e.target.value)}
            placeholder="输入网站域名（如：facebook.com）"
            className="apple-input flex-1"
            onKeyPress={(e) => e.key === 'Enter' && addWebsite()}
          />
          <motion.button
            onClick={addWebsite}
            className="apple-button-primary flex items-center gap-2"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            <Plus className="w-4 h-4" />
            添加
          </motion.button>
        </div>
      </div>

      {/* 常用网站快速添加 */}
      <div className="apple-card p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-8 h-8 bg-gradient-to-br from-yellow-500 to-orange-600 rounded-lg flex items-center justify-center">
            <Star className="w-4 h-4 text-white" />
          </div>
          <h3 className="text-title text-gray-800">常用网站</h3>
          <div className="status-indicator bg-yellow-100 text-yellow-700">
            快速添加
          </div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {commonWebsites.map((website) => (
            <motion.button
              key={website.name}
              onClick={() => {
                if (!blockedWebsites.includes(website.name)) {
                  setBlockedWebsites([...blockedWebsites, website.name])
                }
              }}
              disabled={blockedWebsites.includes(website.name)}
              className={`p-4 rounded-xl border-2 transition-all duration-200 text-left ${
                blockedWebsites.includes(website.name)
                  ? 'bg-gray-100 border-gray-300 opacity-50 cursor-not-allowed'
                  : `${getColorClasses(website.color)} hover:shadow-md`
              }`}
              whileHover={!blockedWebsites.includes(website.name) ? { scale: 1.02 } : {}}
              whileTap={!blockedWebsites.includes(website.name) ? { scale: 0.98 } : {}}
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-subtitle font-semibold">{website.name}</div>
                  <div className="text-caption mt-1">{website.category}</div>
                </div>
                <div className="flex items-center">
                  {blockedWebsites.includes(website.name) ? (
                    <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center">
                      <Zap className="w-3 h-3 text-white" />
                    </div>
                  ) : (
                    <Plus className="w-5 h-5 opacity-60" />
                  )}
                </div>
              </div>
            </motion.button>
          ))}
        </div>
      </div>

      {/* 黑名单列表 */}
      <div className="apple-card p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-8 h-8 bg-gradient-to-br from-red-500 to-pink-600 rounded-lg flex items-center justify-center">
            <Globe className="w-4 h-4 text-white" />
          </div>
          <h3 className="text-title text-gray-800">网站黑名单</h3>
          <div className="status-indicator bg-red-100 text-red-700">
            {blockedWebsites.length} 个网站
          </div>
        </div>

        <div className="space-y-3">
          {blockedWebsites.map((website, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="flex items-center justify-between p-4 bg-red-50 rounded-xl border border-red-200 hover:bg-red-100 transition-all duration-200"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-red-500 rounded-lg flex items-center justify-center">
                  <Globe className="w-5 h-5 text-white" />
                </div>
                <div>
                  <div className="text-subtitle font-semibold text-gray-900">{website}</div>
                  <div className="text-caption text-gray-500">已阻止的网站</div>
                </div>
              </div>
              <motion.button
                onClick={() => removeWebsite(website)}
                className="p-2 text-red-500 hover:bg-red-200 rounded-lg transition-colors"
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
              >
                <Trash2 className="w-4 h-4" />
              </motion.button>
            </motion.div>
          ))}
          
          {blockedWebsites.length === 0 && (
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-gray-100 rounded-2xl mx-auto mb-4 flex items-center justify-center">
                <Globe className="w-8 h-8 text-gray-400" />
              </div>
              <h4 className="text-subtitle text-gray-600 mb-2">暂无黑名单网站</h4>
              <p className="text-caption text-gray-500">添加网站到黑名单以在专注模式下阻止访问</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}