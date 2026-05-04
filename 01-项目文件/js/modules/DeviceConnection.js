/**
 * DeviceConnection - 设备连接模块
 * 负责蓝牙/WiFi 设备的发现、配对和连接管理
 */
class DeviceConnection {
  constructor() {
    this.connectedDevice = null;
    this.connectionState = 'disconnected'; // disconnected, scanning, pairing, connected, error
    this.isScanning = false;
    this.scanTimer = null;
    this.foundDevices = [];
    this.connectionProgress = 0;
    this.pendingDevice = null; // 等待配对的设备
    this.connectionLog = []; // 连接日志
    this.lastConnectedDevice = null;
    this.connectionAborted = false; // 连接是否被中止
    this.isConnecting = false; // 是否正在连接中（禁止关闭弹窗）
  }

  /**
   * 初始化模块
   */
  init() {
    this.bindEvents();
    this.checkLastConnectedDevice();
    console.log('DeviceConnection module initialized');
  }

  /**
   * 检查是否有上次连接的设备
   */
  checkLastConnectedDevice() {
    const lastDevice = this.getLastConnectedDevice();
    if (lastDevice) {
      this.lastConnectedDevice = lastDevice;
      eventBus.emit('device:last_device_available', { device: lastDevice });
    }
  }

  /**
   * 绑定事件监听
   */
  bindEvents() {
    // 监听扫描请求
    eventBus.on(SystemEvents.DEVICE_SCAN_START, (data) => {
      this.startScan(data.scanType);
    });

    // 监听连接请求
    eventBus.on('device:connect_request', (data) => {
      this.connectToDevice(data.device);
    });

    // 监听快速重连
    eventBus.on('device:quick_reconnect', () => {
      this.quickReconnect();
    });

    // 监听断开请求
    eventBus.on('device:disconnect_request', () => {
      this.disconnect();
    });

    // 监听重连请求
    eventBus.on('device:reconnect_request', () => {
      this.reconnect();
    });

    // 监听配对确认
    eventBus.on('device:confirm_auth', () => {
      this.confirmAuthentication();
    });

    // 监听配对取消
    eventBus.on('device:cancel_auth', () => {
      this.cancelAuthentication();
    });

    // 监听重试连接
    eventBus.on('device:retry_connect', () => {
      this.retryConnect();
    });
  }

  /**
   * 添加连接日志
   */
  addLog(message, type = 'info') {
    const timestamp = new Date().toLocaleTimeString('zh-CN');
    const log = { timestamp, message, type };
    this.connectionLog.push(log);
    eventBus.emit('device:log_update', { log, logs: this.connectionLog });
  }

  /**
   * 开始扫描设备
   */
  async startScan(scanType = 'bluetooth') {
    if (this.isScanning) {
      console.log('Already scanning, please wait...');
      return;
    }

    console.log(`Starting ${scanType} scan...`);
    this.isScanning = true;
    this.connectionState = 'scanning';
    this.foundDevices = [];
    this.connectionLog = [];

    eventBus.emit(SystemEvents.DEVICE_SCAN_START, { scanType });
    eventBus.emit('device:scanning_state', { isScanning: true });

    this.addLog(`开始${scanType === 'bluetooth' ? '蓝牙' : 'WiFi'}扫描...`, 'info');

    // 模拟扫描延迟
    await this.delay(500);

    // 检查是否已取消扫描
    if (!this.isScanning) {
      this.addLog('扫描已取消', 'warning');
      return [];
    }

    // 模拟发现设备
    const devices = await mockData.getDevices();
    for (const device of devices) {
      // 检查是否已取消扫描
      if (!this.isScanning) {
        this.addLog('扫描已取消', 'warning');
        return [];
      }

      await this.delay(600 + Math.random() * 400);
      this.foundDevices.push(device);
      this.addLog(`发现设备：${device.name} (信号：${device.signal_strength}dBm)`, 'device');
      eventBus.emit(SystemEvents.DEVICE_FOUND, { device });
    }

    this.isScanning = false;

    // 检查是否发现设备
    if (this.foundDevices.length === 0) {
      this.addLog('未发现可连接设备', 'warning');
      eventBus.emit('device:scan_no_devices');
    } else {
      this.addLog('扫描完成，共发现 ' + devices.length + ' 个设备', 'success');
    }

    // 扫描完成
    eventBus.emit('device:scan_complete', { devices: this.foundDevices });
    eventBus.emit('device:scanning_state', { isScanning: false });
    return this.foundDevices;
  }

  /**
   * 停止扫描
   */
  stopScan() {
    if (!this.isScanning) return;

    console.log('Stopping scan...');
    this.isScanning = false;
    this.connectionState = 'disconnected';

    if (this.scanTimer) {
      clearTimeout(this.scanTimer);
      this.scanTimer = null;
    }

    this.addLog('用户取消了扫描', 'warning');
    eventBus.emit('device:scan_cancelled');
    eventBus.emit('device:connection_step_change', { step: 0 });
    eventBus.emit('device:scanning_state', { isScanning: false });
  }

  /**
   * 连接到设备
   */
  async connectToDevice(device) {
    console.log(`Connecting to device: ${device.name}`);
    this.pendingDevice = device;
    this.connectionState = 'pairing';
    this.connectedDevice = device;
    this.connectionProgress = 0;

    eventBus.emit('device:connecting', { device });

    this.addLog(`正在连接 ${device.name}...`, 'info');

    // 显示认证弹窗，等待用户确认
    this.showAuthModal(device);

    // 注意：连接过程将在用户点击"确认配对"按钮后，由 confirmAuthentication 方法执行
    // 此处不自动执行连接步骤

    return true;
  }

  /**
   * 执行连接流程（用户确认配对后调用）
   */
  async executeConnection(device) {
    const targetDevice = device || this.pendingDevice;
    if (!targetDevice) return false;

    // 重置中止标志
    this.connectionAborted = false;

    // 标记连接中，禁止点击其他地方关闭
    this.isConnecting = true;

    // 在认证弹窗内显示进度条
    const authModalBody = document.querySelector('#auth-modal .modal-body');
    if (authModalBody) {
      // 隐藏配对动画，显示进度条
      const authAnimation = authModalBody.querySelector('.auth-animation');
      const authMessage = authModalBody.querySelector('.auth-message');
      const authCode = authModalBody.querySelector('.auth-code');
      const authTips = authModalBody.querySelector('.auth-tips');
      if (authAnimation) authAnimation.style.display = 'none';
      if (authMessage) authMessage.style.display = 'none';
      if (authCode) authCode.style.display = 'none';
      if (authTips) authTips.style.display = 'none';

      // 添加进度条到认证弹窗
      authModalBody.innerHTML += `
        <div id="auth-progress-container" style="margin-top: 20px;">
          <div class="progress-bar" style="height: 6px; margin-bottom: 10px;">
            <div class="progress-fill" style="width: 0%; height: 100%; background: linear-gradient(90deg, #007bff, #00d4ff); border-radius: 3px; transition: width 0.3s ease;"></div>
          </div>
          <p id="auth-progress-message" style="text-align: center; color: #666; font-size: 13px;">正在建立连接...</p>
        </div>
      `;

      // 隐藏确认配对按钮，只保留取消按钮
      const confirmBtn = document.querySelector('#auth-modal [data-action="confirm-auth"]');
      if (confirmBtn) {
        confirmBtn.style.display = 'none';
      }
    }

    // 模拟连接过程
    const steps = [
      { progress: 15, message: '正在建立连接...', delay: 600 },
      { progress: 35, message: '验证设备身份...', delay: 800 },
      { progress: 55, message: '交换加密密钥...', delay: 1000 },
      { progress: 75, message: '初始化音频服务...', delay: 800 },
      { progress: 90, message: '配置设备参数...', delay: 600 },
      { progress: 100, message: '连接成功！', delay: 500 }
    ];

    for (const step of steps) {
      // 检查是否被中止
      if (this.connectionAborted) {
        this.cleanupAuthProgress();
        this.addLog('连接已被用户取消', 'warning');
        return false;
      }

      await this.delay(step.delay);
      this.connectionProgress = step.progress;
      this.updateAuthProgress(step.progress, step.message);
      this.addLog(step.message, 'info');
    }

    // 再次检查是否被中止
    if (this.connectionAborted) {
      this.cleanupAuthProgress();
      this.addLog('连接已被用户取消', 'warning');
      return false;
    }

    // 模拟连接结果（85% 成功率）
    if (Math.random() > 0.15) {
      this.connectionState = 'connected';
      this.connectedDevice = targetDevice; // 设置已连接设备
      this.isConnecting = false;
      this.hideAuthModal();
      this.cleanupAuthProgress();
      // 隐藏外部进度条
      document.getElementById('connection-progress').style.display = 'none';
      eventBus.emit(SystemEvents.DEVICE_CONNECTED, { device: targetDevice });
      this.saveConnectedDevice(targetDevice);
      this.addLog(`成功连接到 ${targetDevice.name}`, 'success');
      this.showSuccessModal(targetDevice);
    } else {
      this.connectionState = 'error';
      this.isConnecting = false;
      this.hideAuthModal();
      this.cleanupAuthProgress();
      // 隐藏外部进度条
      document.getElementById('connection-progress').style.display = 'none';
      eventBus.emit(SystemEvents.DEVICE_CONNECTION_FAILED, {
        deviceId: targetDevice.id,
        reason: '连接超时，请重试'
      });
      this.addLog('连接失败：设备无响应', 'error');
      this.showErrorModal('连接超时，请重试');
    }

    return this.connectionState === 'connected';
  }

  /**
   * 更新认证弹窗内的进度条
   */
  updateAuthProgress(progress, message) {
    const progressFill = document.querySelector('#auth-progress-container .progress-fill');
    const progressMessage = document.getElementById('auth-progress-message');
    if (progressFill) {
      progressFill.style.width = progress + '%';
    }
    if (progressMessage) {
      progressMessage.textContent = message;
    }
  }

  /**
   * 清理认证弹窗内的进度条
   */
  cleanupAuthProgress() {
    const authModalBody = document.querySelector('#auth-modal .modal-body');
    if (authModalBody) {
      const progressContainer = authModalBody.querySelector('#auth-progress-container');
      if (progressContainer) {
        progressContainer.remove();
      }
      // 恢复原始内容显示
      const authAnimation = authModalBody.querySelector('.auth-animation');
      const authMessage = authModalBody.querySelector('.auth-message');
      const authCode = authModalBody.querySelector('.auth-code');
      const authTips = authModalBody.querySelector('.auth-tips');
      if (authAnimation) authAnimation.style.display = '';
      if (authMessage) authMessage.style.display = '';
      if (authCode) authCode.style.display = '';
      if (authTips) authTips.style.display = '';
    }
  }

  /**
   * 更新连接进度条
   */
  updateConnectionProgress(progress, message) {
    const container = document.getElementById('connection-progress');
    if (!container) return;

    container.innerHTML = `
      <div class="progress-bar">
        <div class="progress-fill" style="width: ${progress}%"></div>
      </div>
      <p class="progress-message">${message}</p>
    `;
  }

  /**
   * 快速重连（一键连接上次设备）
   */
  async quickReconnect() {
    if (!this.lastConnectedDevice) return;

    this.addLog('正在快速重连上次设备...', 'info');

    // 显示连接进度条
    document.getElementById('connection-progress').style.display = 'block';

    // 快速连接过程
    const fastSteps = [
      { progress: 30, message: '正在连接...', delay: 400 },
      { progress: 70, message: '验证设备...', delay: 400 },
      { progress: 100, message: '连接成功！', delay: 300 }
    ];

    for (const step of fastSteps) {
      await this.delay(step.delay);
      this.connectionProgress = step.progress;
      this.updateConnectionProgress(step.progress, step.message);
    }

    this.connectionState = 'connected';
    // 隐藏进度条
    document.getElementById('connection-progress').style.display = 'none';
    eventBus.emit(SystemEvents.DEVICE_CONNECTED, { device: this.lastConnectedDevice });
    this.saveConnectedDevice(this.lastConnectedDevice);
    this.addLog(`快速重连成功：${this.lastConnectedDevice.name}`, 'success');
    this.showSuccessModal(this.lastConnectedDevice);
  }

  /**
   * 显示认证弹窗
   */
  showAuthModal(device) {
    // 重置中止标志
    this.connectionAborted = false;

    const authCode = Math.floor(1000 + Math.random() * 9000);
    eventBus.emit('device:show_auth', { device, authCode });
    document.getElementById('auth-modal').style.display = 'flex';
    this.addLog('等待用户确认配对...', 'warning');
  }

  /**
   * 隐藏认证弹窗
   */
  hideAuthModal() {
    // 正在连接中时，不允许关闭弹窗
    if (this.isConnecting) return;
    document.getElementById('auth-modal').style.display = 'none';
  }

  /**
   * 显示成功弹窗
   */
  showSuccessModal(device) {
    document.getElementById('success-device-name').textContent = device.name;
    document.getElementById('success-signal').textContent = this.getSignalText(device.signal_strength);
    document.getElementById('success-battery').textContent = device.battery + '%';
    document.getElementById('success-modal').style.display = 'flex';
  }

  /**
   * 隐藏成功弹窗
   */
  hideSuccessModal() {
    document.getElementById('success-modal').style.display = 'none';
  }

  /**
   * 显示失败弹窗
   */
  showErrorModal(reason) {
    document.getElementById('error-reason').textContent = reason;
    document.getElementById('error-modal').style.display = 'flex';
  }

  /**
   * 隐藏失败弹窗
   */
  hideErrorModal() {
    document.getElementById('error-modal').style.display = 'none';
  }

  /**
   * 确认配对
   */
  confirmAuthentication() {
    this.addLog('用户确认配对', 'info');
    // 执行连接流程
    this.executeConnection();
  }

  /**
   * 取消配对
   */
  cancelAuthentication() {
    // 设置中止标志，中断连接流程
    this.connectionAborted = true;

    // 先恢复按钮状态，再隐藏弹窗
    const cancelBtn = document.querySelector('#auth-modal [data-action="cancel-auth"]');
    const confirmBtn = document.querySelector('#auth-modal [data-action="confirm-auth"]');
    if (cancelBtn) {
      cancelBtn.disabled = false;
      cancelBtn.style.display = '';
    }
    if (confirmBtn) {
      confirmBtn.disabled = false;
      confirmBtn.style.display = '';
      confirmBtn.textContent = '确认配对';
    }

    // 恢复弹窗内容
    const authModalBody = document.querySelector('#auth-modal .modal-body');
    if (authModalBody) {
      const authAnimation = authModalBody.querySelector('.auth-animation');
      const authMessage = authModalBody.querySelector('.auth-message');
      const authCode = authModalBody.querySelector('.auth-code');
      const authTips = authModalBody.querySelector('.auth-tips');
      if (authAnimation) authAnimation.style.display = '';
      if (authMessage) authMessage.style.display = '';
      if (authCode) authCode.style.display = '';
      if (authTips) authTips.style.display = '';
    }

    this.hideAuthModal();
    this.connectionState = 'disconnected';
    this.pendingDevice = null;
    this.connectedDevice = null; // 重置已连接设备
    this.connectionProgress = 0;
    this.isConnecting = false; // 重置连接中状态
    // 隐藏外部进度条
    document.getElementById('connection-progress').style.display = 'none';
    this.addLog('用户取消配对', 'warning');
    eventBus.emit('device:connection_cancelled');
    eventBus.emit('device:scanning_state', { isScanning: false });
  }

  /**
   * 断开连接
   */
  disconnect() {
    if (!this.connectedDevice) return;

    console.log(`Disconnecting from ${this.connectedDevice.name}`);
    const device = this.connectedDevice;
    this.connectedDevice = null;
    this.connectionState = 'disconnected';
    this.connectionProgress = 0;
    this.addLog(`已断开与 ${device.name} 的连接`, 'info');

    eventBus.emit(SystemEvents.DEVICE_DISCONNECTED, { device });
  }

  /**
   * 重试连接（连接失败后）
   */
  async retryConnect() {
    if (!this.pendingDevice) {
      // 尝试使用上次连接的设备
      if (this.lastConnectedDevice) {
        this.pendingDevice = this.lastConnectedDevice;
      } else {
        return;
      }
    }

    // 隐藏错误弹窗
    this.hideErrorModal();

    // 重置状态
    this.connectionState = 'disconnected';
    this.connectionProgress = 0;
    this.connectionLog = [];

    // 直接执行连接流程（用户已经在失败弹窗中点击了"重试"按钮，无需再次确认）
    await this.executeConnection(this.pendingDevice);
  }

  /**
   * 重新连接
   */
  async reconnect() {
    this.addLog('开始重新连接...', 'info');

    if (!this.connectedDevice) {
      // 尝试连接最后一个设备
      const lastDevice = this.getLastConnectedDevice();
      if (lastDevice) {
        this.connectedDevice = lastDevice;
        this.lastConnectedDevice = lastDevice;
        // 已配对设备重连，直接执行连接
        return this.executeConnection(lastDevice);
      }
    }

    // 重新连接当前设备，直接执行连接
    return this.executeConnection(this.connectedDevice);
  }

  /**
   * 保存已连接设备
   */
  saveConnectedDevice(device) {
    localStorage.setItem('lastConnectedDevice', JSON.stringify(device));
    this.lastConnectedDevice = device;
  }

  /**
   * 获取最后连接的设备
   */
  getLastConnectedDevice() {
    const saved = localStorage.getItem('lastConnectedDevice');
    return saved ? JSON.parse(saved) : null;
  }

  /**
   * 获取连接状态
   */
  getConnectionState() {
    return this.connectionState;
  }

  /**
   * 获取已连接设备
   */
  getConnectedDevice() {
    return this.connectedDevice;
  }

  /**
   * 获取发现的设备列表
   */
  getFoundDevices() {
    return this.foundDevices;
  }

  /**
   * 获取信号强度等级
   */
  getSignalLevel(signalStrength) {
    if (signalStrength >= -50) return 4; // 优秀
    if (signalStrength >= -60) return 3; // 良好
    if (signalStrength >= -70) return 2; // 一般
    if (signalStrength >= -80) return 1; // 较差
    return 0; // 无信号
  }

  /**
   * 获取信号强度文本
   */
  getSignalText(signalStrength) {
    const levels = ['无信号', '较差', '一般', '良好', '优秀'];
    return levels[this.getSignalLevel(signalStrength)];
  }

  /**
   * 获取连接状态文本
   */
  getStateText() {
    const states = {
      disconnected: '未连接',
      scanning: '扫描中...',
      pairing: '配对中...',
      connected: '已连接',
      error: '连接失败'
    };
    return states[this.connectionState] || '未知';
  }

  /**
   * 延迟工具函数
   */
  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * 检查固件更新
   */
  async checkFirmwareUpdate() {
    if (!this.connectedDevice) return null;

    const currentVersion = this.connectedDevice.firmware_version;
    const updateInfo = mockData.checkFirmwareUpdate(currentVersion);

    if (updateInfo.hasUpdate) {
      this.addLog('发现新固件版本：' + updateInfo.latestVersion, 'info');
      eventBus.emit('device:firmware_update_available', updateInfo);
    }

    return updateInfo;
  }

  /**
   * 模拟设备状态实时更新
   */
  startStatusMonitoring() {
    if (this.statusMonitorInterval) return;

    this.statusMonitorInterval = setInterval(() => {
      if (this.connectionState === 'connected' && this.connectedDevice) {
        // 模拟电量和信号波动
        this.connectedDevice.battery = mockData.generateBatteryFluctuation(
          this.connectedDevice.battery
        );
        this.connectedDevice.signal_strength = mockData.generateSignalFluctuation(
          this.connectedDevice.signal_strength
        );

        eventBus.emit(SystemEvents.DEVICE_STATUS_UPDATE, {
          battery: this.connectedDevice.battery,
          signalStrength: this.connectedDevice.signal_strength,
          connectionQuality: mockData.calculateConnectionQuality(
            this.connectedDevice.signal_strength
          )
        });

        // 电量过低告警
        if (this.connectedDevice.battery <= 20) {
          this.addLog('设备电量过低，请及时充电', 'warning');
          eventBus.emit('device:low_battery', {
            battery: this.connectedDevice.battery
          });
        }
      }
    }, 5000); // 每 5 秒更新一次
  }

  /**
   * 停止状态监控
   */
  stopStatusMonitoring() {
    if (this.statusMonitorInterval) {
      clearInterval(this.statusMonitorInterval);
      this.statusMonitorInterval = null;
    }
  }

  /**
   * 获取连接日志
   */
  getLogs() {
    return this.connectionLog;
  }

  /**
   * 清除日志
   */
  clearLogs() {
    this.connectionLog = [];
    eventBus.emit('device:log_cleared');
  }
}

// 创建全局实例
const deviceConnection = new DeviceConnection();
