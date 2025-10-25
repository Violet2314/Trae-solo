import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Play, Square, Clock, Timer } from 'lucide-react'
import { useAppStore } from '../store/useAppStore'

export function FocusControl() {
  const { 
    isActive, 
    remainingTime, 
    focusTime,
    setFocusTime,
    startFocusMode,
    stopFocusMode
  } = useAppStore()
  const [selectedTime, setSelectedTime] = useState(25)

  const timeOptions = [
    { value: 15, label: '15分钟', subtitle: '快速专注' },
    { value: 25, label: '25分钟', subtitle: '番茄工作法' },
    { value: 45, label: '45分钟', subtitle: '深度工作' },
    { value: 60, label: '1小时', subtitle: '长时专注' }
  ]

  const handleStart = async () => {
    try {
      // 设置选择的专注时间
      setFocusTime(selectedTime)
      // 使用store中的方法启动专注模式
      await startFocusMode()
    } catch (error) {
      console.error('启动专注模式失败:', error)
    }
  }

  const handleStop = async () => {
    console.log('🔴 用户点击停止按钮')
    try {
      console.log('🔴 开始调用 stopFocusMode...')
      await stopFocusMode()
      console.log('🔴 stopFocusMode 调用成功')
    } catch (error) {
      console.error('🔴 停止专注模式失败:', error)
      // 添加用户可见的错误提示
      alert('停止专注模式失败，请重试')
    }
  }

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  const getProgress = () => {
    const totalSeconds = focusTime * 60
    return ((totalSeconds - remainingTime) / totalSeconds) * 100
  }

  if (isActive) {
    return (
      <div className="space-y-6">
        {/* 倒计时显示 */}
        <div className="text-center">
          <div className="relative w-32 h-32 mx-auto mb-6">
            <svg className="w-32 h-32 transform -rotate-90" viewBox="0 0 120 120">
              <circle
                cx="60"
                cy="60"
                r="54"
                fill="none"
                stroke="rgb(229, 231, 235)"
                strokeWidth="8"
              />
              <circle
                cx="60"
                cy="60"
                r="54"
                fill="none"
                stroke="url(#gradient)"
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={`${2 * Math.PI * 54}`}
                strokeDashoffset={`${2 * Math.PI * 54 * (1 - getProgress() / 100)}`}
                className="transition-all duration-1000 ease-out"
              />
              <defs>
                <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#3B82F6" />
                  <stop offset="100%" stopColor="#8B5CF6" />
                </linearGradient>
              </defs>
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-center">
                <div className="text-2xl font-bold text-gray-900">
                  {formatTime(remainingTime)}
                </div>
                <div className="text-xs text-gray-500 mt-1">
                  剩余时间
                </div>
              </div>
            </div>
          </div>
          
          <div className="space-y-2">
            <div className="flex items-center justify-center gap-2">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
              <span className="text-body text-gray-600">专注模式进行中</span>
            </div>
            <p className="text-caption text-gray-500">
              {Math.round(getProgress())}% 已完成
            </p>
          </div>
        </div>

        {/* 停止按钮 - 专注模式中禁用 */}
        <motion.button
          onClick={handleStop}
          disabled={true}
          className="apple-button-danger w-full flex items-center justify-center gap-3 opacity-50 cursor-not-allowed"
          title="专注模式进行中，无法手动停止，请等待倒计时结束"
        >
          <Square className="w-5 h-5" />
          停止专注 (已禁用)
        </motion.button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* 时间选择 */}
      <div>
        <div className="flex items-center gap-2 mb-4">
          <Timer className="w-5 h-5 text-gray-600" />
          <span className="text-subtitle text-gray-800">选择专注时长</span>
        </div>
        
        <div className="space-y-3">
          {timeOptions.map((option) => (
            <motion.button
              key={option.value}
              onClick={() => setSelectedTime(option.value)}
              className={`w-full p-4 rounded-xl transition-all duration-200 text-left ${
                selectedTime === option.value
                  ? 'bg-blue-50 border-2 border-blue-200 shadow-sm'
                  : 'bg-gray-50 border-2 border-transparent hover:bg-gray-100'
              }`}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className={`text-subtitle font-semibold ${
                    selectedTime === option.value ? 'text-blue-700' : 'text-gray-900'
                  }`}>
                    {option.label}
                  </div>
                  <div className="text-caption text-gray-500 mt-1">
                    {option.subtitle}
                  </div>
                </div>
                <div className={`w-4 h-4 rounded-full border-2 transition-all ${
                  selectedTime === option.value
                    ? 'bg-blue-500 border-blue-500'
                    : 'border-gray-300'
                }`}>
                  {selectedTime === option.value && (
                    <div className="w-2 h-2 bg-white rounded-full m-0.5" />
                  )}
                </div>
              </div>
            </motion.button>
          ))}
        </div>
      </div>

      {/* 开始按钮 */}
      <motion.button
        onClick={handleStart}
        className="apple-button-primary w-full flex items-center justify-center gap-3"
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
      >
        <Play className="w-5 h-5" />
        开始专注
      </motion.button>
    </div>
  )
}