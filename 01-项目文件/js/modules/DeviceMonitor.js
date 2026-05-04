/**
 * DeviceMonitor - 设备监控模块
 * 负责实时监控设备状态、电量、信号、固件版本等
 */
class DeviceMonitor {
  constructor() {
    this.deviceStatus = {
      battery: 0,
      signalStrength: 0,
      connectionQuality: 0,
      firmwareVersion: '',
      temperature: null,
      audioLatency: null,
      healthStatus: 'good'
    };
    this.alerts = [];
    this.monitoringActive = false;
  }

  /**
   * 初始化模块
   */
  init() {
    this.bindEvents();
    console.log('DeviceMonitor module initialized');
  }

  /**
   * 绑定事件监听
   */
  bindEvents() {
    // 监听设备连接
    eventBus.on(SystemEvents.DEVICE_CONNECTED, (data) => {
      this.onDeviceConnected(data.device);
    });

    // 监听设备断开
    eventBus.on(SystemEvents.DEVICE_DISCONNECTED, () => {
      this.onDeviceDisconnected();
    });

    // 监听状态更新
    eventBus.on(SystemEvents.DEVICE_STATUS_UPDATE, (data) => {
      this.updateStatus(data);
    });

    // 监听低电量
    eventBus.on('device:low_battery', (data) => {
      this.addAlert({
        type: 'warning',
        title: '电量过低',
        message: `设备电量仅剩 ${data.battery}%，请及时充电`,
        icon: 'battery-alert',
        timestamp: Date.now()
      });
    });

    // 监听固件更新
    eventBus.on('device:firmware_update_available', (data) => {
      this.addAlert({
        type: 'info',
        title: '固件更新可用',
        message: `发现新版本 ${data.latestVersion}，建议更新以获得最佳体验`,
        icon: 'firmware-update',
        timestamp: Date.now(),
        action: {
          label: '立即更新',
          event: 'device:firmware_update_start'
        }
      });
    });

    // 监听连接不稳定
    eventBus.on('device:connection_unstable', (data) => {
      this.addAlert({
        type: 'error',
        title: '连接不稳定',
        message: data.message,
        icon: 'signal-alert',
        timestamp: Date.now()
      });
    });
  }

  /**
   * 设备连接时的初始化
   */
  onDeviceConnected(device) {
    this.deviceStatus = {
      battery: device.battery,
      signalStrength: device.signal_strength,
      connectionQuality: mockData.calculateConnectionQuality(device.signal_strength),
      firmwareVersion: device.firmware_version,
      temperature: this.generateTemperature(),
      audioLatency: this.generateAudioLatency(device.codec),
      healthStatus: 'good'
    };

    this.monitoringActive = true;
    eventBus.emit('device:status_ready', { status: this.deviceStatus });

    // 启动定期检查
    this.startHealthCheck();
  }

  /**
   * 设备断开时的清理
   */
  onDeviceDisconnected() {
    this.monitoringActive = false;
    this.deviceStatus = {
      battery: 0,
      signalStrength: 0,
      connectionQuality: 0,
      firmwareVersion: '',
      temperature: null,
      audioLatency: null,
      healthStatus: 'disconnected'
    };
    this.clearAlerts();
    eventBus.emit('device:status_reset');
  }

  /**
   * 更新设备状态
   */
  updateStatus(data) {
    if (data.battery !== undefined) {
      this.deviceStatus.battery = data.battery;
    }
    if (data.signalStrength !== undefined) {
      this.deviceStatus.signalStrength = data.signalStrength;
      this.deviceStatus.connectionQuality = mockData.calculateConnectionQuality(
        data.signalStrength
      );
    }
    if (data.connectionQuality !== undefined) {
      this.deviceStatus.connectionQuality = data.connectionQuality;
    }

    // 检查状态异常
    this.checkStatusAnomalies();

    // 广播状态更新
    eventBus.emit('device:status_updated', { status: this.deviceStatus });
  }

  /**
   * 检查状态异常
   */
  checkStatusAnomalies() {
    // 检查信号质量
    if (this.deviceStatus.connectionQuality < 40) {
      this.addAlert({
        type: 'warning',
        title: '信号质量差',
        message: '设备信号较弱，建议靠近使用',
        icon: 'signal-warning',
        timestamp: Date.now()
      });
    }

    // 检查温度
    if (this.deviceStatus.temperature && this.deviceStatus.temperature > 45) {
      this.addAlert({
        type: 'error',
        title: '设备温度过高',
        message: '设备温度过高，建议暂停使用',
        icon: 'temperature-alert',
        timestamp: Date.now()
      });
    }

    // 检查音频延迟
    if (this.deviceStatus.audioLatency && this.deviceStatus.audioLatency > 150) {
      this.addAlert({
        type: 'warning',
        title: '音频延迟较高',
        message: '检测到较高的音频延迟，可能影响体验',
        icon: 'latency-warning',
        timestamp: Date.now()
      });
    }

    // 更新健康状态
    this.updateHealthStatus();
  }

  /**
   * 更新健康状态
   */
  updateHealthStatus() {
    const { connectionQuality, temperature, audioLatency } = this.deviceStatus;

    if (connectionQuality >= 80 && (!temperature || temperature < 40) &&
        (!audioLatency || audioLatency < 100)) {
      this.deviceStatus.healthStatus = 'good';
    } else if (connectionQuality >= 50 && (!temperature || temperature < 45)) {
      this.deviceStatus.healthStatus = 'fair';
    } else {
      this.deviceStatus.healthStatus = 'poor';
    }

    eventBus.emit('device:health_status_change', {
      healthStatus: this.deviceStatus.healthStatus
    });
  }

  /**
   * 添加告警
   */
  addAlert(alert) {
    // 避免重复告警
    const isDuplicate = this.alerts.some(
      a => a.title === alert.title && a.type === alert.type
    );
    if (isDuplicate) return;

    this.alerts.push(alert);
    eventBus.emit('device:alert_added', { alert });

    // 告警不会自动消失，需要用户手动点击关闭
  }

  /**
   * 移除告警
   */
  removeAlert(alert) {
    this.alerts = this.alerts.filter(a => a !== alert);
    eventBus.emit('device:alert_removed', { alert });
  }

  /**
   * 清除所有告警
   */
  clearAlerts() {
    this.alerts = [];
    eventBus.emit('device:alerts_cleared');
  }

  /**
   * 获取告警列表
   */
  getAlerts() {
    return this.alerts;
  }

  /**
   * 获取设备状态
   */
  getStatus() {
    return this.deviceStatus;
  }

  /**
   * 生成模拟温度
   */
  generateTemperature() {
    // 正常工作温度在 30-42 度之间
    return Math.round(30 + Math.random() * 12);
  }

  /**
   * 生成模拟音频延迟
   */
  generateAudioLatency(codec) {
    const baseLatency = {
      'LDAC': 80,
      'aptX Adaptive': 60,
      'aptX': 100,
      'AAC': 120,
      'SBC': 150
    };
    const base = baseLatency[codec] || 120;
    return Math.round(base + Math.random() * 30 - 15);
  }

  /**
   * 启动健康检查
   */
  startHealthCheck() {
    if (this.healthCheckInterval) return;

    this.healthCheckInterval = setInterval(() => {
      if (!this.monitoringActive) return;

      // 定期检查固件更新
      deviceConnection.checkFirmwareUpdate();

      // 模拟温度变化
      this.deviceStatus.temperature = this.generateTemperature();

      // 模拟音频延迟变化
      const device = deviceConnection.getConnectedDevice();
      if (device) {
        this.deviceStatus.audioLatency = this.generateAudioLatency(device.codec);
      }

      this.checkStatusAnomalies();

      eventBus.emit('device:health_check', {
        status: this.deviceStatus,
        alerts: this.alerts
      });
    }, 30000); // 每 30 秒检查一次
  }

  /**
   * 停止健康检查
   */
  stopHealthCheck() {
    if (this.healthCheckInterval) {
      clearInterval(this.healthCheckInterval);
      this.healthCheckInterval = null;
    }
  }

  /**
   * 获取电量百分比文本
   */
  getBatteryText(battery = this.deviceStatus.battery) {
    if (battery >= 80) return '电量充足';
    if (battery >= 50) return '电量中等';
    if (battery >= 20) return '电量较低';
    return '电量不足';
  }

  /**
   * 获取电量颜色
   */
  getBatteryColor(battery = this.deviceStatus.battery) {
    if (battery >= 80) return '#34D399'; // green
    if (battery >= 50) return '#FBBF24'; // yellow
    if (battery >= 20) return '#F97316'; // orange
    return '#EF4444'; // red
  }

  /**
   * 获取信号强度文本
   */
  getSignalText() {
    return deviceConnection.getSignalText(this.deviceStatus.signalStrength);
  }

  /**
   * 获取信号强度颜色
   */
  getSignalColor() {
    const level = deviceConnection.getSignalLevel(this.deviceStatus.signalStrength);
    const colors = ['#EF4444', '#F97316', '#FBBF24', '#84FAA3', '#34D399'];
    return colors[level];
  }

  /**
   * 获取健康状态文本
   */
  getHealthText() {
    const texts = {
      good: '状态良好',
      fair: '状态一般',
      poor: '状态较差',
      disconnected: '未连接'
    };
    return texts[this.deviceStatus.healthStatus] || '未知';
  }

  /**
   * 获取健康状态颜色
   */
  getHealthColor() {
    const colors = {
      good: '#34D399',
      fair: '#FBBF24',
      poor: '#F87171',
      disconnected: '#9CA3AF'
    };
    return colors[this.deviceStatus.healthStatus] || '#9CA3AF';
  }

  /**
   * 获取温度颜色
   */
  getTemperatureColor(temperature) {
    if (!temperature) return '#9CA3AF';
    if (temperature < 35) return '#34D399'; // 正常
    if (temperature < 40) return '#FBBF24'; // 偏高
    if (temperature < 45) return '#F97316'; // 较高
    return '#EF4444'; // 过高
  }

  /**
   * 获取音频延迟颜色
   */
  getLatencyColor(latency) {
    if (!latency) return '#9CA3AF';
    if (latency < 80) return '#34D399'; // 优秀
    if (latency < 120) return '#FBBF24'; // 良好
    if (latency < 150) return '#F97316'; // 一般
    return '#EF4444'; // 较差
  }
}

// 创建全局实例
const deviceMonitor = new DeviceMonitor();
