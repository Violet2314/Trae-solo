// Edge扩展阻止页面脚本
document.addEventListener('DOMContentLoaded', function() {
  const countdownElement = document.getElementById('countdown');
  const progressFill = document.getElementById('progressFill');
  const blockedUrl = document.getElementById('blockedUrl');
  
  let countdownTimer = null;
  let totalDuration = 0;
  let startTime = null;
  
  // 显示被阻止的URL
  function displayBlockedUrl() {
    const urlParams = new URLSearchParams(window.location.search);
    const originalUrl = urlParams.get('url') || document.referrer || '未知网站';
    blockedUrl.textContent = originalUrl;
  }
  
  // 获取专注状态
  function getFocusStatus() {
    chrome.runtime.sendMessage({ type: 'getFocusStatus' }, (response) => {
      if (response && response.isActive && response.endTime) {
        startCountdown(response.endTime, response.startTime);
      } else {
        // 如果专注已结束，重定向回原页面
        redirectToOriginalPage();
      }
    });
  }
  
  // 开始倒计时
  function startCountdown(endTime, focusStartTime) {
    const end = new Date(endTime).getTime();
    startTime = focusStartTime ? new Date(focusStartTime).getTime() : Date.now();
    totalDuration = end - startTime;
    
    if (countdownTimer) {
      clearInterval(countdownTimer);
    }
    
    countdownTimer = setInterval(() => {
      const now = Date.now();
      const timeLeft = end - now;
      
      if (timeLeft <= 0) {
        clearInterval(countdownTimer);
        countdownElement.textContent = '00:00';
        progressFill.style.width = '100%';
        
        // 专注结束，重定向回原页面
        setTimeout(() => {
          redirectToOriginalPage();
        }, 2000);
        return;
      }
      
      // 更新倒计时显示
      const minutes = Math.floor(timeLeft / (1000 * 60));
      const seconds = Math.floor((timeLeft % (1000 * 60)) / 1000);
      countdownElement.textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
      
      // 更新进度条
      const elapsed = now - startTime;
      const progress = Math.min((elapsed / totalDuration) * 100, 100);
      progressFill.style.width = `${progress}%`;
    }, 1000);
  }
  
  // 重定向到原页面
  function redirectToOriginalPage() {
    const urlParams = new URLSearchParams(window.location.search);
    const originalUrl = urlParams.get('url');
    
    if (originalUrl && originalUrl !== 'about:blank') {
      window.location.href = originalUrl;
    } else {
      // 如果没有原URL，关闭当前标签页
      window.close();
    }
  }
  
  // 打开Electron应用
  window.openElectronApp = function() {
    // 尝试通过自定义协议打开Electron应用
    const electronUrl = 'focus-app://open';
    window.open(electronUrl, '_blank');
    
    // 如果协议不工作，尝试其他方法
    setTimeout(() => {
      chrome.runtime.sendMessage({ type: 'openElectronApp' });
    }, 1000);
  };
  
  // 刷新页面
  window.refreshPage = function() {
    getFocusStatus();
  };
  
  // 监听来自background的消息
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    switch (message.type) {
      case 'focusEnd':
        if (countdownTimer) {
          clearInterval(countdownTimer);
        }
        redirectToOriginalPage();
        break;
        
      case 'focusUpdate':
        if (message.endTime) {
          startCountdown(message.endTime, message.startTime);
        }
        break;
    }
  });
  
  // 监听页面可见性变化
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      getFocusStatus();
    }
  });
  
  // 防止用户通过快捷键绕过阻止
  document.addEventListener('keydown', (e) => {
    // 阻止常见的绕过快捷键
    if (
      (e.ctrlKey && (e.key === 'r' || e.key === 'R')) || // Ctrl+R 刷新
      (e.ctrlKey && (e.key === 'w' || e.key === 'W')) || // Ctrl+W 关闭
      (e.ctrlKey && (e.key === 't' || e.key === 'T')) || // Ctrl+T 新标签
      (e.ctrlKey && (e.key === 'n' || e.key === 'N')) || // Ctrl+N 新窗口
      (e.ctrlKey && e.shiftKey && (e.key === 'T' || e.key === 't')) || // Ctrl+Shift+T 恢复标签
      (e.altKey && e.key === 'F4') || // Alt+F4 关闭窗口
      e.key === 'F5' || // F5 刷新
      (e.ctrlKey && e.key === 'F5') // Ctrl+F5 强制刷新
    ) {
      e.preventDefault();
      e.stopPropagation();
      return false;
    }
  });
  
  // 阻止右键菜单
  document.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    return false;
  });
  
  // 阻止选择文本
  document.addEventListener('selectstart', (e) => {
    e.preventDefault();
    return false;
  });
  
  // 初始化
  displayBlockedUrl();
  getFocusStatus();
  
  // 定期检查专注状态
  setInterval(getFocusStatus, 5000);
})