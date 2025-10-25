// Edge扩展后台服务工作者
let ws = null;
let focusState = {
  isActive: false,
  endTime: null,
  blockedSites: []
};

// 连接到Electron应用的WebSocket服务器
function connectToElectron() {
  try {
    ws = new WebSocket('ws://localhost:8080');
    
    ws.onopen = () => {
      console.log('已连接到Electron应用');
      // 请求当前状态
      ws.send(JSON.stringify({ type: 'getStatus' }));
    };
    
    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        handleElectronMessage(data);
      } catch (error) {
        console.error('解析消息失败:', error);
      }
    };
    
    ws.onclose = () => {
      console.log('与Electron应用连接断开，5秒后重试');
      setTimeout(connectToElectron, 5000);
    };
    
    ws.onerror = (error) => {
      console.error('WebSocket连接错误:', error);
    };
  } catch (error) {
    console.error('连接失败:', error);
    setTimeout(connectToElectron, 5000);
  }
}

// 处理来自Electron的消息
function handleElectronMessage(data) {
  console.log('收到Electron消息:', data);
  
  switch (data.type) {
    case 'START_FOCUS_MODE':
      focusState.isActive = data.data.isActive;
      focusState.endTime = data.data.endTime;
      focusState.blockedSites = data.data.blockedSites || [];
      console.log('开始专注模式，阻止网站:', focusState.blockedSites);
      updateBlockingRules();
      saveState();
      break;
      
    case 'STOP_FOCUS_MODE':
      focusState.isActive = false;
      focusState.endTime = null;
      focusState.blockedSites = [];
      console.log('停止专注模式');
      clearBlockingRules();
      saveState();
      break;
      
    case 'statusUpdate':
      focusState = { ...focusState, ...data.status };
      if (focusState.isActive) {
        updateBlockingRules();
      } else {
        clearBlockingRules();
      }
      saveState();
      break;
      
    case 'blacklistUpdate':
      focusState.blockedSites = data.blockedSites || [];
      if (focusState.isActive) {
        updateBlockingRules();
      }
      saveState();
      break;
      
    default:
      console.log('未知消息类型:', data.type);
  }
}

// 更新阻止规则
async function updateBlockingRules() {
  try {
    console.log('开始更新阻止规则...');
    console.log('当前专注状态:', focusState);
    
    // 清除现有规则
    await chrome.declarativeNetRequest.updateDynamicRules({
      removeRuleIds: Array.from({ length: 1000 }, (_, i) => i + 1)
    });
    
    if (!focusState.isActive || !focusState.blockedSites.length) {
      console.log('专注模式未激活或无阻止网站');
      return;
    }
    
    // 创建新规则 - 使用正确的URL匹配语法
    const rules = [];
    let ruleId = 1;
    
    focusState.blockedSites.forEach((site) => {
      // 移除协议前缀和尾部斜杠
      const cleanSite = site.replace(/^https?:\/\//, '').replace(/\/$/, '');
      
      // 为每个网站创建多个规则以覆盖不同情况
      const urlPatterns = [
        `*://${cleanSite}/*`,           // 精确匹配 + 路径
        `*://www.${cleanSite}/*`,       // www版本 + 路径
        `*://*.${cleanSite}/*`,         // 子域名 + 路径
        `*://${cleanSite}`,             // 精确匹配无路径
        `*://www.${cleanSite}`,         // www版本无路径
        `*://*.${cleanSite}`            // 子域名无路径
      ];
      
      urlPatterns.forEach((pattern) => {
        rules.push({
          id: ruleId++,
          priority: 1,
          action: {
            type: 'redirect',
            redirect: {
              extensionPath: '/blocked.html'
            }
          },
          condition: {
            urlFilter: pattern,
            resourceTypes: ['main_frame', 'sub_frame']
          }
        });
      });
    });
    
    // 添加新规则
    if (rules.length > 0) {
      await chrome.declarativeNetRequest.updateDynamicRules({
        addRules: rules
      });
      console.log(`已更新阻止规则，共${rules.length}条规则，覆盖${focusState.blockedSites.length}个网站`);
      console.log('阻止的网站:', focusState.blockedSites);
      console.log('生成的规则:', rules.map(r => r.condition.urlFilter));
      
      // 验证规则是否成功添加
      const currentRules = await chrome.declarativeNetRequest.getDynamicRules();
      console.log('当前活动规则数量:', currentRules.length);
    }
  } catch (error) {
    console.error('更新阻止规则失败:', error);
    console.error('错误详情:', error.message);
  }
}

// 清除阻止规则
async function clearBlockingRules() {
  try {
    await chrome.declarativeNetRequest.updateDynamicRules({
      removeRuleIds: Array.from({ length: 1000 }, (_, i) => i + 1)
    });
    console.log('已清除所有阻止规则');
  } catch (error) {
    console.error('清除阻止规则失败:', error);
  }
}

// 监听标签页更新 - 备用阻止机制
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && focusState.isActive && tab.url) {
    try {
      const url = new URL(tab.url);
      const hostname = url.hostname;
      
      // 检查是否访问了被阻止的网站
      const isBlocked = focusState.blockedSites.some(site => {
        const cleanSite = site.replace(/^https?:\/\//, '').replace(/\/$/, '');
        return hostname === cleanSite || 
               hostname === `www.${cleanSite}` || 
               hostname.endsWith(`.${cleanSite}`);
      });
      
      if (isBlocked) {
        console.log(`检测到访问被阻止的网站: ${hostname}`);
        // 重定向到阻止页面
        chrome.tabs.update(tabId, {
          url: chrome.runtime.getURL('blocked.html')
        });
      }
    } catch (error) {
      console.error('处理标签页更新时出错:', error);
    }
  }
});

// 监听扩展图标点击
chrome.action.onClicked.addListener((tab) => {
  // 打开弹窗（这个在manifest中已配置）
});

// 存储状态到本地
function saveState() {
  chrome.storage.local.set({ focusState });
}

// 从本地恢复状态
async function restoreState() {
  try {
    const result = await chrome.storage.local.get(['focusState']);
    if (result.focusState) {
      focusState = result.focusState;
      
      // 检查专注是否已过期
      if (focusState.isActive && focusState.endTime) {
        if (new Date() > new Date(focusState.endTime)) {
          focusState.isActive = false;
          focusState.endTime = null;
          clearBlockingRules();
        } else {
          updateBlockingRules();
        }
      }
    }
  } catch (error) {
    console.error('恢复状态失败:', error);
  }
}

// 定期检查专注状态
function checkFocusStatus() {
  if (focusState.isActive && focusState.endTime) {
    if (new Date() > new Date(focusState.endTime)) {
      focusState.isActive = false;
      focusState.endTime = null;
      clearBlockingRules();
      saveState();
    }
  }
}

// 扩展启动时初始化
chrome.runtime.onStartup.addListener(() => {
  restoreState();
  connectToElectron();
});

chrome.runtime.onInstalled.addListener(() => {
  restoreState();
  connectToElectron();
});

// 处理来自popup的消息
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.type === 'getState') {
    sendResponse({
      connected: ws && ws.readyState === WebSocket.OPEN,
      focusState: focusState
    });
  }
  return true; // 保持消息通道开放
});

// 定期保存状态和检查专注状态
setInterval(() => {
  saveState();
  checkFocusStatus();
}, 1000);

// 立即连接
connectToElectron()