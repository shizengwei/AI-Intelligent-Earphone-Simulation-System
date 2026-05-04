/**
 * AudioCapture - 语音采集模块
 * 负责录音控制、波形显示、音频参数分析等
 */
class AudioCapture {
  constructor() {
    this.isRecording = false;
    this.isPaused = false;
    this.recordingStartTime = null;
    this.recordingDuration = 0;
    this.recordingTimer = null;
    this.currentScenario = null;
    this.audioAnalysis = null;
    this.waveformData = [];
    this.noiseEnvironment = 'quiet';
  }

  /**
   * 初始化模块
   */
  init() {
    this.bindEvents();
    this.loadScenarios();
    console.log('AudioCapture module initialized');
  }

  /**
   * 绑定事件监听
   */
  bindEvents() {
    // 监听录音控制
    eventBus.on('audio:start_recording', (data) => {
      this.startRecording(data?.scenario);
    });

    eventBus.on('audio:pause_recording', () => {
      this.pauseRecording();
    });

    eventBus.on('audio:resume_recording', () => {
      this.resumeRecording();
    });

    eventBus.on('audio:stop_recording', () => {
      this.stopRecording();
    });

    // 监听场景切换
    eventBus.on(SystemEvents.SCENARIO_CHANGE, (data) => {
      this.currentScenario = data.scenario;
    });
  }

  /**
   * 加载场景配置
   */
  async loadScenarios() {
    const scenarios = mockData.getAudioScenarios();
    eventBus.emit('audio:scenarios_loaded', { scenarios });
  }

  /**
   * 开始录音
   */
  async startRecording(scenario = 'meeting') {
    // 临时禁用设备检查，用于模拟连接测试
    // if (!deviceConnection.getConnectedDevice()) {
    //   eventBus.emit('audio:error', {
    //     message: '请先连接设备'
    //   });
    //   return false;
    // }

    console.log(`Starting recording for scenario: ${scenario}`);
    this.isRecording = true;
    this.isPaused = false;
    this.currentScenario = scenario;
    this.recordingStartTime = Date.now();
    this.recordingDuration = 0;

    // 生成音频分析数据
    this.audioAnalysis = mockData.generateAudioAnalysis(scenario);

    eventBus.emit(SystemEvents.AUDIO_RECORD_START, {
      scenario,
      timestamp: this.recordingStartTime
    });

    // 启动录音计时器
    this.startRecordingTimer();

    // 启动波形生成
    this.startWaveformGeneration();

    return true;
  }

  /**
   * 暂停录音
   */
  pauseRecording() {
    if (!this.isRecording || this.isPaused) return;

    this.isPaused = true;
    clearInterval(this.recordingTimer);
    clearInterval(this.waveformTimer);

    eventBus.emit(SystemEvents.AUDIO_RECORD_PAUSE, {
      duration: this.recordingDuration
    });
  }

  /**
   * 恢复录音
   */
  resumeRecording() {
    if (!this.isRecording || !this.isPaused) return;

    this.isPaused = false;
    this.startRecordingTimer();
    this.startWaveformGeneration();

    eventBus.emit(SystemEvents.AUDIO_RECORD_RESUME, {
      duration: this.recordingDuration
    });
  }

  /**
   * 停止录音
   */
  stopRecording() {
    if (!this.isRecording) return null;

    this.isRecording = false;
    this.isPaused = false;
    clearInterval(this.recordingTimer);
    clearInterval(this.waveformTimer);

    const audioData = {
      scenario: this.currentScenario,
      duration: this.recordingDuration,
      analysis: this.audioAnalysis,
      waveform: this.waveformData.slice(-100), // 保留最后 100 帧
      timestamp: Date.now()
    };

    eventBus.emit(SystemEvents.AUDIO_RECORD_STOP, { audioData });

    // 重置状态
    this.currentScenario = null;
    this.audioAnalysis = null;
    this.waveformData = [];

    return audioData;
  }

  /**
   * 启动录音计时器
   */
  startRecordingTimer() {
    this.recordingTimer = setInterval(() => {
      if (!this.isPaused) {
        this.recordingDuration++;
        eventBus.emit(SystemEvents.AUDIO_RECORD_PROGRESS, {
          duration: this.recordingDuration,
          isPaused: this.isPaused
        });
      }
    }, 1000);
  }

  /**
   * 启动波形生成
   */
  startWaveformGeneration() {
    if (this.waveformTimer) return;

    console.log('Starting waveform generation for scenario:', this.currentScenario);
    this.waveformTimer = setInterval(() => {
      if (!this.isPaused) {
        const waveform = mockData.generateWaveform(64, this.currentScenario);
        this.waveformData.push(waveform);

        // 保持波形数据在合理范围内
        if (this.waveformData.length > 200) {
          this.waveformData.shift();
        }

        // 计算当前音量
        const volume = this.calculateVolume(waveform);

        console.log('Emitting waveform_update:', waveform.length, 'samples');
        eventBus.emit('audio:waveform_update', {
          waveform,
          volume,
          duration: this.recordingDuration
        });
      }
    }, 100); // 每 100ms 更新一次波形
  }

  /**
   * 计算音量
   */
  calculateVolume(waveform) {
    const sum = waveform.reduce((acc, val) => acc + Math.abs(val), 0);
    return (sum / waveform.length * 100).toFixed(1);
  }

  /**
   * 获取录音状态
   */
  getRecordingState() {
    return {
      isRecording: this.isRecording,
      isPaused: this.isPaused,
      duration: this.recordingDuration,
      scenario: this.currentScenario
    };
  }

  /**
   * 获取音频分析数据
   */
  getAudioAnalysis() {
    return this.audioAnalysis;
  }

  /**
   * 获取场景列表
   */
  getScenarios() {
    return mockData.getAudioScenarios();
  }

  /**
   * 设置噪音环境
   */
  setNoiseEnvironment(environment) {
    this.noiseEnvironment = environment;
    const envs = mockData.audioSamples?.noise_environments || {};
    eventBus.emit('audio:noise_environment_change', {
      environment,
      config: envs[environment]
    });
  }

  /**
   * 获取噪音环境配置
   */
  getNoiseEnvironment() {
    const envs = mockData.audioSamples?.noise_environments || {};
    return envs[this.noiseEnvironment] || envs['quiet'];
  }

  /**
   * 格式化录音时长
   */
  formatDuration(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }

  /**
   * 获取采样率文本
   */
  getSampleRateText() {
    if (!this.audioAnalysis) return '--';
    return `${(this.audioAnalysis.sampleRate / 1000).toFixed(1)} kHz`;
  }

  /**
   * 获取位深文本
   */
  getBitDepthText() {
    if (!this.audioAnalysis) return '--';
    return `${this.audioAnalysis.bitDepth}-bit`;
  }

  /**
   * 获取语音清晰度评分
   */
  getClarityScore() {
    if (!this.audioAnalysis) return null;
    return parseFloat(this.audioAnalysis.speechClarity);
  }

  /**
   * 获取清晰度等级
   */
  getClarityLevel() {
    const score = this.getClarityScore();
    if (score === null) return 'unknown';
    if (score >= 90) return 'excellent';
    if (score >= 80) return 'good';
    if (score >= 70) return 'fair';
    return 'poor';
  }

  /**
   * 获取清晰度颜色
   */
  getClarityColor() {
    const levels = {
      excellent: '#34D399',
      good: '#60A5FA',
      fair: '#FBBF24',
      poor: '#F87171',
      unknown: '#9CA3AF'
    };
    return levels[this.getClarityLevel()];
  }

  /**
   * 模拟语音活动检测
   */
  detectSpeechActivity(waveform) {
    const energy = waveform.reduce((acc, val) => acc + val * val, 0) / waveform.length;
    const threshold = 0.01; // 语音活动检测阈值
    return energy > threshold;
  }

  /**
   * 获取录音按钮状态文本
   */
  getRecordButtonText() {
    if (!this.isRecording) return '开始录音';
    if (this.isPaused) return '继续录音';
    return '停止录音';
  }

  /**
   * 获取录音按钮图标
   */
  getRecordButtonIcon() {
    if (!this.isRecording) return 'mic';
    if (this.isPaused) return 'play';
    return 'stop';
  }
}

// 创建全局实例
const audioCapture = new AudioCapture();
