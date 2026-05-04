/**
 * 应用配置常量
 */
const AppConfig = {
  // 应用信息
  APP_NAME: 'AI 智能耳机仿真系统',
  APP_VERSION: '1.0.0',
  APP_DESCRIPTION: '模拟智能耳机与 AI 系统交互的完整闭环',

  // 默认设置
  DEFAULTS: {
    SCENARIO: 'meeting',
    PROCESSING_MODE: 'standard',
    SOURCE_LANGUAGE: 'auto',
    TARGET_LANGUAGE: 'zh',
    NOISE_ENVIRONMENT: 'quiet'
  },

  // 支持的语言
  SUPPORTED_LANGUAGES: {
    auto: '自动检测',
    zh: '中文',
    en: 'English',
    ja: '日本語',
    ko: '한국어',
    fr: 'Français',
    de: 'Deutsch',
    es: 'Español'
  },

  // 场景配置
  SCENARIOS: {
    meeting: {
      name: '会议模式',
      icon: 'meeting',
      description: '实时录音转写并生成会议纪要',
      aiConfig: {
        transcription: true,
        translation: false,
        summary: true
      }
    },
    learning: {
      name: '学习模式',
      icon: 'learn',
      description: 'AI 翻译外语音频内容',
      aiConfig: {
        transcription: true,
        translation: true,
        summary: false
      }
    },
    office: {
      name: '办公模式',
      icon: 'office',
      description: '语音指令控制耳机功能',
      aiConfig: {
        transcription: true,
        translation: false,
        summary: false
      }
    },
    daily: {
      name: '日常模式',
      icon: 'home',
      description: '智能摘要总结长时间录音内容',
      aiConfig: {
        transcription: true,
        translation: false,
        summary: true
      }
    }
  },

  // UI 配置
  UI: {
    ANIMATION_DURATION: 300,
    TOAST_DURATION: 3000,
    WAVEFORM_UPDATE_INTERVAL: 100,
    STATUS_UPDATE_INTERVAL: 5000
  },

  // 性能阈值
  THRESHOLDS: {
    LOW_BATTERY: 20,
    POOR_SIGNAL: -80,
    HIGH_LATENCY: 150,
    HIGH_TEMPERATURE: 45
  },

  // 存储键名
  STORAGE_KEYS: {
    LAST_DEVICE: 'lastConnectedDevice',
    USER_SETTINGS: 'userSettings',
    HISTORY: 'sessionHistory'
  }
};

// 冻结配置对象，防止意外修改
Object.freeze(AppConfig);
Object.freeze(AppConfig.DEFAULTS);
Object.freeze(AppConfig.SUPPORTED_LANGUAGES);
Object.freeze(AppConfig.SCENARIOS);
Object.freeze(AppConfig.UI);
Object.freeze(AppConfig.THRESHOLDS);
Object.freeze(AppConfig.STORAGE_KEYS);
