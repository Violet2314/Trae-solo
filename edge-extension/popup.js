// Edge扩展弹窗脚本
document.addEventListener('DOMContentLoaded', function() {
  const connectionDot = document.getElementById('connectionDot');
  const connectionText = document.getElementById('connectionText');
  const statusIcon = document.getElementById('statusIcon');
  const statusText = document.getElementById('statusText');
  const statusDetail = document.getElementById('statusDetail');
  const countdown = document.getElementById('countdown');
  const blockedSites = document.getElementById('blockedSites');
  const siteList = document.getElementById('siteList');
  const openElectronBtn = document.getElementById('openElectronBtn');
  const refreshBtn = document.getElementById('refreshBtn');
  
  let countdownTimer = null;
  
  // 获取后台状态
  function getBackgroundState() {
    chrome.runtime.sendMessage({ type: 'getState' }, (response) => {
      if (response) {
        updateUI(response);
      } else {
        // 如果没有响应，显示未连接状态
        updateUI({ connected: false, focusState: { isActive: false } });
      }
    });
  }
  
  // 更新UI
  function updateUI(state) {
    // 更新连接状态
    if (state.connected) {
      connectionDot.classList.add('connected');
      connectionText.textContent = '已连接到Electron应用';
    } else {
      connectionDot.classList.remove('connected');
      connectionText.textContent = '未连接到Electron应用';
    }
    
    // 更新专注状态
    if (state.focusState && state.focusState.isActive) {
      statusIcon.textContent = '🎯';
      statusText.textContent = '专注模式已开启';
      statusDetail.textContent = '正在阻止访问分心网站';
      
      if (state.focusState.endTime) {
        countdown.classList.remove('hidden');
        startCountdown(state.focusState.endTime);
      }
      
      // 显示被阻止的网站
      if (state.focusState.blockedSites && state.focusState.blockedSites.length > 0) {
        blockedSites.classList.remove('hidden');
        updateBlockedSitesList(state.focusState.blockedSites);
      }
    } else {
      statusIcon.textContent = '⏸️';
      statusText.textContent = '专注模式未开启';
      statusDetail.textContent = '点击Electron应用开始专注';
      countdown.classList.add('hidden');
      blockedSites.classList.add('hidden');
      
      if (countdownTimer) {
        clearInterval(countdownTimer);
        countdownTimer = null;
      }
    }
  }
  
  // 开始倒计时
  function startCountdown(endTime) {
    if (countdownTimer) {
      clearInterval(countdownTimer);
    }
    
    countdownTimer = setInterval(() => {
      const now = new Date().getTime();
      const end = new Date(endTime).getTime();
      const timeLeft = end - now;
      
      if (timeLeft <= 0) {
        clearInterval(countdownTimer);
        countdown.textContent = '00:00';
        // 刷新状态
        setTimeout(getBackgroundState, 1000);
        return;
      }
      
      const minutes = Math.floor(timeLeft / (1000 * 60));
      const seconds = Math.floor((timeLeft % (1000 * 60)) / 1000);
      
      countdown.textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }, 1000);
  }
  
  // 更新被阻止网站列表
  function updateBlockedSitesList(sites) {
    siteList.innerHTML = '';
    sites.forEach(site => {
      const siteItem = document.createElement('div');
      siteItem.className = 'site-item';
      siteItem.textContent = site;
      siteList.appendChild(siteItem);
    });
  }
  
  // 打开Electron应用
  openElectronBtn.addEventListener('click', () => {
    // 尝试通过协议打开Electron应用
    // 这需要在Electron应用中注册自定义协议
    window.open('focus-app://open', '_blank');
  });
  
  // 刷新连接
  refreshBtn.addEventListener('click', () => {
    chrome.runtime.sendMessage({ type: 'reconnect' }, (response) => {
      setTimeout(getBackgroundState, 1000);
    });
  });
  
  // 监听来自background的消息
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === 'stateUpdate') {
      updateUI(message.state);
    }
  });
  
  // 初始化
  getBackgroundState();
  
  // 定期刷新状态
  setInterval(getBackgroundState, 5000);
});