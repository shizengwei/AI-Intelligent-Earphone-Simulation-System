/**
 * PerformanceReport - 性能报告模块
 * 负责生成和展示性能分析报告
 */
class PerformanceReport {
  constructor() {
    this.sessionData = {
      startTime: null,
      endTime: null,
      connectionMetrics: [],
      audioMetrics: [],
      aiMetrics: [],
      userActions: []
    };
    this.reports = [];
    this.currentReport = null;
  }

  /**
   * 初始化模块
   */
  init() {
    this.bindEvents();
    this.startSession();
    console.log('PerformanceReport module initialized');
  }

  /**
   * 绑定事件监听
   */
  bindEvents() {
    // 监听各类性能事件
    eventBus.on(SystemEvents.DEVICE_CONNECTED, () => {
      this.trackConnectionEvent('connected');
    });

    eventBus.on(SystemEvents.AUDIO_RECORD_START, (data) => {
      this.trackAudioEvent('recording_start', data);
    });

    eventBus.on(SystemEvents.AUDIO_RECORD_STOP, (data) => {
      this.trackAudioEvent('recording_stop', data);
    });

    eventBus.on(SystemEvents.AI_PROCESSING_START, () => {
      this.trackAIEvent('processing_start');
    });

    eventBus.on(SystemEvents.AI_PROCESSING_COMPLETE, (data) => {
      this.trackAIEvent('processing_complete', data);
    });

    // 监听报告生成请求
    eventBus.on('performance:generate_report', () => {
      this.generateReport();
    });
  }

  /**
   * 开始新会话
   */
  startSession() {
    this.sessionData = {
      startTime: Date.now(),
      endTime: null,
      connectionMetrics: [],
      audioMetrics: [],
      aiMetrics: [],
      userActions: []
    };
  }

  /**
   * 结束会话
   */
  endSession() {
    this.sessionData.endTime = Date.now();
  }

  /**
   * 追踪连接事件
   */
  trackConnectionEvent(event, data = {}) {
    this.sessionData.connectionMetrics.push({
      event,
      timestamp: Date.now(),
      ...data
    });
  }

  /**
   * 追踪音频事件
   */
  trackAudioEvent(event, data = {}) {
    this.sessionData.audioMetrics.push({
      event,
      timestamp: Date.now(),
      ...data
    });
  }

  /**
   * 追踪 AI 事件
   */
  trackAIEvent(event, data = {}) {
    this.sessionData.aiMetrics.push({
      event,
      timestamp: Date.now(),
      ...data
    });
  }

  /**
   * 追踪用户操作
   */
  trackUserAction(action, details = {}) {
    this.sessionData.userActions.push({
      action,
      timestamp: Date.now(),
      ...details
    });

    eventBus.emit(SystemEvents.PERFORMANCE_UPDATE, {
      type: 'user_action',
      action,
      count: this.sessionData.userActions.length
    });
  }

  /**
   * 生成性能报告
   */
  generateReport() {
    const sessionDuration = (this.sessionData.endTime || Date.now()) - this.sessionData.startTime;

    // 计算连接性能
    const connectionMetrics = this.calculateConnectionMetrics();

    // 计算音频性能
    const audioMetrics = this.calculateAudioMetrics();

    // 计算 AI 性能
    const aiMetrics = this.calculateAIMetrics();

    // 生成整体评分
    const overallScore = this.calculateOverallScore(connectionMetrics, audioMetrics, aiMetrics);

    this.currentReport = {
      sessionId: this.generateSessionId(),
      timestamp: new Date().toISOString(),
      sessionDuration,
      connection: connectionMetrics,
      audio: audioMetrics,
      ai: aiMetrics,
      overall: overallScore,
      recommendations: this.generateRecommendations(connectionMetrics, audioMetrics, aiMetrics)
    };

    this.reports.push(this.currentReport);

    eventBus.emit(SystemEvents.PERFORMANCE_REPORT_READY, {
      report: this.currentReport
    });

    return this.currentReport;
  }

  /**
   * 计算连接性能指标
   */
  calculateConnectionMetrics() {
    const connects = this.sessionData.connectionMetrics.filter(m => m.event === 'connected');
    const disconnects = this.sessionData.connectionMetrics.filter(m => m.event === 'disconnected');

    return {
      totalConnections: connects.length,
      totalDisconnections: disconnects.length,
      successRate: connects.length > 0 ? 0.95 : 0, // 模拟成功率
      avgConnectTime: 1500, // 模拟平均连接时间
      stability: 0.98 // 模拟稳定性
    };
  }

  /**
   * 计算音频性能指标
   */
  calculateAudioMetrics() {
    const recordings = this.sessionData.audioMetrics.filter(m => m.event === 'recording_stop');

    if (recordings.length === 0) {
      return {
        totalRecordings: 0,
        totalDuration: 0,
        avgDuration: 0,
        avgClarityScore: 0
      };
    }

    const totalDuration = recordings.reduce((acc, r) => acc + (r.audioData?.duration || 0), 0);
    const avgDuration = totalDuration / recordings.length;

    return {
      totalRecordings: recordings.length,
      totalDuration,
      avgDuration: Math.round(avgDuration),
      avgClarityScore: 85 + Math.random() * 10 // 模拟清晰度评分
    };
  }

  /**
   * 计算 AI 性能指标
   */
  calculateAIMetrics() {
    const completions = this.sessionData.aiMetrics.filter(m => m.event === 'processing_complete');

    if (completions.length === 0) {
      return {
        totalProcessings: 0,
        avgProcessingTime: 0,
        avgAccuracy: 0
      };
    }

    const totalProcessingTime = completions.reduce((acc, c) => {
      return acc + (c.processingTime || 0);
    }, 0);

    const avgProcessingTime = totalProcessingTime / completions.length;

    return {
      totalProcessings: completions.length,
      avgProcessingTime: Math.round(avgProcessingTime),
      avgAccuracy: 0.92 + Math.random() * 0.06 // 模拟准确率 92%-98%
    };
  }

  /**
   * 计算整体评分
   */
  calculateOverallScore(connection, audio, ai) {
    const connectionScore = connection.successRate * 100 * 0.2;
    const audioScore = audio.avgClarityScore * 0.3;
    const aiScore = ai.avgAccuracy * 100 * 0.5;

    const totalScore = Math.round(connectionScore + audioScore + aiScore);

    return {
      score: totalScore,
      level: this.getScoreLevel(totalScore),
      breakdown: {
        connection: Math.round(connectionScore),
        audio: Math.round(audioScore),
        ai: Math.round(aiScore)
      }
    };
  }

  /**
   * 获取评分等级
   */
  getScoreLevel(score) {
    if (score >= 90) return 'excellent';
    if (score >= 80) return 'good';
    if (score >= 70) return 'fair';
    return 'poor';
  }

  /**
   * 生成优化建议
   */
  generateRecommendations(connection, audio, ai) {
    const recommendations = [];

    // 基于连接性能的建议
    if (connection.successRate < 0.9) {
      recommendations.push({
        type: 'connection',
        priority: 'high',
        title: '改善连接稳定性',
        description: '检测到连接成功率较低，建议靠近设备或减少干扰',
        action: 'device:reconnect_request'
      });
    }

    // 基于音频质量的建议
    if (audio.avgClarityScore < 80) {
      recommendations.push({
        type: 'audio',
        priority: 'medium',
        title: '优化录音环境',
        description: '建议在更安静的环境下使用，以获得更好的识别效果',
        action: null
      });
    }

    // 基于 AI 准确率的建议
    if (ai.avgAccuracy < 0.95) {
      recommendations.push({
        type: 'ai',
        priority: 'low',
        title: '尝试高精度模式',
        description: '切换到高精度模式可以提升识别准确率',
        action: 'ai:mode_change'
      });
    }

    // 通用建议
    if (recommendations.length === 0) {
      recommendations.push({
        type: 'general',
        priority: 'low',
        title: '系统表现优秀',
        description: '所有指标均在正常范围内，继续保持！',
        action: null
      });
    }

    return recommendations;
  }

  /**
   * 生成会话 ID
   */
  generateSessionId() {
    return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * 获取当前报告
   */
  getReport() {
    return this.currentReport;
  }

  /**
   * 获取历史报告
   */
  getHistory() {
    return this.reports;
  }

  /**
   * 获取会话时长
   */
  getSessionDuration() {
    const end = this.sessionData.endTime || Date.now();
    return end - this.sessionData.startTime;
  }

  /**
   * 格式化会话时长
   */
  formatSessionDuration() {
    const duration = this.getSessionDuration();
    const minutes = Math.floor(duration / 60000);
    const seconds = Math.floor((duration % 60000) / 1000);
    return `${minutes}分${seconds}秒`;
  }

  /**
   * 获取用户操作次数
   */
  getUserActionCount() {
    return this.sessionData.userActions.length;
  }

  /**
   * 导出报告为 JSON
   */
  exportReportJSON() {
    if (!this.currentReport) return null;

    return JSON.stringify(this.currentReport, null, 2);
  }

  /**
   * 下载报告
   */
  downloadReport() {
    const json = this.exportReportJSON();
    if (!json) return;

    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `performance-report-${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  /**
   * 清除报告
   */
  clearReports() {
    this.reports = [];
    this.currentReport = null;
    eventBus.emit('performance:reports_cleared');
  }

  /**
   * 获取评分等级颜色
   */
  getScoreColor(level) {
    const colors = {
      excellent: '#34D399',
      good: '#60A5FA',
      fair: '#FBBF24',
      poor: '#F87171'
    };
    return colors[level] || '#9CA3AF';
  }

  /**
   * 获取评分等级文本
   */
  getScoreLevelText(level) {
    const texts = {
      excellent: '优秀',
      good: '良好',
      fair: '一般',
      poor: '较差'
    };
    return texts[level] || '未知';
  }

  /**
   * 获取优先级颜色
   */
  getPriorityColor(priority) {
    const colors = {
      high: '#EF4444',
      medium: '#F59E0B',
      low: '#6B7280'
    };
    return colors[priority] || '#9CA3AF';
  }

  /**
   * 获取优先级文本
   */
  getPriorityText(priority) {
    const texts = {
      high: '高',
      medium: '中',
      low: '低'
    };
    return texts[priority] || '未知';
  }
}

// 创建全局实例
const performanceReport = new PerformanceReport();
