# -*- coding: utf-8 -*-
"""在板端执行的 VFS 诊断与修复（Raw REPL 多行脚本）。"""

# 兼容无 Partition.list() 的固件（如部分 MPY 3.4 定制版）：用 Partition(n).info() 枚举
_BOARD_PART_HELPERS = r"""
def _bf_data_partitions():
    import esp32
    out = []
    seen = set()

    def add_part(p, tag):
        if p is None:
            return
        key = id(p)
        if key in seen:
            return
        seen.add(key)
        try:
            info = p.info()
        except Exception:
            info = None
        out.append((tag, p, info))

    list_fn = getattr(esp32.Partition, "list", None)
    if callable(list_fn):
        try:
            for row in list_fn():
                typ, sub, addr, size, label, enc = row
                if typ != esp32.Partition.TYPE_DATA or size < 256 * 1024:
                    continue
                try:
                    found = esp32.Partition.find(esp32.Partition.TYPE_DATA, label=label)
                    add_part(found[0] if isinstance(found, (list, tuple)) else found, label)
                except Exception:
                    pass
        except Exception:
            pass

    for label in ("vfs", "ffat", "spiffs", "storage", "data", "littlefs", "lfs"):
        try:
            found = esp32.Partition.find(esp32.Partition.TYPE_DATA, label=label)
            add_part(found[0] if isinstance(found, (list, tuple)) else found, label)
        except Exception:
            pass
    try:
        found = esp32.Partition.find(esp32.Partition.TYPE_DATA)
        add_part(found[0] if isinstance(found, (list, tuple)) else found, "data")
    except Exception:
        pass

    TYPE_DATA = esp32.Partition.TYPE_DATA
    for pid in range(32):
        try:
            p = esp32.Partition(pid)
        except Exception:
            continue
        try:
            typ, sub, addr, size, label, enc = p.info()
        except Exception:
            continue
        if typ != TYPE_DATA or size < 256 * 1024:
            continue
        add_part(p, label or ("p" + str(pid)))

    out.sort(key=lambda x: (x[2][3] if x[2] else 0), reverse=True)
    return out
"""

BOARD_DIAG = _BOARD_PART_HELPERS + r"""
import os
lines = []
try:
    import uos
    lines.append("STATVFS " + repr(uos.statvfs("/")))
except Exception as e:
    lines.append("STATVFS_ERR " + repr(e))
try:
    lines.append("LIST " + repr(os.listdir("/")))
except Exception as e:
    lines.append("LIST_ERR " + repr(e))
try:
    lines.append("PARTS " + repr([(t, i) for t, p, i in _bf_data_partitions()]))
except Exception as e:
    lines.append("PARTS_ERR " + repr(e))
try:
    f = open(".__bf_probe", "w")
    f.write("1")
    f.close()
    os.remove(".__bf_probe")
    lines.append("PROBE_OK")
except OSError as e:
    lines.append("PROBE " + repr(e.args))
except Exception as e:
    lines.append("PROBE_ERR " + repr(e))
print("\n".join(lines))
"""

BOARD_REPAIR = _BOARD_PART_HELPERS + r"""
import esp32, vfs
try:
    vfs.umount("/")
except Exception:
    pass
ok = False
for tag, bdev, info in _bf_data_partitions():
    for mk in ("VfsLfs2", "VfsLfs"):
        if not hasattr(vfs, mk):
            continue
        cls = getattr(vfs, mk)
        try:
            cls.mkfs(bdev)
            vfs.mount(cls(bdev), "/")
            sz = info[3] if info else 0
            print("MKFS_OK", tag, mk, sz)
            ok = True
            break
        except Exception as e:
            print("MKFS_TRY", tag, mk, repr(e))
    if ok:
        break
if not ok:
    print("MKFS_FAIL")
"""