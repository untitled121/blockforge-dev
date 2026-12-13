# -*- coding: utf-8 -*-
"""
yg_base.rtos —— 显式初始化的多任务 / 互斥锁 / 信号量 / 队列 / 通用软定时器管理器
===============================================================================
说明：
- 仅用于用户层多线程/消息队列/通用软定时（严禁用于 PID 闭环定时器）；
- 所有接口调用前必须先显式 init()，防止重复会话残留旧线程与旧定时器（通过 gen 代数令牌隔离）。
"""

import _thread
from yg_hal.compat import sleep_ms


class _CountingSemaphore(object):
    """基于互斥锁的可移植计数信号量。"""

    def __init__(self, initial=0, max_count=10):
        self._count = int(initial)
        self._max = int(max_count)
        self._lock = _thread.allocate_lock()

    def give(self):
        self._lock.acquire()
        try:
            if self._count < self._max:
                self._count += 1
                return True
            return False
        finally:
            self._lock.release()

    def take(self, timeout_ms=-1):
        elapsed = 0
        while True:
            self._lock.acquire()
            try:
                if self._count > 0:
                    self._count -= 1
                    return True
            finally:
                self._lock.release()

            if timeout_ms == 0:
                return False
            if timeout_ms > 0 and elapsed >= timeout_ms:
                return False
            sleep_ms(2)
            elapsed += 2


class _ThreadQueue(object):
    """线程安全 FIFO 消息队列。"""

    def __init__(self, maxsize=32):
        self._maxsize = max(1, int(maxsize))
        self._buf = []
        self._lock = _thread.allocate_lock()

    def send(self, item, timeout_ms=-1):
        elapsed = 0
        while True:
            self._lock.acquire()
            try:
                if len(self._buf) < self._maxsize:
                    self._buf.append(item)
                    return True
            finally:
                self._lock.release()
            if timeout_ms == 0:
                return False
            if timeout_ms > 0 and elapsed >= timeout_ms:
                return False
            sleep_ms(2)
            elapsed += 2

    def receive(self, timeout_ms=-1):
        elapsed = 0
        while True:
            self._lock.acquire()
            try:
                if len(self._buf) > 0:
                    return True, self._buf.pop(0)
            finally:
                self._lock.release()
            if timeout_ms == 0:
                return False, None
            if timeout_ms > 0 and elapsed >= timeout_ms:
                return False, None
            sleep_ms(2)
            elapsed += 2


class _SoftTimer(object):
    """软定时器实体（支持单次/周期与代数令牌自动失效）。"""

    def __init__(self, tid, period_ms, auto_reload, callback, gen):
        self.tid = tid
        self.period_ms = max(5, int(period_ms))
        self.auto_reload = bool(auto_reload)
        self.callback = callback
        self.gen = gen
        self.active = False


class RtosManager(object):
    """多任务与线程间同步管理器（完全独立于底盘，支持多实例）。"""

    def __init__(self, name="default"):
        self.name = str(name or "default")
        self._inited = False
        self._alive = False
        self._gen = 0
        self._next_id = 1
        self._tasks = []
        self._mutexes = {}
        self._sems = {}
        self._queues = {}
        self._timers = {}

    def _require_inited(self, action="调用 RTOS 接口"):
        if not self._inited or not self._alive:
            raise RuntimeError(
                "[RtosManager:%s] 尚未初始化 (%s 失败)，请先调用 init()"
                % (self.name, action)
            )

    def init(self, default_stack_size=8192):
        """显式初始化 RTOS 会话，并递增代数令牌使旧任务/定时器自动退出。"""
        self.deinit()
        self._gen += 1
        self._next_id = 1
        self._tasks = []
        self._mutexes = {}
        self._sems = {}
        self._queues = {}
        self._timers = {}
        self.default_stack_size = int(default_stack_size)
        self._alive = True
        self._inited = True
        return True

    def _alloc_id(self):
        i = self._next_id
        self._next_id += 1
        return i

    def task_start(self, func, stack_size=None, args=()):
        """启动并发后台任务（自动注入异常保护，并记录句柄）。"""
        self._require_inited("创建任务")
        sz = self.default_stack_size if stack_size is None else int(stack_size)
        gen = self._gen

        def _entry():
            if not self._alive or self._gen != gen:
                return
            try:
                func(*args)
            except SystemExit:
                pass
            except Exception as e:
                print("[RtosManager:%s] 任务异常: %s" % (self.name, e))

        try:
            _thread.stack_size(max(4096, sz))
        except Exception:
            pass
        tid = _thread.start_new_thread(_entry, ())
        self._tasks.append(tid)
        return tid

    def mutex_create(self):
        self._require_inited("创建互斥锁")
        mid = self._alloc_id()
        self._mutexes[mid] = _thread.allocate_lock()
        return mid

    def mutex_take(self, mid, timeout_ms=-1):
        self._require_inited("获取互斥锁")
        lk = self._mutexes.get(mid)
        if lk is None:
            raise KeyError("[RtosManager:%s] 互斥锁 ID 不存在: %s" % (self.name, mid))
        if timeout_ms < 0:
            lk.acquire()
            return True
        if timeout_ms == 0:
            return lk.acquire(0)
        elapsed = 0
        while elapsed < timeout_ms:
            if lk.acquire(0):
                return True
            sleep_ms(2)
            elapsed += 2
        return False

    def mutex_give(self, mid):
        self._require_inited("释放互斥锁")
        lk = self._mutexes.get(mid)
        if lk is None:
            raise KeyError("[RtosManager:%s] 互斥锁 ID 不存在: %s" % (self.name, mid))
        try:
            lk.release()
        except Exception:
            pass

    def sem_create(self, max_count=10, init_count=0):
        self._require_inited("创建信号量")
        sid = self._alloc_id()
        self._sems[sid] = _CountingSemaphore(initial=init_count, max_count=max_count)
        return sid

    def sem_give(self, sid):
        self._require_inited("释放信号量")
        sem = self._sems.get(sid)
        if sem is None:
            raise KeyError("[RtosManager:%s] 信号量 ID 不存在: %s" % (self.name, sid))
        return sem.give()

    def sem_take(self, sid, timeout_ms=-1):
        self._require_inited("获取信号量")
        sem = self._sems.get(sid)
        if sem is None:
            raise KeyError("[RtosManager:%s] 信号量 ID 不存在: %s" % (self.name, sid))
        return sem.take(timeout_ms=timeout_ms)

    def queue_create(self, maxsize=32):
        self._require_inited("创建队列")
        qid = self._alloc_id()
        self._queues[qid] = _ThreadQueue(maxsize=maxsize)
        return qid

    def queue_send(self, qid, item, timeout_ms=-1):
        self._require_inited("发送队列消息")
        q = self._queues.get(qid)
        if q is None:
            raise KeyError("[RtosManager:%s] 队列 ID 不存在: %s" % (self.name, qid))
        return q.send(item, timeout_ms=timeout_ms)

    def queue_receive(self, qid, timeout_ms=-1):
        self._require_inited("接收队列消息")
        q = self._queues.get(qid)
        if q is None:
            raise KeyError("[RtosManager:%s] 队列 ID 不存在: %s" % (self.name, qid))
        return q.receive(timeout_ms=timeout_ms)

    def timer_create(self, period_ms, auto_reload, callback):
        self._require_inited("创建软定时器")
        tid = self._alloc_id()
        self._timers[tid] = _SoftTimer(tid, period_ms, auto_reload, callback, self._gen)
        return tid

    def _timer_loop(self, timer_obj):
        gen = timer_obj.gen
        while timer_obj.active and self._alive and self._gen == gen:
            step = 10
            waited = 0
            while waited < timer_obj.period_ms:
                if not timer_obj.active or not self._alive or self._gen != gen:
                    return
                s = min(step, timer_obj.period_ms - waited)
                sleep_ms(s)
                waited += s
            if not timer_obj.active or not self._alive or self._gen != gen:
                break
            try:
                timer_obj.callback()
            except Exception as e:
                print("[RtosManager:%s] 定时器#%d 回调异常: %s" % (self.name, timer_obj.tid, e))
            if not timer_obj.auto_reload:
                timer_obj.active = False
                break

    def timer_control(self, tid, cmd):
        """cmd: 'start' / 'stop' / 'reset' / 'delete'。"""
        self._require_inited("控制软定时器")
        t = self._timers.get(tid)
        if t is None:
            return False
        c = str(cmd).strip().lower()
        if c in ("start", "reset"):
            if not t.active:
                t.active = True
                try:
                    _thread.stack_size(6144)
                except Exception:
                    pass
                _thread.start_new_thread(self._timer_loop, (t,))
            return True
        if c == "stop":
            t.active = False
            return True
        if c == "delete":
            t.active = False
            self._timers.pop(tid, None)
            return True
        raise ValueError("[RtosManager:%s] 未知定时器命令: %s" % (self.name, cmd))

    def deinit(self):
        self._alive = False
        self._gen += 1
        for t in self._timers.values():
            t.active = False
        self._timers.clear()
        self._queues.clear()
        self._sems.clear()
        self._mutexes.clear()
        self._tasks = []
        self._inited = False
