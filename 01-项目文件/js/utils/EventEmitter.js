/**
 * EventEmitter - 简单的事件总线实现
 * 用于模块间通信和状态管理
 */
class EventEmitter {
  constructor() {
    this.events = new Map();
  }

  /**
   * 订阅事件
   * @param {string} event - 事件名称
   * @param {function} callback - 回调函数
   */
  on(event, callback) {
    if (!this.events.has(event)) {
      this.events.set(event, []);
    }
    this.events.get(event).push(callback);
    return () => this.off(event, callback);
  }

  /**
   * 订阅事件（仅触发一次）
   * @param {string} event - 事件名称
   * @param {function} callback - 回调函数
   */
  once(event, callback) {
    const wrapper = (...args) => {
      this.off(event, wrapper);
      callback(...args);
    };
    this.on(event, wrapper);
    return () => this.off(event, wrapper);
  }

  /**
   * 取消订阅
   * @param {string} event - 事件名称
   * @param {function} callback - 回调函数
   */
  off(event, callback) {
    if (!this.events.has(event)) return;
    const callbacks = this.events.get(event);
    const index = callbacks.indexOf(callback);
    if (index !== -1) {
      callbacks.splice(index, 1);
    }
  }

  /**
   * 触发事件
   * @param {string} event - 事件名称
   * @param {any} data - 事件数据
   */
  emit(event, data) {
    if (!this.events.has(event)) return;
    this.events.get(event).forEach(callback => {
      try {
        callback(data);
      } catch (error) {
        console.error(`Error in event handler for "${event}":`, error);
      }
    });
  }

  /**
   * 移除所有事件监听器
   * @param {string} event - 可选，指定移除哪个事件的所有监听器
   */
  removeAllListeners(event) {
    if (event) {
      this.events.delete(event);
    } else {
      this.events.clear();
    }
  }

  /**
   * 获取事件的监听器数量
   * @param {string} event - 事件名称
   * @returns {number} 监听器数量
   */
  listenerCount(event) {
    if (!this.events.has(event)) return 0;
    return this.events.get(event).length;
  }
}

// 创建全局事件总线实例
const eventBus = new EventEmitter();

// 定义系统事件常量
const SystemEvents = {
  // 设备连接事件
  DEVICE_SCAN_START: 'device:scan_start',
  DEVICE_FOUND: 'device:found',
  DEVICE_CONNECTED: 'device:connected',
  DEVICE_CONNECTION_FAILED: 'device:connection_failed',
  DEVICE_DISCONNECTED: 'device:disconnected',
  DEVICE_STATUS_UPDATE: 'device:status_update',

  // 音频采集事件
  AUDIO_RECORD_START: 'audio:record_start',
  AUDIO_RECORD_PROGRESS: 'audio:record_progress',
  AUDIO_RECORD_PAUSE: 'audio:record_pause',
  AUDIO_RECORD_RESUME: 'audio:record_resume',
  AUDIO_RECORD_STOP: 'audio:record_stop',

  // AI 处理事件
  AI_PROCESSING_START: 'ai:processing_start',
  AI_PROCESSING_PROGRESS: 'ai:processing_progress',
  AI_TRANSCRIPTION_READY: 'ai:transcription_ready',
  AI_TRANSLATION_READY: 'ai:translation_ready',
  AI_SUMMARY_READY: 'ai:summary_ready',
  AI_PROCESSING_COMPLETE: 'ai:processing_complete',
  AI_PROCESSING_ERROR: 'ai:processing_error',

  // 场景事件
  SCENARIO_CHANGE: 'scenario:change',

  // 性能事件
  PERFORMANCE_UPDATE: 'performance:update',
  PERFORMANCE_REPORT_READY: 'performance:report_ready',

  // UI 事件
  NAVIGATION_CHANGE: 'ui:navigation_change',
  MODAL_OPEN: 'ui:modal_open',
  MODAL_CLOSE: 'ui:modal_close',
  NOTIFICATION_SHOW: 'ui:notification_show',

  // 用户操作事件
  USER_ACTION: 'user:action'
};
