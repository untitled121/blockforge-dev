# -*- coding: utf-8 -*-
"""
yg_hal.debug_log —— yugege v2.0 全局无侵入动作调试日志开关
==============================================================
设计铁律：
  1. 默认关闭（_ENABLED = False）：未开启或连续重复状态时零字符串拼接、零打印；
  2. 离散/闭环/校准动作（log_action）：必须在动作彻底结束并完成刹车/收尾后再调用；
  3. 高频单步/寻迹循环（log_edge）：按 tag 缓存上一次 state_key，仅状态切换时打印 1 次；
  4. 纯 MicroPython 零外部依赖，关闭时自动清空边沿缓存释放内存。
"""

_ENABLED = False
_EDGE_CACHE = {}
_MISSING = object()


def set_debug(enabled):
    """开启或关闭全局动作调试打印；关闭时立即清空状态边沿缓存。"""
    global _ENABLED
    _ENABLED = bool(enabled)
    if not _ENABLED:
        _EDGE_CACHE.clear()
    return _ENABLED


def is_debug():
    """查询当前全局动作调试打印开关状态。"""
    return _ENABLED


def log_action(tag, action, detail=""):
    """在离散/闭环/校准动作彻底结束并停机后打印单行摘要。"""
    if not _ENABLED:
        return False
    _EDGE_CACHE[tag] = str(action)
    if callable(detail):
        detail = detail()
    if detail:
        print("[DBG] %s.%s -> %s" % (tag, action, detail))
    else:
        print("[DBG] %s.%s" % (tag, action))
    return True


def log_edge(tag, state_key, detail=""):
    """
    高频单步/寻迹边沿去重日志：
      仅当同一 tag 的 state_key 发生切换时打印一次；
      连续相同状态或未开启调试时直接返回，不做任何字符串拼接。
    """
    if not _ENABLED:
        if _EDGE_CACHE:
            _EDGE_CACHE.clear()
        return False
    prev = _EDGE_CACHE.get(tag, _MISSING)
    if prev == state_key:
        return False
    _EDGE_CACHE[tag] = state_key
    act = state_key[0] if isinstance(state_key, tuple) and state_key else state_key
    if callable(detail):
        detail = detail()
    if detail:
        print("[DBG] %s.%s -> %s" % (tag, act, detail))
    else:
        print("[DBG] %s.%s" % (tag, act))
    return True
