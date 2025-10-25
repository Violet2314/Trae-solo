import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { Target, Shield, Laptop, Globe } from 'lucide-react'

interface TreeNode {
  id: string
  name: string
  type: 'folder' | 'file'
  icon: 'software' | 'website'
  description: string
}

interface FileTreeProps {
  onNodeSelect: (nodeId: string) => void
}

export function FileTree({ onNodeSelect }: FileTreeProps) {
  const [selectedNode, setSelectedNode] = useState<string | null>(null)
  
  const treeData: TreeNode[] = [
    {
      id: 'software',
      name: '程序黑名单',
      type: 'folder',
      icon: 'software',
      description: '管理被阻止的应用程序'
    },
    {
      id: 'website',
      name: '网页黑名单',
      type: 'folder',
      icon: 'website',
      description: '管理被阻止的网站'
    }
  ]

  const getNodeIcon = (iconType: string) => {
    switch (iconType) {
      case 'software':
        return (
          <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center">
            <Laptop className="w-5 h-5 text-white" />
          </div>
        )
      case 'website':
        return (
          <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-emerald-600 rounded-xl flex items-center justify-center">
            <Globe className="w-5 h-5 text-white" />
          </div>
        )
      default:
        return (
          <div className="w-10 h-10 bg-gradient-to-br from-gray-400 to-gray-600 rounded-xl flex items-center justify-center">
            <Target className="w-5 h-5 text-white" />
          </div>
        )
    }
  }

  const handleNodeSelect = (nodeId: string) => {
    setSelectedNode(nodeId)
    onNodeSelect(nodeId)
  }

  return (
    <div className="space-y-3">
      {treeData.map((node) => (
        <motion.button
          key={node.id}
          onClick={() => handleNodeSelect(node.id)}
          className={`w-full p-4 rounded-xl transition-all duration-200 ease-out text-left group ${
            selectedNode === node.id
              ? 'apple-nav-item-active'
              : 'apple-nav-item'
          }`}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          <div className="flex items-center gap-4">
            {getNodeIcon(node.icon)}
            <div className="flex-1 min-w-0">
              <h3 className="text-subtitle font-semibold text-gray-900 group-hover:text-blue-600 transition-colors">
                {node.name}
              </h3>
              <p className="text-caption text-gray-500 mt-1">
                {node.description}
              </p>
            </div>
            <div className={`w-2 h-2 rounded-full transition-all duration-200 ${
              selectedNode === node.id ? 'bg-blue-500' : 'bg-gray-300 group-hover:bg-blue-400'
            }`} />
          </div>
        </motion.button>
      ))}
    </div>
  )
}