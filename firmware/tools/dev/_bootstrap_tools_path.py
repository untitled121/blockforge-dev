"""把 firmware/tools 加入 sys.path，供 dev/ 下脚本导入 pyboard_repl 等。"""
import sys
from pathlib import Path

_TOOLS = Path(__file__).resolve().parent.parent
p = str(_TOOLS)
if p not in sys.path:
    sys.path.insert(0, p)