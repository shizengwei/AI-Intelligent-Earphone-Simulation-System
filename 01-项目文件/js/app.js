/**
 * 应用主入口
 * 初始化所有模块并启动应用
 */
class App {
  constructor() {
    this.initialized = false;
    this.currentView = 'device'; // device, monitor, capture, result, report
  }

  /**
   * 初始化应用
   */
  async init() {
    console.log('Initializing AI Earbuds Simulator...');

    try {
      // 等待配置文件加载
      await mockData.loadConfig();

      // 初始化所有模块
      deviceConnection.init();
      deviceMonitor.init();
      audioCapture.init();
      aiProcessing.init();
      resultPresentation.init();
      performanceReport.init();

      // 绑定 UI 事件
      this.bindUIEvents();

      // 初始化 UI 状态
      this.initUI();

      this.initialized = true;
      console.log('AI Earbuds Simulator initialized successfully!');

      // 触发应用就绪事件
      eventBus.emit('app:initialized');

    } catch (error) {
      console.error('Failed to initialize app:', error);
      eventBus.emit('app:error', { error });
    }
  }

  /**
   * 绑定 UI 事件
   */
  bindUIEvents() {
    // 导航事件
    document.addEventListener('click', (e) => {
      const navBtn = e.target.closest('[data-nav]');
      if (navBtn) {
        this.navigateTo(navBtn.dataset.nav);
      }

      // 标签页切换
      const tabBtn = e.target.closest('[data-tab]');
      if (tabBtn) {
        this.switchTab(tabBtn.dataset.tab);
        return;
      }

      // 设备扫描按钮 - 支持切换为取消按钮
      if (e.target.closest('[data-action="scan-devices"]')) {
        const scanBtn = e.target.closest('[data-action="scan-devices"]');
        if (deviceConnection.isScanning) {
          // 正在扫描中，点击为取消
          deviceConnection.stopScan();
        } else {
          // 未扫描，点击为开始扫描
          deviceConnection.startScan();
          performanceReport.trackUserAction('scan_devices');
        }
        return;
      }

      // 连接设备按钮
      const connectBtn = e.target.closest('[data-action="connect-device"]');
      if (connectBtn) {
        const deviceId = connectBtn.dataset.deviceId;
        const device = mockData.getDevice(deviceId);
        if (device) {
          deviceConnection.connectToDevice(device);
          performanceReport.trackUserAction('connect_device', { deviceId });
        }
      }

      // 断开连接按钮
      if (e.target.closest('[data-action="disconnect-device"]')) {
        deviceConnection.disconnect();
        performanceReport.trackUserAction('disconnect_device');
      }

      // 录音控制按钮
      const recordBtn = e.target.closest('[data-action="toggle-recording"]');
      if (recordBtn) {
        this.toggleRecording();
        performanceReport.trackUserAction('toggle_recording');
      }

      // 场景切换按钮
      const scenarioBtn = e.target.closest('[data-action="select-scenario"]');
      if (scenarioBtn) {
        const scenario = scenarioBtn.dataset.scenario;
        this.selectScenario(scenario);
        performanceReport.trackUserAction('select_scenario', { scenario });
      }

      // 处理模式切换
      const modeBtn = e.target.closest('[data-action="select-mode"]');
      if (modeBtn) {
        const mode = modeBtn.dataset.mode;
        aiProcessing.setMode(mode);
        performanceReport.trackUserAction('select_mode', { mode });
      }

      // 导出结果 - 使用文件选择对话框
      const exportBtn = e.target.closest('[data-action="export-result"]');
      if (exportBtn) {
        const format = exportBtn.dataset.format || 'txt';
        this.exportResultWithDialog(format);
        performanceReport.trackUserAction('export_result', { format });
        return;
      }

      // 复制结果
      if (e.target.closest('[data-action="copy-result"]')) {
        resultPresentation.copyToClipboard();
        performanceReport.trackUserAction('copy_result');
      }

      // 分享结果
      if (e.target.closest('[data-action="share-result"]')) {
        resultPresentation.shareResult();
        performanceReport.trackUserAction('share_result');
      }

      // 生成报告
      if (e.target.closest('[data-action="generate-report"]')) {
        performanceReport.endSession();
        performanceReport.generateReport();
        performanceReport.trackUserAction('generate_report');
        this.navigateTo('report');
      }

      // 关闭警告
      const closeAlertBtn = e.target.closest('[data-action="close-alert"]');
      if (closeAlertBtn) {
        e.preventDefault();
        e.stopPropagation();
        const alertId = closeAlertBtn.dataset.alertId;
        const alert = deviceMonitor.getAlerts().find(a => a.timestamp == alertId);
        if (alert) {
          deviceMonitor.removeAlert(alert);
        }
        return;
      }

      // 清除结果
      if (e.target.closest('[data-action="clear-result"]')) {
        this.clearResult();
        performanceReport.trackUserAction('clear_result');
        return;
      }

      // 一键重连
      if (e.target.closest('[data-action="reconnect-device"]')) {
        deviceConnection.reconnect();
        performanceReport.trackUserAction('reconnect_device');
      }

      // 快速重连
      if (e.target.closest('[data-action="quick-reconnect"]')) {
        deviceConnection.quickReconnect();
        performanceReport.trackUserAction('quick_reconnect');
      }

      // 关闭模态框
      if (e.target.closest('[data-action="close-modal"]')) {
        document.getElementById('auth-modal').style.display = 'none';
      }

      // 取消认证
      if (e.target.closest('[data-action="cancel-auth"]')) {
        eventBus.emit('device:cancel_auth');
      }

      // 确认认证
      if (e.target.closest('[data-action="confirm-auth"]')) {
        eventBus.emit('device:confirm_auth');
      }

      // 关闭成功弹窗
      if (e.target.closest('[data-action="close-success"]')) {
        deviceConnection.hideSuccessModal();
      }

      // 关闭错误弹窗
      if (e.target.closest('[data-action="close-error"]')) {
        deviceConnection.hideErrorModal();
      }

      // 重试连接
      if (e.target.closest('[data-action="retry-connect"]')) {
        // 先隐藏错误弹窗
        deviceConnection.hideErrorModal();
        // 重置连接状态
        deviceConnection.connectionState = 'disconnected';
        // 触发重试
        eventBus.emit('device:retry_connect');
      }

      // 点击模态框背景关闭
      if (e.target.classList.contains('modal-overlay')) {
        // 正在连接中时，不允许点击背景关闭认证弹窗
        if (e.target.id === 'auth-modal' && deviceConnection.isConnecting) {
          return;
        }
        e.target.style.display = 'none';
      }
    });

    // 监听模块事件并更新 UI
    this.bindModuleEvents();
  }

  /**
   * 绑定模块事件
   */
  bindModuleEvents() {
    // 设备连接事件 - 监听扫描完成事件来渲染设备列表
    eventBus.on('device:scan_complete', (data) => {
      this.renderDeviceList(data.devices);
    });

    eventBus.on(SystemEvents.DEVICE_CONNECTED, (data) => {
      this.updateConnectionUI(true, data.device);
      deviceConnection.startStatusMonitoring();
      showToast('设备连接成功', 'success');
    });

    eventBus.on(SystemEvents.DEVICE_CONNECTION_FAILED, (data) => {
      // 连接失败时显示重连提示
      showToast(`连接失败：${data.reason}，点击"重新连接"重试`, 'error');
    });

    eventBus.on(SystemEvents.DEVICE_DISCONNECTED, () => {
      this.updateConnectionUI(false);
      deviceConnection.stopStatusMonitoring();
      deviceMonitor.stopHealthCheck();
      showToast('设备已断开', 'info');
    });

    eventBus.on(SystemEvents.DEVICE_STATUS_UPDATE, (data) => {
      this.updateDeviceStatus(data);
    });

    eventBus.on('device:connection_progress', (data) => {
      this.updateConnectionProgress(data.progress, data.message);
    });

    eventBus.on('device:alert_added', (data) => {
      this.renderAlerts(deviceMonitor.getAlerts());
    });

    eventBus.on('device:alert_removed', (data) => {
      this.renderAlerts(deviceMonitor.getAlerts());
    });

    eventBus.on('device:alerts_cleared', () => {
      this.renderAlerts([]);
    });

    // 监听健康状态变化
    eventBus.on('device:health_status_change', (data) => {
      this.updateHealthStatus(data.healthStatus);
    });

    // 监听设备状态准备就绪（连接成功后首次更新）
    eventBus.on('device:status_ready', (data) => {
      this.updateFullDeviceStatus(data.status);
    });

    // 音频录制事件
    eventBus.on(SystemEvents.AUDIO_RECORD_START, (data) => {
      this.updateRecordingUI(true, data);
    });

    eventBus.on(SystemEvents.AUDIO_RECORD_PROGRESS, (data) => {
      this.updateRecordingDuration(data.duration);
    });

    eventBus.on(SystemEvents.AUDIO_RECORD_STOP, () => {
      this.updateRecordingUI(false);
    });

    eventBus.on('audio:waveform_update', (data) => {
      console.log('Waveform update received:', data.waveform?.length, 'samples, volume:', data.volume);
      this.renderWaveform(data.waveform, data.volume, data.duration);
      // 更新实时置信度（模拟）
      this.updateRealtimeConfidence(data.volume);
    });

    eventBus.on('audio:error', (data) => {
      showToast(data.message, 'error');
    });

    // AI 处理事件
    eventBus.on(SystemEvents.AI_PROCESSING_START, () => {
      this.updateProcessingUI(true);
    });

    eventBus.on(SystemEvents.AI_PROCESSING_PROGRESS, (data) => {
      this.updateProcessingProgress(data.stage, data.progress, data.message);
    });

    eventBus.on(SystemEvents.AI_PROCESSING_COMPLETE, (data) => {
      this.updateProcessingUI(false);
      this.renderResult(data.result);
      showToast('AI 处理完成', 'success');
    });

    eventBus.on(SystemEvents.AI_PROCESSING_ERROR, (data) => {
      this.updateProcessingUI(false);
      showToast(`处理失败：${data.error}`, 'error');
    });

    // 性能报告事件
    eventBus.on(SystemEvents.PERFORMANCE_REPORT_READY, (data) => {
      this.renderReport(data.report);
    });

    // 监听结果清除事件
    eventBus.on('result:cleared', () => {
      this.renderTranscriptionEmpty();
      this.renderTranslationEmpty();
      this.renderSummaryEmpty();
    });

    eventBus.on('device:show_auth', (data) => {
      this.showAuthModal(data.device, data.authCode);
    });

    eventBus.on('device:last_device_available', (data) => {
      this.showReconnectHint(data.device);
    });

    // 扫描状态事件
    eventBus.on('device:scanning_state', (data) => {
      this.updateScanButtonState(data.isScanning);
    });

    eventBus.on('device:scan_no_devices', () => {
      showToast('未发现可连接设备', 'warning');
    });

    eventBus.on('device:scan_cancelled', () => {
      showToast('扫描已取消', 'info');
    });
  }

  /**
   * 初始化 UI
   */
  initUI() {
    // 渲染场景选择
    this.renderScenarios();

    // 渲染处理模式
    this.renderProcessingModes();

    // 初始化设备列表为空状态（不显示设备，等待用户扫描）
    this.renderDeviceList([]);

    // 初始化波形画布
    this.initWaveformCanvas();

    // 导航到设备页面
    this.navigateTo('device');
  }

  /**
   * 导航到指定页面
   */
  navigateTo(view) {
    this.currentView = view;

    // 更新导航按钮状态
    document.querySelectorAll('[data-nav]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.nav === view);
    });

    // 更新视图显示
    document.querySelectorAll('.view-section').forEach(section => {
      section.classList.toggle('active', section.id === view);
    });

    eventBus.emit(SystemEvents.NAVIGATION_CHANGE, { view });
  }

  /**
   * 切换标签页
   */
  switchTab(tabName) {
    // 更新标签按钮状态
    document.querySelectorAll('.tab').forEach(tab => {
      tab.classList.toggle('active', tab.dataset.tab === tabName);
    });

    // 更新标签内容显示
    document.querySelectorAll('.tab-content').forEach(content => {
      content.classList.toggle('active', content.id === `${tabName}-content`);
    });
  }

  /**
   * 导出结果（带文件选择对话框）
   */
  async exportResultWithDialog(format) {
    const exportData = resultPresentation.exportResult(format);
    if (!exportData) {
      showToast('没有可导出的内容', 'warning');
      return;
    }

    // 尝试使用 File System Access API（Chrome 86+ 支持）
    if ('showSaveFilePicker' in window) {
      try {
        const handle = await window.showSaveFilePicker({
          suggestedName: exportData.filename,
          types: [{
            description: '文本文件',
            accept: { 'text/plain': ['.txt'] }
          }]
        });
        const writable = await handle.createWritable();
        await writable.write(exportData.content);
        await writable.close();
        showToast('文件已导出', 'success');
        return;
      } catch (error) {
        // 用户取消保存对话框，不执行任何操作
        if (error.name === 'AbortError') {
          showToast('已取消导出', 'info');
          return;
        }
        // 其他错误，显示提示
        console.log('File System Access API failed:', error);
        showToast('导出失败，请重试', 'error');
        return;
      }
    }

    // 不支持 File System Access API 的浏览器，提示用户
    showToast('您的浏览器不支持文件选择导出，请升级浏览器', 'warning');
  }

  /**
   * 清除结果
   */
  clearResult() {
    resultPresentation.clearResult();
    showToast('结果已清除', 'info');
  }

  /**
   * 更新扫描按钮状态
   */
  updateScanButtonState(isScanning) {
    const scanBtn = document.querySelector('[data-action="scan-devices"]');
    if (!scanBtn) return;

    if (isScanning) {
      scanBtn.innerHTML = '<span class="icon">close</span> 取消扫描';
      scanBtn.classList.add('scanning');
    } else {
      scanBtn.innerHTML = '<span class="icon">bluetooth-searching</span> 扫描设备';
      scanBtn.classList.remove('scanning');
    }
  }

  /**
   * 渲染设备列表
   */
  renderDeviceList(devices) {
    const container = document.getElementById('device-list');
    if (!container) return;

    if (!devices || devices.length === 0) {
      // 检查是否是扫描后的空状态
      const hasScanned = deviceConnection.connectionLog.some(log =>
        log.message.includes('扫描') && !log.message.includes('取消')
      );

      if (hasScanned) {
        container.innerHTML = `
          <div class="empty-state">
            <span class="icon">bluetooth-searching</span>
            <p>未发现可连接设备</p>
            <p class="empty-hint">请确保设备在附近并处于配对模式</p>
          </div>
        `;
      } else {
        container.innerHTML = `
          <div class="empty-state">
            <span class="icon">bluetooth-searching</span>
            <p>未发现设备，点击扫描按钮开始搜索</p>
          </div>
        `;
      }
      return;
    }

    const connectedDevice = deviceConnection.getConnectedDevice();

    container.innerHTML = devices.map(device => {
      const isConnected = connectedDevice?.id === device.id;
      const signalLevel = deviceConnection.getSignalLevel(device.signal_strength);

      return `
        <div class="device-card ${isConnected ? 'connected' : ''}" data-device-id="${device.id}">
          <div class="device-icon">
            <span class="icon">${device.type === 'bluetooth' ? 'bluetooth' : 'wifi'}</span>
          </div>
          <div class="device-info">
            <h3>${device.name}</h3>
            <p class="device-meta">
              <span class="signal-level">${'●'.repeat(signalLevel)}${'○'.repeat(4 - signalLevel)}</span>
              <span class="battery-level" style="color: ${deviceMonitor.getBatteryColor(device.battery)}">
                ${device.battery}%
              </span>
            </p>
            <p class="device-version">固件：${device.firmware_version}</p>
          </div>
          <div class="device-action">
            ${isConnected
              ? `<button class="btn btn-secondary" data-action="disconnect-device">断开</button>`
              : `<button class="btn btn-primary" data-action="connect-device" data-device-id="${device.id}">连接</button>`
            }
          </div>
        </div>
      `;
    }).join('');
  }

  /**
   * 更新连接 UI
   */
  updateConnectionUI(connected, device = null) {
    const statusEl = document.getElementById('connection-status');
    const deviceInfoEl = document.getElementById('connected-device-info');

    if (connected && device) {
      if (statusEl) {
        statusEl.className = 'status-badge connected';
        statusEl.innerHTML = '<span class="icon">check-circle</span> 已连接';
      }
      if (deviceInfoEl) {
        deviceInfoEl.innerHTML = `
          <span class="device-name">${device.name}</span>
          <span class="device-type">${device.type === 'bluetooth' ? '蓝牙' : 'WiFi'}</span>
        `;
      }
    } else {
      if (statusEl) {
        statusEl.className = 'status-badge disconnected';
        statusEl.innerHTML = '<span class="icon">bluetooth-off</span> 未连接';
      }
      if (deviceInfoEl) {
        deviceInfoEl.innerHTML = '<span class="no-device">暂无设备</span>';
      }
    }

    // 重新渲染设备列表以更新按钮状态
    this.renderDeviceList(mockData.getDevices());
  }

  /**
   * 更新连接进度
   */
  updateConnectionProgress(progress, message) {
    const progressEl = document.getElementById('connection-progress');
    if (!progressEl) return;

    progressEl.innerHTML = `
      <div class="progress-bar">
        <div class="progress-fill" style="width: ${progress}%"></div>
      </div>
      <p class="progress-message">${message}</p>
    `;
  }

  /**
   * 更新设备状态显示
   */
  updateDeviceStatus(data) {
    const batteryEl = document.getElementById('device-battery');
    const signalEl = document.getElementById('device-signal');
    const qualityEl = document.getElementById('connection-quality');
    const firmwareEl = document.getElementById('firmware-version');
    const temperatureEl = document.getElementById('device-temperature');
    const latencyEl = document.getElementById('audio-latency');

    if (batteryEl) {
      batteryEl.innerHTML = `${data.battery}%`;
      batteryEl.style.color = deviceMonitor.getBatteryColor(data.battery);
      // 电量过低时文字变红
      batteryEl.classList.toggle('warning', data.battery <= 20);
      batteryEl.classList.toggle('normal', data.battery > 20);
    }

    if (signalEl) {
      const level = deviceConnection.getSignalLevel(data.signalStrength);
      signalEl.innerHTML = '●'.repeat(level) + '○'.repeat(4 - level);
      signalEl.style.color = deviceMonitor.getSignalColor();
    }

    if (qualityEl) {
      qualityEl.innerHTML = `${data.connectionQuality}%`;
      qualityEl.className = `quality-${data.connectionQuality >= 80 ? 'good' : data.connectionQuality >= 50 ? 'fair' : 'poor'}`;
    }

    // 更新固件版本
    if (firmwareEl && deviceMonitor.deviceStatus.firmwareVersion) {
      firmwareEl.textContent = deviceMonitor.deviceStatus.firmwareVersion;
    }

    // 更新温度
    if (temperatureEl) {
      const temp = deviceMonitor.deviceStatus.temperature;
      temperatureEl.textContent = temp ? `${temp}°C` : '--';
      temperatureEl.style.color = deviceMonitor.getTemperatureColor(temp);
      // 温度过高时文字变红
      temperatureEl.classList.toggle('warning', temp && temp >= 45);
      temperatureEl.classList.toggle('normal', temp && temp < 45);
    }

    // 更新音频延迟
    if (latencyEl) {
      const latency = deviceMonitor.deviceStatus.audioLatency;
      latencyEl.textContent = latency ? `${latency}ms` : '--';
      latencyEl.style.color = deviceMonitor.getLatencyColor(latency);
      // 延迟过高时文字变红
      latencyEl.classList.toggle('warning', latency && latency >= 150);
      latencyEl.classList.toggle('normal', latency && latency < 150);
    }
  }

  /**
   * 更新完整设备状态（首次连接时）
   */
  updateFullDeviceStatus(status) {
    const batteryEl = document.getElementById('device-battery');
    const signalEl = document.getElementById('device-signal');
    const qualityEl = document.getElementById('connection-quality');
    const firmwareEl = document.getElementById('firmware-version');
    const temperatureEl = document.getElementById('device-temperature');
    const latencyEl = document.getElementById('audio-latency');

    if (batteryEl) {
      batteryEl.innerHTML = `${status.battery}%`;
      batteryEl.style.color = deviceMonitor.getBatteryColor(status.battery);
      // 电量过低时文字变红
      batteryEl.classList.toggle('warning', status.battery <= 20);
      batteryEl.classList.toggle('normal', status.battery > 20);
    }

    if (signalEl) {
      const level = deviceConnection.getSignalLevel(status.signalStrength);
      signalEl.innerHTML = '●'.repeat(level) + '○'.repeat(4 - level);
      signalEl.style.color = deviceMonitor.getSignalColor();
    }

    if (qualityEl) {
      qualityEl.innerHTML = `${status.connectionQuality}%`;
      qualityEl.className = `quality-${status.connectionQuality >= 80 ? 'good' : status.connectionQuality >= 50 ? 'fair' : 'poor'}`;
    }

    if (firmwareEl) {
      firmwareEl.textContent = status.firmwareVersion;
    }

    if (temperatureEl) {
      temperatureEl.textContent = status.temperature ? `${status.temperature}°C` : '--';
      temperatureEl.style.color = deviceMonitor.getTemperatureColor(status.temperature);
      // 温度过高时文字变红
      temperatureEl.classList.toggle('warning', status.temperature && status.temperature >= 45);
      temperatureEl.classList.toggle('normal', status.temperature && status.temperature < 45);
    }

    if (latencyEl) {
      latencyEl.textContent = status.audioLatency ? `${status.audioLatency}ms` : '--';
      latencyEl.style.color = deviceMonitor.getLatencyColor(status.audioLatency);
      // 延迟过高时文字变红
      latencyEl.classList.toggle('warning', status.audioLatency && status.audioLatency >= 150);
      latencyEl.classList.toggle('normal', status.audioLatency && status.audioLatency < 150);
    }

    // 更新健康状态
    this.updateHealthStatus(status.healthStatus);
  }

  /**
   * 更新健康状态显示
   */
  updateHealthStatus(healthStatus) {
    const container = document.getElementById('health-status');
    if (!container) return;

    const dot = container.querySelector('.health-dot');
    const text = container.querySelector('.health-text');

    if (dot) {
      dot.style.background = deviceMonitor.getHealthColor();
    }

    if (text) {
      text.textContent = deviceMonitor.getHealthText();
    }

    // 设置 data-status 属性用于样式
    container.setAttribute('data-status', healthStatus);
  }

  /**
   * 渲染警告列表
   */
  renderAlerts(alerts) {
    const container = document.getElementById('alerts-container');
    if (!container) return;

    if (alerts.length === 0) {
      container.innerHTML = '';
      container.classList.remove('has-alerts');
      return;
    }

    container.classList.add('has-alerts');
    container.innerHTML = alerts.map(alert => `
      <div class="alert alert-${alert.type}">
        <span class="alert-icon">${alert.icon}</span>
        <div class="alert-content">
          <h4>${alert.title}</h4>
          <p>${alert.message}</p>
        </div>
        <button class="alert-close" data-action="close-alert" data-alert-id="${alert.timestamp}">
          <span class="icon">close</span>
        </button>
        ${alert.action ? `
          <button class="btn btn-sm btn-primary" data-action="${alert.action.event}">
            ${alert.action.label}
          </button>
        ` : ''}
      </div>
    `).join('');
  }

  /**
   * 渲染场景选择
   */
  renderScenarios() {
    const container = document.getElementById('scenario-list');
    if (!container) return;

    const scenarios = mockData.getAudioScenarios();
    const defaultScenario = AppConfig.DEFAULTS.SCENARIO;

    container.innerHTML = Object.entries(scenarios).map(([key, config]) => `
      <button class="scenario-card ${key === defaultScenario ? 'active' : ''}"
              data-action="select-scenario" data-scenario="${key}">
        <span class="scenario-icon">${config.icon}</span>
        <h3>${config.name}</h3>
        <p>${config.description}</p>
      </button>
    `).join('');

    // 初始化场景指示器
    this.updateScenarioIndicator(defaultScenario);
  }

  /**
   * 更新场景指示器
   */
  updateScenarioIndicator(scenario) {
    const indicatorEl = document.getElementById('current-scenario');
    if (!indicatorEl) return;

    const scenarios = mockData.getAudioScenarios();
    const config = scenarios[scenario];
    if (config) {
      indicatorEl.textContent = config.name;
    }
  }

  /**
   * 选择场景
   */
  selectScenario(scenario) {
    // 更新 UI 状态
    document.querySelectorAll('.scenario-card').forEach(card => {
      card.classList.toggle('active', card.dataset.scenario === scenario);
    });

    // 更新当前场景
    eventBus.emit(SystemEvents.SCENARIO_CHANGE, { scenario });

    // 更新场景指示器
    this.updateScenarioIndicator(scenario);

    // 如果正在录音，停止录音
    if (audioCapture.isRecording) {
      audioCapture.stopRecording();
    }

    showToast(`已切换到${mockData.getAudioScenarios()[scenario]?.name || '场景'}`, 'info');
  }

  /**
   * 渲染处理模式
   */
  renderProcessingModes() {
    const container = document.getElementById('mode-list');
    if (!container) return;

    const modes = mockData.getProcessingModes();
    const defaultMode = AppConfig.DEFAULTS.PROCESSING_MODE;

    container.innerHTML = Object.entries(modes).map(([key, config]) => `
      <button class="mode-card ${key === defaultMode ? 'active' : ''}"
              data-action="select-mode" data-mode="${key}">
        <h4>${config.name}</h4>
        <p>${config.description}</p>
      </button>
    `).join('');
  }

  /**
   * 切换录音状态
   */
  toggleRecording() {
    const state = audioCapture.getRecordingState();
    const connectedDevice = deviceConnection.getConnectedDevice();

    console.log('Recording state:', state);
    console.log('Connected device:', connectedDevice);

    if (!state.isRecording) {
      // 检查设备连接
      if (!connectedDevice) {
        showToast('请先连接设备', 'warning');
        return;
      }
      audioCapture.startRecording(audioCapture.currentScenario || 'meeting');
    } else if (state.isPaused) {
      audioCapture.resumeRecording();
    } else {
      audioCapture.stopRecording();
    }
  }

  /**
   * 更新录音 UI
   */
  updateRecordingUI(isRecording, data = null) {
    const recordBtn = document.querySelector('[data-action="toggle-recording"]');
    const recordingStatus = document.getElementById('recording-status');
    const recordingTimer = document.getElementById('recording-timer');

    if (isRecording) {
      if (recordBtn) {
        recordBtn.classList.add('recording');
        recordBtn.innerHTML = '<span class="icon">stop</span> 停止录音';
      }
      if (recordingStatus) {
        recordingStatus.className = 'recording-indicator active';
      }
    } else {
      if (recordBtn) {
        recordBtn.classList.remove('recording');
        recordBtn.innerHTML = '<span class="icon">mic</span> 开始录音';
      }
      if (recordingStatus) {
        recordingStatus.classList.remove('active');
      }
      if (recordingTimer) {
        recordingTimer.textContent = '00:00';
      }
    }
  }

  /**
   * 更新录音时长显示
   */
  updateRecordingDuration(duration) {
    const timerEl = document.getElementById('recording-timer');
    if (timerEl) {
      timerEl.textContent = audioCapture.formatDuration(duration);
    }
  }

  /**
   * 初始化波形画布
   */
  initWaveformCanvas() {
    const canvas = document.getElementById('waveform-canvas');
    if (!canvas) return;

    this.waveformCtx = canvas.getContext('2d');
    this.waveformData = [];

    // 设置画布尺寸
    this.resizeWaveformCanvas();

    // 监听窗口大小变化
    window.addEventListener('resize', () => {
      this.resizeWaveformCanvas();
    });

    // 初始绘制空波形
    this.drawEmptyWaveform();
  }

  /**
   * 调整波形画布尺寸
   */
  resizeWaveformCanvas() {
    const canvas = document.getElementById('waveform-canvas');
    if (!canvas || !this.waveformCtx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    // 不需要 scale，在绘制时使用逻辑尺寸
  }

  /**
   * 绘制空波形（未录音状态）
   */
  drawEmptyWaveform() {
    if (!this.waveformCtx) return;

    const canvas = document.getElementById('waveform-canvas');
    if (!canvas) return;

    const ctx = this.waveformCtx;
    const rect = canvas.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;

    ctx.clearRect(0, 0, width, height);

    // 绘制静音线
    ctx.beginPath();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.3)';
    ctx.lineWidth = 2;
    ctx.moveTo(0, height / 2);
    ctx.lineTo(width, height / 2);
    ctx.stroke();

    // 绘制网格
    this.drawWaveformGrid(ctx, width, height);
  }

  /**
   * 渲染波形
   */
  renderWaveform(waveform, volume, duration) {
    if (!this.waveformCtx) return;

    const canvas = document.getElementById('waveform-canvas');
    if (!canvas) return;

    const ctx = this.waveformCtx;
    const rect = canvas.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;

    // 清空画布
    ctx.clearRect(0, 0, width, height);

    // 绘制背景网格
    this.drawWaveformGrid(ctx, width, height);

    // 绘制波形
    ctx.beginPath();
    const gradient = ctx.createLinearGradient(0, 0, width, 0);
    gradient.addColorStop(0, audioCapture.getClarityColor());
    gradient.addColorStop(0.5, '#6366f1');
    gradient.addColorStop(1, '#34d399');
    ctx.strokeStyle = gradient;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const barWidth = width / waveform.length;
    const centerY = height / 2;

    // 绘制平滑波形
    waveform.forEach((value, index) => {
      const x = index * barWidth;
      const amplitude = value * height * 0.4;

      if (index === 0) {
        ctx.moveTo(x, centerY + amplitude);
      } else {
        const prevX = (index - 1) * barWidth;
        const prevAmplitude = waveform[index - 1] * height * 0.4;
        const cpX = (prevX + x) / 2;
        ctx.bezierCurveTo(cpX, centerY + prevAmplitude, cpX, centerY + amplitude, x, centerY + amplitude);
      }
    });

    ctx.stroke();

    // 绘制波形填充
    ctx.beginPath();
    ctx.fillStyle = 'rgba(99, 102, 241, 0.2)';
    waveform.forEach((value, index) => {
      const x = index * barWidth;
      const amplitude = value * height * 0.4;
      if (index === 0) {
        ctx.moveTo(x, centerY + amplitude);
      } else {
        ctx.lineTo(x, centerY + amplitude);
      }
    });
    for (let i = waveform.length - 1; i >= 0; i--) {
      const x = i * barWidth;
      ctx.lineTo(x, centerY);
    }
    ctx.closePath();
    ctx.fill();

    // 更新音量显示
    const volumeEl = document.getElementById('volume-level');
    if (volumeEl) {
      volumeEl.style.width = `${Math.min(100, volume)}%`;
    }

    // 更新音频参数
    if (duration !== undefined) {
      this.updateAudioParams(duration);
    }
  }

  /**
   * 绘制波形网格
   */
  drawWaveformGrid(ctx, width, height) {
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.1)';
    ctx.lineWidth = 1;

    // 横向网格
    for (let y = 0; y <= height; y += 20) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    // 纵向网格
    for (let x = 0; x <= width; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
  }

  /**
   * 更新音频参数
   */
  updateAudioParams(duration) {
    const analysis = audioCapture.getAudioAnalysis();
    if (!analysis) return;

    const sampleRateEl = document.getElementById('sample-rate');
    const bitDepthEl = document.getElementById('bit-depth');
    const clarityEl = document.getElementById('clarity-score');

    if (sampleRateEl) {
      sampleRateEl.textContent = `${(analysis.sampleRate / 1000).toFixed(1)} kHz`;
    }
    if (bitDepthEl) {
      bitDepthEl.textContent = `${analysis.bitDepth}-bit`;
    }
    if (clarityEl) {
      const clarity = parseFloat(analysis.speechClarity);
      clarityEl.textContent = clarity.toFixed(1);
      clarityEl.style.color = audioCapture.getClarityColor();
    }
  }

  /**
   * 更新置信度显示
   */
  updateConfidenceDisplay(confidence) {
    const confidenceContainer = document.getElementById('confidence-display');
    if (!confidenceContainer) return;

    const level = mockData.getConfidenceLevel(confidence);
    confidenceContainer.innerHTML = `
      <div class="confidence-meter" style="border-color: ${level.color}">
        <div class="confidence-value" style="color: ${level.color}">${(confidence * 100).toFixed(1)}%</div>
        <div class="confidence-label">${level.label}</div>
      </div>
    `;
  }

  /**
   * 更新实时置信度（模拟语音识别置信度）
   */
  updateRealtimeConfidence(volume) {
    // 基于音量和其他因素模拟置信度
    const baseConfidence = 0.85 + (Math.min(volume, 100) / 100) * 0.14;
    const confidence = Math.min(0.99, Math.max(0.6, baseConfidence + (Math.random() - 0.5) * 0.1));

    const confidenceContainer = document.getElementById('confidence-display');
    if (!confidenceContainer) return;

    const level = mockData.getConfidenceLevel(confidence);
    confidenceContainer.innerHTML = `
      <div class="confidence-meter" style="border-color: ${level.color}; animation: confidence-pulse 0.5s ease-in-out">
        <div class="confidence-value" style="color: ${level.color}">${(confidence * 100).toFixed(1)}%</div>
        <div class="confidence-label" style="color: ${level.color}">${level.label}</div>
      </div>
    `;
  }

  /**
   * 更新处理 UI
   */
  updateProcessingUI(isProcessing) {
    const container = document.getElementById('ai-processing-container');
    if (!container) return;

    if (isProcessing) {
      container.classList.add('processing');
    } else {
      container.classList.remove('processing');
    }
  }

  /**
   * 更新处理进度
   */
  updateProcessingProgress(stage, progress, message) {
    const progressBar = document.getElementById('ai-progress-bar');
    const progressText = document.getElementById('ai-progress-text');

    if (progressBar) {
      progressBar.style.width = `${progress}%`;
    }

    if (progressText) {
      progressText.textContent = message;
    }
  }

  /**
   * 渲染处理结果
   */
  renderResult(result) {
    // 更新标签页内容
    this.renderTranscription(result.transcription);
    this.renderTranslation(result.translation);
    this.renderSummary(result.summary);

    // 导航到结果页面
    this.navigateTo('result');
  }

  /**
   * 渲染转写内容
   */
  renderTranscription(transcription) {
    const container = document.getElementById('transcription-content');
    if (!container) return;

    const confidenceLevel = mockData.getConfidenceLevel(transcription.confidence);

    container.innerHTML = `
      <div class="result-header">
        <h3>转写文本</h3>
        <div class="confidence-badge" style="background-color: ${confidenceLevel.color}">
          置信度：${(transcription.confidence * 100).toFixed(1)}%
        </div>
      </div>
      <div class="transcription-text">${transcription.text}</div>
      <div class="transcription-meta">
        <span>时长：${transcription.duration}秒</span>
        <span>字数：${transcription.wordCount}</span>
        <span>语言：${AppConfig.SUPPORTED_LANGUAGES[transcription.language]}</span>
      </div>
    `;
  }

  /**
   * 渲染翻译内容
   */
  renderTranslation(translation) {
    const container = document.getElementById('translation-content');
    if (!container) return;

    if (!translation) {
      container.innerHTML = '<div class="empty-state">此场景未启用翻译功能</div>';
      return;
    }

    container.innerHTML = `
      <div class="result-header">
        <h3>翻译结果</h3>
        <div class="translation-lang">
          ${AppConfig.SUPPORTED_LANGUAGES[translation.sourceLang]} → ${AppConfig.SUPPORTED_LANGUAGES[translation.targetLang]}
        </div>
      </div>
      <div class="translation-text">${translation.text}</div>
    `;
  }

  /**
   * 渲染摘要内容
   */
  renderSummary(summary) {
    const container = document.getElementById('summary-content');
    if (!container) return;

    if (!summary) {
      container.innerHTML = '<div class="empty-state">此场景未启用摘要功能</div>';
      return;
    }

    container.innerHTML = `
      <div class="result-header">
        <h3>内容摘要</h3>
        <span class="compression-badge">压缩率：${summary.compressionRatio}%</span>
      </div>
      <div class="summary-text">${summary.text}</div>
      ${summary.keywords.length > 0 ? `
        <div class="keywords">
          <h4>关键词</h4>
          <div class="keyword-tags">
            ${summary.keywords.map(kw => `<span class="keyword-tag">${kw}</span>`).join('')}
          </div>
        </div>
      ` : ''}
      ${summary.highlights.length > 0 ? `
        <div class="highlights">
          <h4>重点内容</h4>
          ${summary.highlights.map(h => `<div class="highlight-item">• ${h}</div>`).join('')}
        </div>
      ` : ''}
    `;
  }

  /**
   * 清空转写内容
   */
  renderTranscriptionEmpty() {
    const container = document.getElementById('transcription-content');
    if (!container) return;

    container.innerHTML = `
      <div class="empty-state">
        <span class="icon">document</span>
        <p>完成 AI 处理后将在此显示转写结果</p>
      </div>
    `;
  }

  /**
   * 清空翻译内容
   */
  renderTranslationEmpty() {
    const container = document.getElementById('translation-content');
    if (!container) return;

    container.innerHTML = `
      <div class="empty-state">
        <span class="icon">translate</span>
        <p>完成 AI 处理后将在此显示翻译结果</p>
      </div>
    `;
  }

  /**
   * 清空摘要内容
   */
  renderSummaryEmpty() {
    const container = document.getElementById('summary-content');
    if (!container) return;

    container.innerHTML = `
      <div class="empty-state">
        <span class="icon">summarize</span>
        <p>完成 AI 处理后将在此显示摘要内容</p>
      </div>
    `;
  }

  /**
   * 渲染性能报告
   */
  renderReport(report) {
    const container = document.getElementById('report-content');
    if (!container) return;

    container.innerHTML = `
      <div class="report-header">
        <h2>性能报告</h2>
        <p class="report-time">${new Date(report.timestamp).toLocaleString('zh-CN')}</p>
      </div>

      <div class="overall-score" style="border-color: ${performanceReport.getScoreColor(report.overall.level)}">
        <div class="score-value">${report.overall.score}</div>
        <div class="score-level" style="color: ${performanceReport.getScoreColor(report.overall.level)}">
          ${performanceReport.getScoreLevelText(report.overall.level)}
        </div>
      </div>

      <div class="metrics-grid">
        <div class="metric-card">
          <h4>连接性能</h4>
          <div class="metric-value">${report.connection.successRate * 100}%</div>
          <p>成功率</p>
        </div>
        <div class="metric-card">
          <h4>音频质量</h4>
          <div class="metric-value">${report.audio.avgClarityScore.toFixed(1)}</div>
          <p>平均清晰度</p>
        </div>
        <div class="metric-card">
          <h4>AI 准确率</h4>
          <div class="metric-value">${(report.ai.avgAccuracy * 100).toFixed(1)}%</div>
          <p>平均识别率</p>
        </div>
        <div class="metric-card">
          <h4>处理耗时</h4>
          <div class="metric-value">${report.ai.avgProcessingTime}ms</div>
          <p>平均处理时间</p>
        </div>
      </div>

      <div class="recommendations">
        <h3>优化建议</h3>
        ${report.recommendations.map(rec => `
          <div class="recommendation-item recommendation-${rec.priority}">
            <span class="priority-badge" style="background-color: ${performanceReport.getPriorityColor(rec.priority)}">
              ${performanceReport.getPriorityText(rec.priority)}
            </span>
            <div class="recommendation-content">
              <h4>${rec.title}</h4>
              <p>${rec.description}</p>
            </div>
          </div>
        `).join('')}
      </div>
    `;

    // 导航到报告页面
    this.navigateTo('report');
  }
}

/**
 * 显示提示消息
 */
function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `
    <span class="toast-icon">${type === 'success' ? '✓' : type === 'error' ? '✕' : 'ℹ'}</span>
    <span class="toast-message">${message}</span>
  `;

  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('toast-out');
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

/**
 * 渲染连接日志
 */
function renderConnectionLog(logs) {
  const container = document.getElementById('connection-log');
  if (!container) return;

  if (logs.length === 0) {
    container.innerHTML = '<p class="log-empty">暂无日志</p>';
    return;
  }

  container.innerHTML = logs.map(log => `
    <div class="log-item log-${log.type}">
      <span class="log-time">${log.timestamp}</span>
      <span class="log-message">${log.message}</span>
    </div>
  `).join('');

  // 滚动到底部
  container.scrollTop = container.scrollHeight;
}

/**
 * 更新连接步骤指示器
 */
function updateConnectionSteps(currentStep) {
  document.querySelectorAll('.connection-steps .step').forEach((step, index) => {
    const stepNum = index + 1;
    step.classList.remove('active', 'completed');

    if (currentStep === 0) {
      step.classList.remove('active', 'completed');
    } else if (stepNum < currentStep) {
      step.classList.add('completed');
    } else if (stepNum === currentStep) {
      step.classList.add('active');
    }
  });

  // 更新反馈状态文本
  const statusMap = {
    0: '等待操作',
    1: '扫描设备中...',
    2: '发起连接...',
    3: '身份验证...',
    4: '建立连接...'
  };
  const statusEl = document.getElementById('feedback-status');
  if (statusEl) {
    statusEl.textContent = statusMap[currentStep] || '等待操作';
  }
}

// 创建应用实例
const app = new App();

// DOM 加载完成后初始化应用
document.addEventListener('DOMContentLoaded', () => {
  app.init();
});
