/**
 * ResultPresentation - 结果展示模块
 * 负责转写文本、翻译对照、摘要卡片的展示与交互
 */
class ResultPresentation {
  constructor() {
    this.currentResult = null;
    this.activeTab = 'transcription'; // transcription, translation, summary
    this.exportHistory = [];
    this.userEdits = [];
  }

  /**
   * 初始化模块
   */
  init() {
    this.bindEvents();
    console.log('ResultPresentation module initialized');
  }

  /**
   * 绑定事件监听
   */
  bindEvents() {
    // 监听 AI 处理完成
    eventBus.on(SystemEvents.AI_PROCESSING_COMPLETE, (data) => {
      this.displayResult(data.result);
    });

    // 监听标签切换
    eventBus.on('result:tab_change', (data) => {
      this.activeTab = data.tab;
    });

    // 监听导出请求
    eventBus.on('result:export_request', (data) => {
      this.exportResult(data.format, data.type);
    });

    // 监听编辑请求
    eventBus.on('result:edit_request', (data) => {
      this.editResult(data.type, data.content);
    });
  }

  /**
   * 显示处理结果
   */
  displayResult(result) {
    this.currentResult = result;
    eventBus.emit('result:display_ready', { result });
  }

  /**
   * 获取当前结果
   */
  getResult() {
    return this.currentResult;
  }

  /**
   * 获取激活的标签
   */
  getActiveTab() {
    return this.activeTab;
  }

  /**
   * 获取转写文本
   */
  getTranscriptionText() {
    return this.currentResult?.transcription?.text || '';
  }

  /**
   * 获取翻译文本
   */
  getTranslationText() {
    return this.currentResult?.translation?.text || '';
  }

  /**
   * 获取摘要文本
   */
  getSummaryText() {
    return this.currentResult?.summary?.text || '';
  }

  /**
   * 获取关键词
   */
  getKeywords() {
    return this.currentResult?.summary?.keywords || [];
  }

  /**
   * 获取高亮内容
   */
  getHighlights() {
    return this.currentResult?.summary?.highlights || [];
  }

  /**
   * 获取转写分段
   */
  getSegments() {
    return this.currentResult?.transcription?.segments || [];
  }

  /**
   * 获取置信度
   */
  getConfidence(type = 'transcription') {
    return this.currentResult?.[type]?.confidence || 0;
  }

  /**
   * 获取置信度等级
   */
  getConfidenceLevel(type = 'transcription') {
    const confidence = this.getConfidence(type);
    return mockData.getConfidenceLevel(confidence);
  }

  /**
   * 编辑结果
   */
  editResult(type, content) {
    if (!this.currentResult) return;

    const edit = {
      type,
      originalContent: this.currentResult[type]?.text,
      newContent: content,
      timestamp: Date.now()
    };

    this.userEdits.push(edit);

    // 更新结果
    if (this.currentResult[type]) {
      this.currentResult[type].text = content;
      this.currentResult[type].userEdited = true;
    }

    eventBus.emit('result:edited', { edit });
  }

  /**
   * 导出结果
   */
  exportResult(format = 'txt', type = 'all') {
    if (!this.currentResult) return null;

    let content = '';
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');

    if (type === 'all' || type === 'transcription') {
      content += '=== 转写文本 ===\n\n';
      content += this.getTranscriptionText();
      content += '\n\n';
    }

    if (type === 'all' || type === 'translation') {
      content += '=== 翻译结果 ===\n\n';
      content += this.getTranslationText();
      content += '\n\n';
    }

    if (type === 'all' || type === 'summary') {
      content += '=== 内容摘要 ===\n\n';
      content += this.getSummaryText();
      content += '\n\n';

      const keywords = this.getKeywords();
      if (keywords.length > 0) {
        content += `关键词：${keywords.join(', ')}\n\n`;
      }
    }

    // 添加元数据
    content += `---\n`;
    content += `导出时间：${new Date().toLocaleString('zh-CN')}\n`;
    content += `录音时长：${this.currentResult.transcription?.duration || 0}秒\n`;
    content += `识别准确率：${(this.getConfidence() * 100).toFixed(1)}%\n`;

    const exportData = {
      content,
      format,
      filename: `ai-earbuds-export-${timestamp}.${format}`,
      timestamp: Date.now()
    };

    this.exportHistory.push(exportData);

    eventBus.emit('result:exported', { exportData });

    return exportData;
  }

  /**
   * 下载文件
   */
  downloadFile(exportData) {
    const blob = new Blob([exportData.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = exportData.filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  /**
   * 复制到剪贴板
   */
  async copyToClipboard(type = 'all') {
    const exportData = this.exportResult('txt', type);
    if (!exportData) return false;

    try {
      await navigator.clipboard.writeText(exportData.content);
      eventBus.emit('result:copied');
      return true;
    } catch (error) {
      eventBus.emit('result:copy_failed', { error });
      return false;
    }
  }

  /**
   * 分享结果
   */
  async shareResult() {
    if (!this.currentResult) return false;

    const exportData = this.exportResult('txt', 'all');

    if (navigator.share) {
      try {
        await navigator.share({
          title: 'AI 耳机转写结果',
          text: exportData.content
        });
        eventBus.emit('result:shared');
        return true;
      } catch (error) {
        if (error.name !== 'AbortError') {
          eventBus.emit('result:share_failed', { error });
        }
        return false;
      }
    } else {
      // 不支持 Web Share API，降级为复制
      return this.copyToClipboard('all');
    }
  }

  /**
   * 获取编辑历史
   */
  getEditHistory() {
    return this.userEdits;
  }

  /**
   * 撤销编辑
   */
  undoEdit() {
    if (this.userEdits.length === 0) return null;

    const lastEdit = this.userEdits.pop();

    if (this.currentResult[lastEdit.type]) {
      this.currentResult[lastEdit.type].text = lastEdit.originalContent;
      this.currentResult[lastEdit.type].userEdited = false;
    }

    eventBus.emit('result:edit_undone', { edit: lastEdit });

    return lastEdit;
  }

  /**
   * 获取结果统计
   */
  getStats() {
    if (!this.currentResult) return null;

    const transcription = this.currentResult.transcription;
    const translation = this.currentResult.translation;
    const summary = this.currentResult.summary;

    return {
      transcription: {
        wordCount: transcription?.wordCount || 0,
        duration: transcription?.duration || 0,
        segments: transcription?.segments?.length || 0
      },
      translation: {
        sourceLang: translation?.sourceLang,
        targetLang: translation?.targetLang,
        wordCount: translation?.text?.split(/\s+/).length || 0
      },
      summary: {
        compressionRatio: summary?.compressionRatio || 0,
        keywordsCount: summary?.keywords?.length || 0,
        highlightsCount: summary?.highlights?.length || 0
      }
    };
  }

  /**
   * 检查是否有编辑
   */
  hasEdits() {
    return this.userEdits.length > 0;
  }

  /**
   * 清除当前结果
   */
  clearResult() {
    this.currentResult = null;
    this.activeTab = 'transcription';
    this.userEdits = [];
    eventBus.emit('result:cleared');
  }

  /**
   * 获取语言标识文本
   */
  getLanguageText(lang) {
    const languages = {
      zh: '中文',
      en: 'English',
      ja: '日本語',
      ko: '한국어',
      fr: 'Français',
      de: 'Deutsch',
      es: 'Español'
    };
    return languages[lang] || lang;
  }

  /**
   * 获取处理时长文本
   */
  getProcessingTimeText() {
    const time = this.currentResult?.processingTime;
    if (!time) return '--';
    if (time < 1000) return `${time}ms`;
    return `${(time / 1000).toFixed(2)}s`;
  }

  /**
   * 获取分享摘要文本
   */
  getShareSummary() {
    if (!this.currentResult) return '';

    const duration = this.currentResult.transcription?.duration || 0;
    const confidence = this.getConfidence() * 100;
    const summary = this.getSummaryText();

    return `AI 耳机转写完成\n` +
           `录音时长：${duration}秒\n` +
           `识别准确率：${confidence.toFixed(1)}%\n` +
           `摘要：${summary.substring(0, 100)}...`;
  }
}

// 创建全局实例
const resultPresentation = new ResultPresentation();
