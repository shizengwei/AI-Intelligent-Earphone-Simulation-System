/**
 * MockDataGenerator - 模拟数据生成器
 * 用于生成逼真的设备数据、音频数据、AI 处理结果等
 */
class MockDataGenerator {
  constructor() {
    this.devices = null;
    this.audioSamples = null;
    this.aiConfig = null;
    this.loadConfig();
  }

  /**
   * 加载配置文件
   */
  async loadConfig() {
    try {
      const [devicesRes, audioRes, aiRes] = await Promise.all([
        fetch('data/devices.json'),
        fetch('data/audio-samples.json'),
        fetch('data/ai-config.json')
      ]);
      this.devices = await devicesRes.json();
      this.audioSamples = await audioRes.json();
      this.aiConfig = await aiRes.json();
    } catch (error) {
      console.error('Failed to load config files:', error);
    }
  }

  /**
   * 生成随机数
   */
  random(min, max) {
    return Math.random() * (max - min) + min;
  }

  /**
   * 生成随机整数
   */
  randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  /**
   * 从数组中随机选择
   */
  randomChoice(array) {
    return array[Math.floor(Math.random() * array.length)];
  }

  /**
   * 获取所有模拟设备
   */
  getDevices() {
    // 如果配置已加载，使用配置文件中的设备
    if (this.devices?.devices && this.devices.devices.length > 0) {
      return this.devices.devices;
    }

    // 配置未加载完成时，返回默认设备列表
    return [
      {
        id: 'anker-soundcore-liberty-4',
        name: 'Soundcore Liberty 4 Pro',
        type: 'bluetooth',
        battery: 85,
        signal_strength: -45,
        firmware_version: 'v2.5.1',
        mac_address: 'A4:DA:32:12:34:56',
        codec: 'LDAC',
        noise_cancellation: true
      },
      {
        id: 'anker-soundcore-space-a40',
        name: 'Soundcore Space A40',
        type: 'bluetooth',
        battery: 72,
        signal_strength: -52,
        firmware_version: 'v1.8.3',
        mac_address: 'A4:DA:32:78:90:AB',
        codec: 'AAC',
        noise_cancellation: true
      },
      {
        id: 'anker-soundcore-life-p3',
        name: 'Soundcore Life P3',
        type: 'bluetooth',
        battery: 60,
        signal_strength: -58,
        firmware_version: 'v1.5.0',
        mac_address: 'A4:DA:32:CD:EF:12',
        codec: 'SBC',
        noise_cancellation: false
      }
    ];
  }

  /**
   * 获取设备详情
   */
  getDevice(deviceId) {
    // 首先尝试从已加载的配置中查找
    if (this.devices?.devices && this.devices.devices.length > 0) {
      return this.devices.devices.find(d => d.id === deviceId);
    }

    // 配置未加载时，从默认设备中查找
    const defaultDevices = [
      {
        id: 'anker-soundcore-liberty-4',
        name: 'Soundcore Liberty 4 Pro',
        type: 'bluetooth',
        battery: 85,
        signal_strength: -45,
        firmware_version: 'v2.5.1',
        mac_address: 'A4:DA:32:12:34:56',
        codec: 'LDAC',
        noise_cancellation: true
      },
      {
        id: 'anker-soundcore-space-a40',
        name: 'Soundcore Space A40',
        type: 'bluetooth',
        battery: 72,
        signal_strength: -52,
        firmware_version: 'v1.8.3',
        mac_address: 'A4:DA:32:78:90:AB',
        codec: 'AAC',
        noise_cancellation: true
      },
      {
        id: 'anker-soundcore-life-p3',
        name: 'Soundcore Life P3',
        type: 'bluetooth',
        battery: 60,
        signal_strength: -58,
        firmware_version: 'v1.5.0',
        mac_address: 'A4:DA:32:CD:EF:12',
        codec: 'SBC',
        noise_cancellation: false
      }
    ];

    return defaultDevices.find(d => d.id === deviceId);
  }

  /**
   * 生成设备电量波动
   */
  generateBatteryFluctuation(currentBattery) {
    const change = this.randomInt(-2, 0); // 电量只会下降或保持不变
    return Math.max(0, currentBattery + change);
  }

  /**
   * 生成信号强度波动
   */
  generateSignalFluctuation(currentSignal) {
    const change = this.randomInt(-5, 5);
    return Math.min(-20, Math.max(-90, currentSignal + change));
  }

  /**
   * 生成连接质量评分 (0-100)
   */
  calculateConnectionQuality(signalStrength) {
    // 信号强度通常在 -20 (最佳) 到 -90 (最差) 之间
    if (signalStrength >= -50) return 100;
    if (signalStrength >= -60) return 80;
    if (signalStrength >= -70) return 60;
    if (signalStrength >= -80) return 40;
    return 20;
  }

  /**
   * 获取音频场景列表
   */
  getAudioScenarios() {
    return this.audioSamples?.scenarios || {};
  }

  /**
   * 获取指定场景的音频样本
   */
  getAudioSample(scenario) {
    const samples = this.audioSamples?.audio_samples || [];
    const filtered = samples.filter(s => s.scenario === scenario);
    return this.randomChoice(filtered) || samples[0];
  }

  /**
   * 获取所有音频样本
   */
  getAllAudioSamples() {
    return this.audioSamples?.audio_samples || [];
  }

  /**
   * 生成模拟音频波形数据
   */
  generateWaveform(samples = 100, scenario = 'meeting') {
    const waveform = [];
    const baseAmplitude = scenario === 'meeting' ? 0.5 : 0.3;

    for (let i = 0; i < samples; i++) {
      // 模拟人声波形：基波 + 谐波 + 噪音
      const t = i / samples;
      const base = Math.sin(t * Math.PI * 4) * baseAmplitude;
      const harmonic = Math.sin(t * Math.PI * 8) * baseAmplitude * 0.5;
      const noise = (Math.random() - 0.5) * 0.2;

      // 模拟语音的起止
      const envelope = Math.sin(t * Math.PI) * 0.8 + 0.2;

      waveform.push((base + harmonic + noise) * envelope);
    }

    return waveform;
  }

  /**
   * 生成音频分析数据
   */
  generateAudioAnalysis(scenario) {
    const sample = this.getAudioSample(scenario);
    return {
      sampleRate: 48000,
      bitDepth: 24,
      channels: 2,
      duration: sample?.duration || 60,
      fileSize: Math.round(sample?.duration * 192), // ~192KB/s for high quality
      noiseFloor: this.randomInt(-65, -45),
      peakLevel: this.random(-12, -3),
      rmsLevel: this.random(-25, -15),
      speechDetected: true,
      speechClarity: this.random(70, 95).toFixed(1)
    };
  }

  /**
   * 获取 AI 配置
   */
  getAIConfig() {
    return this.aiConfig?.ai_config || {};
  }

  /**
   * 获取处理模式
   */
  getProcessingModes() {
    return this.aiConfig?.processing_modes || {};
  }

  /**
   * 生成模拟转写结果
   */
  generateTranscription(scenario) {
    const sample = this.getAudioSample(scenario);
    const baseConfidence = this.random(0.85, 0.98);

    return {
      text: sample?.text || '',
      confidence: baseConfidence,
      language: sample?.language || 'zh',
      duration: sample?.duration || 60,
      wordCount: sample?.text?.split(/\s+/).length || 0,
      segments: this.generateTranscriptionSegments(sample?.text || '')
    };
  }

  /**
   * 生成转写分段
   */
  generateTranscriptionSegments(text) {
    const sentences = text.split(/[.。!?！？]/).filter(s => s.trim());
    return sentences.map((sentence, index) => ({
      id: index,
      text: sentence.trim(),
      startTime: index * 5,
      endTime: (index + 1) * 5,
      confidence: this.random(0.8, 0.99),
      speaker: index % 2 // 简单模拟说话人交替
    }));
  }

  /**
   * 生成模拟翻译结果
   */
  generateTranslation(text, sourceLang, targetLang) {
    // 模拟翻译延迟和内容
    const translations = {
      'en-zh': {
        'Hello, today we will learn about': '今天我们将学习关于',
        'artificial intelligence': '人工智能',
        'consumer electronics': '消费电子产品'
      },
      'zh-en': {
        '今天': 'Today',
        '我们': 'we',
        '讨论': 'discuss'
      },
      'zh-ja': {
        '今天': '今日',
        '我们': '私たち',
        '讨论': '議論する'
      }
    };

    const key = `${sourceLang}-${targetLang}`;
    let translated = text;

    if (translations[key]) {
      Object.entries(translations[key]).forEach(([src, tgt]) => {
        translated = translated.replace(new RegExp(src, 'g'), tgt);
      });
    }

    return {
      originalText: text,
      translatedText: translated,
      sourceLang,
      targetLang,
      confidence: this.random(0.88, 0.97)
    };
  }

  /**
   * 生成模拟摘要
   */
  generateSummary(text, style = 'concise') {
    const sentences = text.split(/[.。!?！？]/).filter(s => s.trim().length > 10);

    let summary;
    if (style === 'bullet_points') {
      // 要点式摘要
      const points = sentences.slice(0, 3).map(s => `• ${s.trim()}`);
      summary = points.join('\n');
    } else if (style === 'detailed') {
      // 详细摘要
      summary = sentences.slice(0, 5).join('。') + '。';
    } else {
      // 简洁摘要 (默认)
      summary = sentences.slice(0, 2).join('。') + '。';
    }

    // 提取关键词
    const keywords = this.extractKeywords(text);

    return {
      summary,
      style,
      originalLength: text.length,
      summaryLength: summary.length,
      compressionRatio: ((1 - summary.length / text.length) * 100).toFixed(1),
      keywords,
      highlights: sentences.slice(0, 3).map(s => s.trim())
    };
  }

  /**
   * 提取关键词（简单实现）
   */
  extractKeywords(text) {
    const commonWords = ['的', '了', '是', '在', '我们', '今天', '一个', '这个'];
    const words = text.split(/[\s,，.。]+/).filter(w => w.length >= 2 && !commonWords.includes(w));
    const frequency = {};

    words.forEach(word => {
      frequency[word] = (frequency[word] || 0) + 1;
    });

    return Object.entries(frequency)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([word]) => word);
  }

  /**
   * 生成性能报告数据
   */
  generatePerformanceReport(sessionData) {
    const baseTime = 500;

    return {
      timestamp: new Date().toISOString(),
      connection: {
        connectTime: this.randomInt(800, 2000),
        signalQuality: this.randomInt(75, 100),
        stability: this.random(0.95, 0.99).toFixed(3)
      },
      audio: {
        recordingDuration: sessionData?.duration || 60,
        noiseReductionLevel: this.randomInt(15, 25),
        clarityScore: this.random(75, 95).toFixed(1)
      },
      ai: {
        transcriptionTime: this.randomInt(baseTime * 0.8, baseTime * 1.5),
        translationTime: this.randomInt(200, 400),
        summarizationTime: this.randomInt(300, 500),
        totalProcessingTime: this.randomInt(baseTime * 2, baseTime * 3),
        accuracy: this.random(0.92, 0.98).toFixed(2)
      },
      overall: {
        userExperienceScore: this.randomInt(80, 95),
        recommendation: this.generateRecommendation()
      }
    };
  }

  /**
   * 生成优化建议
   */
  generateRecommendation() {
    const recommendations = [
      '系统表现优秀，继续保持！',
      '建议在安静环境下使用以获得最佳识别效果',
      '考虑更新固件以提升连接稳定性',
      '语速适中，识别效果最佳',
      '尝试使用高精度模式提升转写质量'
    ];
    return this.randomChoice(recommendations);
  }

  /**
   * 生成置信度等级
   */
  getConfidenceLevel(confidence) {
    const thresholds = this.aiConfig?.confidence_thresholds || {};

    if (confidence >= 0.85) {
      return { level: 'high', ...thresholds.high };
    } else if (confidence >= 0.65) {
      return { level: 'medium', ...thresholds.medium };
    } else {
      return { level: 'low', ...thresholds.low };
    }
  }

  /**
   * 生成固件更新检查响应
   */
  checkFirmwareUpdate(currentVersion) {
    const latestVersion = 'v3.0.1';
    const hasUpdate = this.compareVersions(latestVersion, currentVersion) > 0;

    return {
      hasUpdate,
      currentVersion,
      latestVersion: hasUpdate ? latestVersion : currentVersion,
      updateSize: hasUpdate ? '24.5 MB' : null,
      releaseNotes: hasUpdate ? [
        '修复蓝牙连接偶发断开问题',
        '优化 AI 语音识别准确率',
        '提升降噪算法性能',
        '新增支持日语翻译'
      ] : null
    };
  }

  /**
   * 版本号比较
   */
  compareVersions(v1, v2) {
    const parts1 = v1.replace('v', '').split('.').map(Number);
    const parts2 = v2.replace('v', '').split('.').map(Number);

    for (let i = 0; i < Math.max(parts1.length, parts2.length); i++) {
      const n1 = parts1[i] || 0;
      const n2 = parts2[i] || 0;
      if (n1 > n2) return 1;
      if (n1 < n2) return -1;
    }
    return 0;
  }
}

// 创建全局实例
const mockData = new MockDataGenerator();
