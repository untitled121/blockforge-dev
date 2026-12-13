# -*- coding: utf-8 -*-
"""
yg_hal.calib_store —— 显式 JSON 标定文件存取工具
========================================================================
核心原则：
  - 仅在调用方显式指定完整/目标路径调用 load() / save() 时才访问文件系统；
  - 严禁隐式猜路径、严禁同时双写两份文件。
"""

from .compat import json


def _normalize_path(path, context="calib_store"):
    if path is None or not str(path).strip():
        raise RuntimeError("[%s] 必须显式指定标定文件路径，严禁隐式默认文件" % context)
    return str(path).strip()


def load_json(path, required_keys=None):
    """显式读取指定路径 JSON 并返回 dict；文件不存在或格式非法时抛出清晰中文异常。"""
    p = _normalize_path(path, "calib_store.load")
    try:
        with open(p, "r") as f:
            data = json.loads(f.read())
    except OSError as e:
        raise RuntimeError("[calib_store] 读取标定文件 %s 失败: %s" % (p, e))
    except Exception as e:
        raise RuntimeError("[calib_store] 解析标定 JSON (%s) 失败: %s" % (p, e))

    if not isinstance(data, dict):
        raise RuntimeError("[calib_store] 标定文件 %s 内容必须为 JSON 对象 (dict)" % p)

    if required_keys:
        missing = [k for k in required_keys if k not in data]
        if missing:
            raise RuntimeError(
                "[calib_store] 标定文件 %s 缺少必要字段: %s" % (p, ", ".join(missing))
            )
    return data


def save_json(path, data, merge=False):
    """显式将 dict 写入指定路径（单写，不写副本）。"""
    p = _normalize_path(path, "calib_store.save")
    if not isinstance(data, dict):
        raise RuntimeError("[calib_store] 保存内容必须为 dict，收到 %r" % (type(data).__name__,))

    payload = {}
    if merge:
        try:
            with open(p, "r") as f:
                old = json.loads(f.read())
            if isinstance(old, dict):
                payload.update(old)
        except Exception:
            pass
    payload.update(data)

    try:
        with open(p, "w") as f:
            f.write(json.dumps(payload))
    except Exception as e:
        raise RuntimeError("[calib_store] 写入标定文件 %s 失败: %s" % (p, e))
    return p


def require_fields(data, fields, context="标定配置"):
    """校验字典中是否包含全部必需字段，否则抛出中文 RuntimeError。"""
    if not isinstance(data, dict):
        raise RuntimeError("[%s] 配置数据尚未加载或类型错误" % context)
    missing = [k for k in fields if k not in data or data[k] is None]
    if missing:
        raise RuntimeError("[%s] 缺少必要配置字段: %s" % (context, ", ".join(missing)))
    return True
