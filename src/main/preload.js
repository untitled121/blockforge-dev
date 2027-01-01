/**
 * BlockForge - 安全桥
 * 渲染进程只能调用这里显式暴露的方法，拿不到完整的 Node 能力。
 */
'use strict';

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('bridge', {
  project: {
    save: (content, forceDialog) => ipcRenderer.invoke('project:save', content, forceDialog),
    open: () => ipcRenderer.invoke('project:open')
  },
  packages: {
    list: () => ipcRenderer.invoke('packages:list')
  },
  toolchain: {
    detect: () => ipcRenderer.invoke('toolchain:detect')
  },
  build: {
    run: (payload) => ipcRenderer.invoke('build:run', payload)
  },
  transport: {
    detect: () => ipcRenderer.invoke('transport:detect'),
    upload: (payload) => ipcRenderer.invoke('transport:upload', payload),
    healthCheck: (port) => ipcRenderer.invoke('device:health-check', port),
  },
  firmware: {
    init: (port) => ipcRenderer.invoke('firmware:init', port)
  },
  device: {
    licenseStatus: (port) => ipcRenderer.invoke('device:license-status', port),
    licenseApply: (payload) => ipcRenderer.invoke('device:license-apply', payload)
  },
  serial: {
    list: () => ipcRenderer.invoke('serial:list'),
    open: (path, baud, options) => ipcRenderer.invoke('serial:open', path, baud, options),
    close: () => ipcRenderer.invoke('serial:close'),
    write: (text) => ipcRenderer.invoke('serial:write', text)
  },
  onSerialData: (cb) => {
    ipcRenderer.on('serial:data', (_e, text) => cb(text));
  },
  onBuildLog: (cb) => {
    ipcRenderer.on('build:log', (_e, text) => cb(text));
  },
  onMenuAction: (cb) => {
    ipcRenderer.on('menu:action', (_e, action) => cb(action));
  },
  window: {
    minimize: () => ipcRenderer.send('window:minimize'),
    toggleMaximize: () => ipcRenderer.send('window:toggle-maximize'),
    close: () => ipcRenderer.send('window:close')
  },
  ai: {
    chat: (payload) => ipcRenderer.invoke('ai:chat', payload),
    onChatChunk: (requestId, callback) => {
      const handler = (_event, id, chunk) => { if (id === requestId) callback(chunk); };
      ipcRenderer.on('ai:chat-chunk', handler);
      return () => ipcRenderer.removeListener('ai:chat-chunk', handler);
    },
    cancelChat: (requestId) => ipcRenderer.invoke('ai:cancelChat', requestId),
    appendLog: (line) => ipcRenderer.invoke('ai:appendLog', line),
    readLog: () => ipcRenderer.invoke('ai:readLog')
  }
});
