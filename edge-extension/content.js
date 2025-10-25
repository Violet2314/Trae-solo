// Edge扩展内容脚本
(function() {
  'use strict';
  
  let focusOverlay = null;
  let countdownTimer = null;
  
  // 检查当前页面是否被阻止
  function checkIfBlocked() {
    chrome.runtime.sendMessage({ type: 'checkBlocked', url: window.location.href }, (response) => {
      if (response && response.blocked) {
        showBlockedOverlay(response.endTime);
      }
    });
  }
  
  // 显示阻止覆盖层
  function showBlockedOverlay(endTime) {
    if (focusOverlay) return;
    
    // 创建覆盖层
    focusOverlay = document.createElement('div');
    focusOverlay.id = 'focus-overlay';
    focusOverlay.innerHTML = `
      <div style="
        position: fixed;
        top: 0;
        left: 0;
        width: 100vw;
        height: 100vh;
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        z-index: 999999;
        display: flex;
        align-items: center;
        justify-content: center;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        color: white;
        text-align: center;
      ">
        <div style="
          background: rgba(255, 255, 255, 0.1);
          backdrop-filter: blur(20px);
          border-radius: 20px;
          padding: 40px;
          max-width: 500px;
          box-shadow: 0 20px 40px rgba(0, 0, 0, 0.3);
          border: 1px solid rgba(255, 255, 255, 0.2);
        ">
          <div style="
            font-size: 60px;
            margin-bottom: 20px;
          ">🎯</div>
          <h1 style="
            font-size: 32px;
            font-weight: 600;
            margin: 0 0 16px 0;
            background: linear-gradient(45deg, #fff, #e0e7ff);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
            background-clip: text;
          ">专注模式已开启</h1>
          <p style="
            font-size: 18px;
            margin: 0 0 30px 0;
            opacity: 0.9;
            line-height: 1.5;
          ">当前网站已被阻止访问<br>请专注于您的重要任务</p>
          <div id="countdown" style="
            font-size: 24px;
            font-weight: 600;
            background: rgba(255, 255, 255, 0.2);
            padding: 15px 25px;
            border-radius: 15px;
            margin-bottom: 20px;
            border: 1px solid rgba(255, 255, 255, 0.3);
          ">
            剩余时间: <span id="time-left">--:--</span>
          </div>
          <p style="
            font-size: 14px;
            opacity: 0.7;
            margin: 0;
          ">专注结束后将自动解除阻止</p>
        </div>
      </div>
    `;
    
    document.body.appendChild(focusOverlay);
    
    // 开始倒计时
    if (endTime) {
      startCountdown(endTime);
    }
    
    // 阻止页面滚动
    document.body.style.overflow = 'hidden';
  }
  
  // 开始倒计时
  function startCountdown(endTime) {
    const timeLeftElement = document.getElementById('time-left');
    if (!timeLeftElement) return;
    
    countdownTimer = setInterval(() => {
      const now = new Date().getTime();
      const end = new Date(endTime).getTime();
      const timeLeft = end - now;
      
      if (timeLeft <= 0) {
        clearInterval(countdownTimer);
        hideBlockedOverlay();
        return;
      }
      
      const minutes = Math.floor(timeLeft / (1000 * 60));
      const seconds = Math.floor((timeLeft % (1000 * 60)) / 1000);
      
      timeLeftElement.textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }, 1000);
  }
  
  // 隐藏阻止覆盖层
  function hideBlockedOverlay() {
    if (focusOverlay) {
      focusOverlay.remove();
      focusOverlay = null;
    }
    
    if (countdownTimer) {
      clearInterval(countdownTimer);
      countdownTimer = null;
    }
    
    // 恢复页面滚动
    document.body.style.overflow = '';
  }
  
  // 监听来自background的消息
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    switch (message.type) {
      case 'showBlocked':
        showBlockedOverlay(message.endTime);
        sendResponse({ success: true });
        break;
        
      case 'hideBlocked':
        hideBlockedOverlay();
        sendResponse({ success: true });
        break;
        
      case 'updateCountdown':
        if (message.endTime) {
          startCountdown(message.endTime);
        }
        sendResponse({ success: true });
        break;
    }
  });
  
  // 页面加载时检查是否被阻止
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', checkIfBlocked);
  } else {
    checkIfBlocked();
  }
  
  // 监听页面可见性变化
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      checkIfBlocked();
    }
  });
  
})();