'use strict';

const fs = require('fs');
const path = require('path');
const { firmwareRoot } = require('./firmware-tools');

const DEFAULT_CFG = {
  module: 'mydemo',
  moduleCandidates: ['mydemo'],
  methods: {
    apply: 'license_apply',
    activated: 'activated',
    mac: 'mac',
    version: 'version'
  }
};

function readConfig() {
  const p = path.join(firmwareRoot(), 'license-api.json');
  try {
    if (fs.existsSync(p)) {
      const raw = JSON.parse(fs.readFileSync(p, 'utf8'));
      return {
        module: raw.module || DEFAULT_CFG.module,
        moduleCandidates: raw.moduleCandidates || [raw.module || DEFAULT_CFG.module],
        methods: { ...DEFAULT_CFG.methods, ...(raw.methods || {}) }
      };
    }
  } catch (_) { /* use default */ }
  return DEFAULT_CFG;
}

function buildStatusScript(cfg) {
  const modName = cfg.module || (cfg.moduleCandidates && cfg.moduleCandidates[0]) || 'mydemo';
  const m = cfg.methods;
  return `# BlockForge license status (${modName})
import sys
import ${modName} as lic
methods = ${JSON.stringify(m)}
mac_fn = getattr(lic, methods.get("mac", "mac"), None)
act_fn = getattr(lic, methods.get("activated", "activated"), None)
ver_fn = getattr(lic, methods.get("version", "version"), None)
mac = mac_fn() if callable(mac_fn) else None
if isinstance(mac, (bytes, bytearray)):
    mac = tuple(mac)
elif isinstance(mac, str) and ":" not in mac and len(mac) == 12:
    mac = tuple(int(mac[i:i+2], 16) for i in range(0, 12, 2))
activated = act_fn() if callable(act_fn) else False
ver = ver_fn() if callable(ver_fn) else None
try:
    import esp
    esp.sync()
except Exception:
    pass
print("BF_LIC_MODULE", ${JSON.stringify(modName)})
print("BF_LIC_MAC", repr(mac))
print("BF_LIC_ACTIVATED", repr(bool(activated)))
print("BF_LIC_VERSION", repr(ver))
`;
}

function buildApplyScript(cfg, licenseKey) {
  const keyLit = JSON.stringify(String(licenseKey || '').trim());
  const modName = cfg.module || (cfg.moduleCandidates && cfg.moduleCandidates[0]) || 'mydemo';
  const applyName = cfg.methods.apply || 'license_apply';
  const actName = cfg.methods.activated || 'activated';
  return `# BlockForge license apply — 与 Thonny 一致: mydemo.license_apply("MYD1....")
import sys
import ${modName} as lic
key = ${keyLit}
if not key:
    print("BF_LIC_FAIL", "empty_key")
    sys.exit(1)
try:
    ret = lic.${applyName}(key)
    print("BF_LIC_APPLY_RET", repr(ret))
except Exception as e:
    print("BF_LIC_FAIL", repr(e))
    sys.exit(1)
try:
    import esp
    esp.sync()
except Exception:
    pass
import time
time.sleep(1.5)
activated = None
act_fn = getattr(lic, ${JSON.stringify(actName)}, None)
if callable(act_fn):
    try:
        activated = act_fn()
    except Exception as ae:
        print("BF_LIC_ACTIVATED_ERR", repr(ae))
if activated is None and ret is not None:
    activated = bool(ret)
if activated is None and ret is not False:
    activated = True
print("BF_LIC_OK", ${JSON.stringify(modName)})
print("BF_LIC_ACTIVATED", repr(activated is True))
if activated is not True:
    print("BF_LIC_FAIL", "not_activated_after_apply")
    sys.exit(1)
`;
}

function parseActivatedToken(raw) {
  const v = String(raw || '').trim();
  if (v === 'True' || v === 'true' || v === '1') return true;
  if (v === 'False' || v === 'false' || v === '0') return false;
  try {
    const j = JSON.parse(v.replace(/'/g, '"'));
    if (j === true || j === 1) return true;
    if (j === false || j === 0) return false;
  } catch (_) { /* noop */ }
  return null;
}

function parseDeviceOutput(text) {
  const lines = String(text || '').split(/\r?\n/);
  const out = { raw: text, module: null, mac: null, macText: '', activated: null, version: null, ok: false, error: null };

  for (const line of lines) {
    if (line.startsWith('BF_LIC_MODULE ')) out.module = line.slice(14).trim();
    if (line.startsWith('BF_LIC_MAC ')) {
      const part = line.slice('BF_LIC_MAC '.length).trim();
      const tup = part.match(/^\(([\d,\s]+)\)$/);
      if (tup) {
        out.mac = tup[1].split(',').map((s) => parseInt(s.trim(), 10));
      } else {
        try {
          out.mac = JSON.parse(part.replace(/'/g, '"'));
        } catch (_) {
          out.macText = part.replace(/^['"]|['"]$/g, '');
        }
      }
    }
    if (line.startsWith('BF_LIC_ACTIVATED ')) {
      const tok = parseActivatedToken(line.slice('BF_LIC_ACTIVATED '.length));
      if (tok !== null) out.activated = tok;
    }
    if (line.startsWith('BF_LIC_VERSION ')) {
      try {
        out.version = JSON.parse(line.slice('BF_LIC_VERSION '.length).replace(/'/g, '"'));
      } catch (_) { /* noop */ }
    }
    if (line.startsWith('BF_LIC_OK ')) out.ok = true;
    if (line.startsWith('BF_LIC_APPLY_RET ')) {
      const part = line.slice('BF_LIC_APPLY_RET '.length).trim();
      if (part === 'True') out.applyRet = true;
      else if (part === 'False') out.applyRet = false;
    }
    if (line.startsWith('BF_LIC_FAIL ')) out.error = line.slice('BF_LIC_FAIL '.length).trim();
  }

  if (Array.isArray(out.mac)) {
    out.macText = out.mac.map((b) => ('0' + (b & 0xff).toString(16)).slice(-2)).join(':').toUpperCase();
  } else if (!out.macText && typeof out.mac === 'string') {
    out.macText = out.mac;
  }
  if (!out.macText && typeof out.mac === 'string' && out.mac.includes(':')) {
    out.macText = out.mac.toUpperCase();
  }
  if (/MYD1\.[0-9A-Fa-f]{12}\./i.test(out.raw) && !out.macText) {
    const mk = out.raw.match(/MYD1\.([0-9A-Fa-f]{12})\./i);
    if (mk) {
      const h = mk[1].toUpperCase();
      out.macText = h.match(/.{2}/g).join(':');
    }
  }
  if (/14:C1:9F/i.test(out.raw) && !out.macText) {
    const m = out.raw.match(/MAC:\s*([0-9a-f:]{11,17})/i);
    if (m) out.macText = m[1].toUpperCase();
  }
  return out;
}

module.exports = {
  readConfig,
  buildStatusScript,
  buildApplyScript,
  parseDeviceOutput
};