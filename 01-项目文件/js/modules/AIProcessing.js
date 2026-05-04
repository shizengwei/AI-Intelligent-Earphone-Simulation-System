/**
 * AIProcessing - AI 智能处理模块
 * 负责语音转写、翻译、摘要等 AI 处理任务
 */
class AIProcessing {
  constructor() {
    this.isProcessing = false;
    this.processingStage = null; // transcription, translation, summarization
    this.processingProgress = 0;
    this.currentMode = 'standard';
    this.processingResult = null;
    this.processingStartTime = null;
    this.languageHistory = [];
  }

  /**
   * 初始化模块
   */
  init() {
    this.bindEvents();
    this.loadAIConfig();
    console.log('AIProcessing module initialized');
  }

  /**
   * 绑定事件监听
   */
  bindEvents() {
    // 监听录音停止，自动开始 AI 处理
    eventBus.on(SystemEvents.AUDIO_RECORD_STOP, (data) => {
      this.startProcessing(data.audioData);
    });

    // 监听手动处理请求
    eventBus.on('ai:start_processing', (data) => {
      this.startProcessing(data.audioData);
    });

    // 监听模式切换
    eventBus.on('ai:mode_change', (data) => {
      this.currentMode = data.mode;
    });

    // 监听语言设置
    eventBus.on('ai:language_change', (data) => {
      this.targetLanguage = data.targetLang;
      this.sourceLanguage = data.sourceLang;
    });
  }

  /**
   * 加载 AI 配置
   */
  async loadAIConfig() {
    const config = mockData.getAIConfig();
    const modes = mockData.getProcessingModes();
    eventBus.emit('ai:config_loaded', { config, modes });
  }

  /**
   * 开始 AI 处理
   */
  async startProcessing(audioData) {
    if (!audioData || this.isProcessing) return;

    console.log('Starting AI processing...');
    this.isProcessing = true;
    this.processingStartTime = Date.now();
    this.processingResult = null;

    eventBus.emit(SystemEvents.AI_PROCESSING_START, {
      scenario: audioData.scenario,
      duration: audioData.duration
    });

    try {
      // 获取场景对应的 AI 配置
      const scenarios = mockData.getAudioScenarios();
      const scenarioConfig = scenarios[audioData.scenario]?.aiConfig;

      // 步骤 1: 语音转写
      await this.processTranscription(audioData);

      // 步骤 2: 翻译（如果需要）
      if (scenarioConfig?.translation) {
        await this.processTranslation();
      }

      // 步骤 3: 摘要生成（如果需要）
      if (scenarioConfig?.summary) {
        await this.processSummarization();
      }

      // 处理完成
      this.isProcessing = false;
      const processingTime = Date.now() - this.processingStartTime;

      this.processingResult.processingTime = processingTime;

      eventBus.emit(SystemEvents.AI_PROCESSING_COMPLETE, {
        result: this.processingResult,
        processingTime
      });

    } catch (error) {
      this.isProcessing = false;
      eventBus.emit(SystemEvents.AI_PROCESSING_ERROR, {
        error: error.message
      });
    }
  }

  /**
   * 处理语音转写
   */
  async processTranscription(audioData) {
    this.processingStage = 'transcription';
    this.processingProgress = 0;

    const aiConfig = mockData.getAIConfig();
    const config = aiConfig?.speech_to_text || { latency_ms: 500 };
    const modeConfig = mockData.getProcessingModes()[this.currentMode] || { speed_multiplier: 1.0 };
    const baseTime = (config.latency_ms || 500) * (modeConfig.speed_multiplier || 1.0);

    // 模拟转写进度
    const steps = 20;
    for (let i = 0; i <= steps; i++) {
      await this.delay(baseTime / steps);
      this.processingProgress = (i / steps) * 40; // 转写占 40% 进度

      eventBus.emit(SystemEvents.AI_PROCESSING_PROGRESS, {
        stage: 'transcription',
        progress: this.processingProgress,
        message: `正在转写... ${Math.round(this.processingProgress)}%`
      });
    }

    // 生成转写结果
    const transcription = mockData.generateTranscription(audioData.scenario);
    this.processingResult = {
      transcription: {
        text: transcription.text,
        confidence: transcription.confidence,
        language: transcription.language,
        duration: transcription.duration,
        wordCount: transcription.wordCount,
        segments: transcription.segments
      }
    };

    eventBus.emit(SystemEvents.AI_TRANSCRIPTION_READY, {
      transcription: this.processingResult.transcription
    });
  }

  /**
   * 处理翻译
   */
  async processTranslation() {
    this.processingStage = 'translation';
    this.processingProgress = 40;

    const aiConfig = mockData.getAIConfig();
    const config = aiConfig?.translation || { latency_ms: 300 };
    const modeConfig = mockData.getProcessingModes()[this.currentMode] || { speed_multiplier: 1.0 };
    const baseTime = (config.latency_ms || 300) * (modeConfig.speed_multiplier || 1.0);

    // 确定翻译语言
    const sourceLang = this.sourceLanguage || this.processingResult.transcription.language;
    const targetLang = this.targetLanguage || 'zh';

    // 模拟翻译进度
    const steps = 15;
    for (let i = 0; i <= steps; i++) {
      await this.delay(baseTime / steps);
      this.processingProgress = 40 + (i / steps) * 30; // 翻译占 30% 进度

      eventBus.emit(SystemEvents.AI_PROCESSING_PROGRESS, {
        stage: 'translation',
        progress: this.processingProgress,
        message: `正在翻译... ${Math.round(this.processingProgress)}%`
      });
    }

    // 生成翻译结果
    const translation = mockData.generateTranslation(
      this.processingResult.transcription.text,
      sourceLang,
      targetLang
    );

    this.processingResult.translation = {
      text: translation.translatedText,
      sourceLang: translation.sourceLang,
      targetLang: translation.targetLang,
      confidence: translation.confidence
    };

    eventBus.emit(SystemEvents.AI_TRANSLATION_READY, {
      translation: this.processingResult.translation
    });
  }

  /**
   * 处理摘要生成
   */
  async processSummarization() {
    this.processingStage = 'summarization';
    this.processingProgress = 70;

    const aiConfig = mockData.getAIConfig();
    const config = aiConfig?.summarization || { latency_ms: 400, style: 'concise' };
    const modeConfig = mockData.getProcessingModes()[this.currentMode] || { speed_multiplier: 1.0 };
    const baseTime = (config.latency_ms || 400) * (modeConfig.speed_multiplier || 1.0);

    // 模拟摘要进度
    const steps = 15;
    for (let i = 0; i <= steps; i++) {
      await this.delay(baseTime / steps);
      this.processingProgress = 70 + (i / steps) * 30; // 摘要占 30% 进度

      eventBus.emit(SystemEvents.AI_PROCESSING_PROGRESS, {
        stage: 'summarization',
        progress: this.processingProgress,
        message: `正在生成摘要... ${Math.round(this.processingProgress)}%`
      });
    }

    // 生成摘要结果
    const style = config.style || 'concise';
    const summary = mockData.generateSummary(
      this.processingResult.transcription.text,
      style
    );

    this.processingResult.summary = {
      text: summary.summary,
      style: summary.style,
      compressionRatio: summary.compressionRatio,
      keywords: summary.keywords,
      highlights: summary.highlights
    };

    eventBus.emit(SystemEvents.AI_SUMMARY_READY, {
      summary: this.processingResult.summary
    });
  }

  /**
   * 获取处理状态
   */
  getProcessingState() {
    return {
      isProcessing: this.isProcessing,
      stage: this.processingStage,
      progress: this.processingProgress,
      mode: this.currentMode
    };
  }

  /**
   * 获取处理结果
   */
  getProcessingResult() {
    return this.processingResult;
  }

  /**
   * 获取可用模式列表
   */
  getAvailableModes() {
    return mockData.getProcessingModes();
  }

  /**
   * 获取当前模式
   */
  getCurrentMode() {
    return this.currentMode;
  }

  /**
   * 设置处理模式
   */
  setMode(mode) {
    const modes = mockData.getProcessingModes();
    if (modes[mode]) {
      this.currentMode = mode;
      eventBus.emit('ai:mode_changed', { mode, config: modes[mode] });
    }
  }

  /**
   * 获取模式详情
   */
  getModeDetails(mode) {
    const modes = mockData.getProcessingModes();
    return modes[mode] || null;
  }

  /**
   * 获取 AI 模型信息
   */
  getModelInfo() {
    const config = mockData.getAIConfig();
    return {
      speechToText: config.speech_to_text,
      translation: config.translation,
      summarization: config.summarization
    };
  }

  /**
   * 获取置信度等级
   */
  getConfidenceLevel(confidence) {
    return mockData.getConfidenceLevel(confidence);
  }

  /**
   * 添加语言到历史
   */
  addLanguageHistory(source, target) {
    this.languageHistory.push({
      source,
      target,
      timestamp: Date.now()
    });
    // 保留最近 10 条
    if (this.languageHistory.length > 10) {
      this.languageHistory.shift();
    }
  }

  /**
   * 取消处理
   */
  cancelProcessing() {
    if (!this.isProcessing) return;

    this.isProcessing = false;
    this.processingStage = null;
    this.processingProgress = 0;

    eventBus.emit('ai:processing_cancelled');
  }

  /**
   * 延迟工具函数
   */
  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * 获取阶段文本
   */
  getStageText() {
    const stages = {
      transcription: '语音转写',
      translation: '翻译处理',
      summarization: '生成摘要'
    };
    return stages[this.processingStage] || '';
  }

  /**
   * 获取预计剩余时间
   */
  getEstimatedRemainingTime() {
    if (!this.isProcessing || !this.processingStartTime) return 0;

    const elapsed = Date.now() - this.processingStartTime;
    const estimatedTotal = elapsed / (this.processingProgress / 100);
    return Math.round(estimatedTotal - elapsed);
  }

  /**
   * 格式化时间
   */
  formatTime(ms) {
    if (ms < 1000) return `${ms}ms`;
    return `${(ms / 1000).toFixed(1)}s`;
  }
}

// 创建全局实例
const aiProcessing = new AIProcessing();
