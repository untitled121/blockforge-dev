/**
 * AI 服务商预设（OpenAI 兼容接口）
 */
(function (global) {
  'use strict';

  var PROVIDERS = [
    {
      id: 'deepseek',
      name: 'DeepSeek',
      baseUrl: 'https://api.deepseek.com/v1',
      models: [
        { id: 'deepseek-chat', label: 'DeepSeek Chat（推荐）' },
        { id: 'deepseek-reasoner', label: 'DeepSeek Reasoner' }
      ],
      keyHint: '在 platform.deepseek.com 创建 API Key'
    },
    {
      id: 'openai',
      name: 'OpenAI',
      baseUrl: 'https://api.openai.com/v1',
      models: [
        { id: 'gpt-4o-mini', label: 'GPT-4o mini（推荐）' },
        { id: 'gpt-4o', label: 'GPT-4o' },
        { id: 'gpt-4.1-mini', label: 'GPT-4.1 mini' }
      ],
      keyHint: 'platform.openai.com'
    },
    {
      id: 'siliconflow',
      name: '硅基流动',
      baseUrl: 'https://api.siliconflow.cn/v1',
      models: [
        { id: 'deepseek-ai/DeepSeek-V3', label: 'DeepSeek V3' },
        { id: 'Qwen/Qwen2.5-7B-Instruct', label: 'Qwen2.5 7B' }
      ],
      keyHint: 'cloud.siliconflow.cn'
    },
    {
      id: 'moonshot',
      name: 'Moonshot (Kimi)',
      baseUrl: 'https://api.moonshot.cn/v1',
      models: [
        { id: 'moonshot-v1-8k', label: 'moonshot-v1-8k' },
        { id: 'moonshot-v1-32k', label: 'moonshot-v1-32k' },
        { id: 'moonshot-v1-128k', label: 'moonshot-v1-128k' }
      ],
      keyHint: 'platform.moonshot.cn'
    },
    {
      id: 'zhipu',
      name: '智谱 AI',
      baseUrl: 'https://open.bigmodel.cn/api/paas/v4',
      models: [
        { id: 'glm-4-flash', label: 'GLM-4 Flash' },
        { id: 'glm-4-air', label: 'GLM-4 Air' },
        { id: 'glm-4-plus', label: 'GLM-4 Plus' }
      ],
      keyHint: 'open.bigmodel.cn'
    },
    {
      id: 'custom',
      name: '自定义 OpenAI 兼容',
      baseUrl: '',
      models: [],
      keyHint: '填写兼容 /v1/chat/completions 的地址'
    }
  ];

  function byId(id) {
    for (var i = 0; i < PROVIDERS.length; i++) {
      if (PROVIDERS[i].id === id) return PROVIDERS[i];
    }
    return PROVIDERS[0];
  }

  function resolveSettings(settings) {
    settings = settings || {};
    var p = byId(settings.providerId || 'deepseek');
    var baseUrl = settings.baseUrl || p.baseUrl;
    var model = settings.model;
    if (!model && p.models && p.models[0]) model = p.models[0].id;
    return {
      providerId: settings.providerId || p.id,
      baseUrl: baseUrl,
      apiKey: settings.apiKey || '',
      model: model,
      maxTokens: settings.maxTokens,
      temperature: settings.temperature
    };
  }

  global.BF = global.BF || {};
  global.BF.aiProviders = {
    PROVIDERS: PROVIDERS,
    byId: byId,
    resolveSettings: resolveSettings
  };
})(window);