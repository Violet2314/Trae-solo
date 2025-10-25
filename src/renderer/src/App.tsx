import { FileTree } from './components/FileTree'
import { FocusControl } from './components/FocusControl'
import { ProgramBlacklist } from './components/ProgramBlacklist'
import { WebsiteBlacklist } from './components/WebsiteBlacklist'
import { useAppStore } from './store/useAppStore'
import { useFocusStatusUpdater } from './store/useAppStore'

function App() {
  const { selectedNode } = useAppStore()
  useFocusStatusUpdater()

  const renderContent = () => {
    switch (selectedNode) {
      case 'software':
        return <ProgramBlacklist />
      case 'website':
        return <WebsiteBlacklist />
      default:
        return (
          <div className="apple-card p-12 h-full flex items-center justify-center">
            <div className="text-center">
              <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded-2xl mx-auto mb-6 flex items-center justify-center">
                <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </div>
              <h2 className="text-display text-gray-800 mb-4">专注模式</h2>
              <p className="text-body text-gray-500">选择左侧功能开始配置您的专注环境</p>
            </div>
          </div>
        )
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-display text-gray-900 mb-2">专注助手</h1>
          <p className="text-body text-gray-600">管理您的专注环境，提升工作效率</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 h-[calc(100vh-12rem)]">
          {/* 左侧：导航和控制面板 */}
          <div className="flex flex-col gap-6">
            {/* 功能导航 */}
            <div className="apple-card p-8 flex-1">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-8 h-8 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-lg flex items-center justify-center">
                  <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                  </svg>
                </div>
                <h2 className="text-title text-gray-800">功能选择</h2>
              </div>
              <FileTree onNodeSelect={(nodeId) => useAppStore.getState().setSelectedNode(nodeId)} />
            </div>
            
            {/* 专注控制面板 */}
            <div className="apple-card-elevated p-8">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center">
                  <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <h2 className="text-title text-gray-800">专注控制</h2>
              </div>
              <FocusControl />
            </div>
          </div>

          {/* 右侧：内容显示区域 */}
          <div className="apple-card p-8">
            {renderContent()}
          </div>
        </div>
      </div>
    </div>
  )
}

export default App