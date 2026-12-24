/**
 * 主控激活弹窗（顶栏「激活主控」）
 * 流程：打开 → 自动读 MAC/状态 → 粘贴激活码 → 立即激活 → 徽标变「已激活」
 */
(function (global) {
  'use strict';

  var STORAGE_PREFIX = 'bf.licenseKey.';
  var ctx = null;
  var modalOpen = false;
  var ui = {};

  function macStorageKey(macText) {
    return STORAGE_PREFIX + String(macText || '').replace(/:/g, '').toUpperCase();
  }

  function setBadge(el, activated) {
    if (!el) return;
    el.classList.remove('license-unknown', 'license-off', 'license-on');
    if (activated === true) {
      el.textContent = '已激活';
      el.classList.add('license-on');
    } else if (activated === false) {
      el.textContent = '未激活';
      el.classList.add('license-off');
    } else {
      el.textContent = '检测中…';
      el.classList.add('license-unknown');
    }
  }

  function setInlineMsg(text, kind) {
    if (!ui.msg) return;
    ui.msg.textContent = text || '';
    ui.msg.className = 'license-modal-msg' + (kind ? ' is-' + kind : '');
    ui.msg.hidden = !text;
  }

  function syncApplyButton(activated) {
    if (!ui.btnApply) return;
    var done = activated === true;
    ui.btnApply.disabled = done;
    ui.btnApply.textContent = done ? '已激活' : '立即激活';
    if (ui.input) ui.input.disabled = done;
  }

  function applyUi(data) {
    if (!data) return;
    if (data.macText && ui.mac) {
      ui.mac.textContent = data.macText;
      if (ui.input && !ui.input.value.trim()) {
        try {
          var saved = localStorage.getItem(macStorageKey(data.macText));
          if (saved) ui.input.value = saved;
        } catch (_) { /* noop */ }
      }
    }
    setBadge(ui.badge, data.activated);
    syncApplyButton(data.activated);
    if (ctx && ctx.btnTop && data.activated === true) {
      ctx.btnTop.title = '主控已激活 · ' + (data.macText || '');
    }
  }

  function closeModal() {
    modalOpen = false;
    if (ui.overlay && ui.overlay.parentNode) {
      ui.overlay.parentNode.removeChild(ui.overlay);
    }
    ui = {};
    document.removeEventListener('keydown', onModalKey, true);
  }

  function onModalKey(e) {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      closeModal();
    }
  }

  function buildModal() {
    var overlay = document.createElement('div');
    overlay.className = 'bf-dialog-overlay license-modal-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-labelledby', 'licenseModalTitle');

    overlay.innerHTML =
      '<div class="bf-dialog license-modal">' +
      '  <div class="license-modal-head">' +
      '    <div class="license-modal-icon" aria-hidden="true">SDK</div>' +
      '    <div>' +
      '      <h2 id="licenseModalTitle" class="license-modal-title">主控激活</h2>' +
      '    </div>' +
      '  </div>' +
      '  <div class="license-modal-card">' +
      '    <div class="license-modal-card-row">' +
      '      <span class="muted">设备 MAC</span>' +
      '      <code class="license-modal-mac" id="licenseModalMac">—</code>' +
      '      <button type="button" class="btn-mini" id="btnLicenseCopyMac">复制</button>' +
      '      <span class="license-badge license-off" id="licenseModalBadge">未激活</span>' +
      '    </div>' +
      '    <label class="license-modal-field">' +
      '      <span>主控激活码</span>' +
      '      <textarea id="licenseModalInput" rows="3" spellcheck="false" autocomplete="off" ' +
      '        placeholder="粘贴 MYD1 激活码"></textarea>' +
      '    </label>' +
      '  </div>' +
      '  <p class="license-modal-msg" id="licenseModalMsg" hidden></p>' +
      '  <div class="bf-dialog-actions license-modal-actions">' +
      '    <button type="button" class="bf-dialog-btn" data-act="cancel">关闭</button>' +
      '    <button type="button" class="bf-dialog-btn bf-dialog-primary" data-act="apply">立即激活</button>' +
      '  </div>' +
      '</div>';

    overlay.addEventListener('click', function (e) {
      if (e.target === overlay) closeModal();
    });

    document.body.appendChild(overlay);
    ui.overlay = overlay;
    ui.mac = document.getElementById('licenseModalMac');
    ui.badge = document.getElementById('licenseModalBadge');
    ui.input = document.getElementById('licenseModalInput');
    ui.msg = document.getElementById('licenseModalMsg');
    ui.btnApply = overlay.querySelector('[data-act="apply"]');

    overlay.querySelector('[data-act="cancel"]').addEventListener('click', closeModal);
    ui.btnApply.addEventListener('click', apply);

    document.getElementById('btnLicenseCopyMac').addEventListener('click', function () {
      var t = ui.mac && ui.mac.textContent;
      if (!t || t === '—') {
        setInlineMsg('正在读取 MAC，请稍候', 'busy');
        return;
      }
      navigator.clipboard.writeText(t).then(function () {
        setInlineMsg('MAC 已复制', 'ok');
      }).catch(function () {
        setInlineMsg('复制失败，请手动选择 MAC', 'err');
      });
    });

    document.addEventListener('keydown', onModalKey, true);
    modalOpen = true;
    if (ui.input) setTimeout(function () { ui.input.focus(); }, 80);
  }

  function hasDeviceBridge() {
    return ctx && ctx.bridge && ctx.bridge.device;
  }

  /** 打开弹窗时自动调用：读 MAC + 是否已激活 */
  async function loadDeviceState() {
    if (!ctx || !modalOpen) return;
    if (!hasDeviceBridge()) {
      setInlineMsg('请使用 BlockForge 桌面版进行激活', 'err');
      return;
    }
    var port = ctx.getPort && ctx.getPort();
    if (!port) {
      setBadge(ui.badge, false);
      setInlineMsg('请先在顶栏选择串口（COM）', 'err');
      return;
    }
    setBadge(ui.badge, null);
    setInlineMsg('正在读取设备…', 'busy');
    try {
      var res = await ctx.bridge.device.licenseStatus(port);
      if (res.output && ctx.log) ctx.log(res.output);
      if (!res.module) {
        setBadge(ui.badge, false);
        setInlineMsg(res.error || '无法连接设备', 'err');
        return;
      }
      applyUi(res);
      if (res.activated === true) {
        setInlineMsg('已激活', 'ok');
      } else {
        setInlineMsg('');
      }
    } catch (e) {
      setBadge(ui.badge, false);
      setInlineMsg(e.message, 'err');
    }
  }

  async function apply() {
    if (!ctx) return;
    if (!hasDeviceBridge()) {
      setInlineMsg('请使用 BlockForge 桌面版进行激活', 'err');
      return;
    }
    var port = ctx.getPort && ctx.getPort();
    var key = ui.input ? ui.input.value.replace(/\s+/g, '').trim() : '';
    if (!port) {
      setInlineMsg('请先选择串口', 'err');
      return;
    }
    if (!key) {
      setInlineMsg('请粘贴激活码', 'err');
      if (ui.input) ui.input.focus();
      return;
    }
    if (!/^MYD1\./i.test(key)) {
      setInlineMsg('激活码格式无效', 'err');
      if (ui.input) ui.input.focus();
      return;
    }
    if (ui.btnApply) ui.btnApply.disabled = true;
    setBadge(ui.badge, null);
    setInlineMsg('正在激活…', 'busy');
    if (ctx.setStatus) ctx.setStatus('正在激活主控…', 'is-busy');
    try {
      var res = await ctx.bridge.device.licenseApply({ port: port, licenseKey: key });
      if (res.output && ctx.log) ctx.log(res.output);
      applyUi(res);
      if (res.ok && res.activated === true) {
        try {
          if (res.macText) localStorage.setItem(macStorageKey(res.macText), key);
        } catch (_) { /* noop */ }
        setInlineMsg('激活成功', 'ok');
        if (ctx.setStatus) ctx.setStatus('主控已激活', 'is-ok');
      } else {
        syncApplyButton(false);
        if (ui.btnApply) ui.btnApply.disabled = false;
        setInlineMsg(res.error || '激活失败，请核对 MAC 与激活码', 'err');
        if (ctx.setStatus) ctx.setStatus('激活失败', 'is-err');
      }
    } catch (e) {
      syncApplyButton(false);
      if (ui.btnApply) ui.btnApply.disabled = false;
      setBadge(ui.badge, false);
      setInlineMsg(e.message, 'err');
    }
  }

  function openModal() {
    if (ctx && ctx.isMpy && !ctx.isMpy()) {
      if (ctx.setStatus) ctx.setStatus('当前板卡无需主控激活', 'is-ok');
      if (ctx.alert) ctx.alert('当前板卡类型不需要主控激活。');
      return;
    }
    if (modalOpen) return;
    try {
      buildModal();
    } catch (e) {
      if (ctx && ctx.setStatus) ctx.setStatus(e.message, 'is-err');
      if (ctx.alert) ctx.alert('无法打开激活窗口：' + e.message);
      closeModal();
      return;
    }
    loadDeviceState();
  }

  function init(options) {
    ctx = options || {};
    global.BFLicense = { openModal: openModal };
  }

  global.BFLicenseInit = init;
})(window);