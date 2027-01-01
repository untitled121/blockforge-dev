(function (global) {
  'use strict';

  var shim = `import sys
import _bf_sim

class SimulationLimit(BaseException):
    pass

def _advance(ms):
    if not _bf_sim.delay(ms):
        raise SimulationLimit()

def _command(name, a=None, b=None, c=None):
    if not _bf_sim.command(name, a, b, c):
        raise SimulationLimit()

def _sleep(seconds):
    _advance(seconds * 1000)

def _sleep_us(us):
    _advance(us / 1000)

def _ticks_ms():
    return int(_bf_sim.now())

def _ticks_us():
    return int(_bf_sim.now() * 1000)

def _ticks_diff(new, old):
    return ((new - old + (1 << 29)) % (1 << 30)) - (1 << 29)

def _ticks_add(ticks, delta):
    return (ticks + delta) % (1 << 30)

class YugegeRobot:
    def init(self, chassis_type='diff', driver_chip=None, i2c_id=None, sda=None, scl=None):
        _command('init', chassis_type)

    def configChassisGeometry(self, wheel_circumference=300, wheel_track=160, chassis_type='diff'):
        if chassis_type not in ('diff', 'mecanum'):
            raise ValueError('尚未支持该仿真底盘：' + str(chassis_type))
        _command('geometry', wheel_track)

    def diffDrive(self, left, right, lock=False):
        _command('drive', left, right, lock)

    def diffStraight(self, speed):
        _command('straight', speed)

    def diffStraightDistance(self, speed, distance, closed=True):
        _command('straightDistance', speed, distance, closed)

    def diffSpin(self, angle, speed, closed=True):
        _command('spin', angle, speed, closed)

    def diffSpinContinuous(self, speed, direction=1):
        _command('spinContinuous', speed, direction)

    def diffStop(self):
        _command('stop')

    def mecanumMove(self, direction, speed, closed=True):
        _command('mecanumMove', direction, speed, closed)

    def mecanumMoveDistance(self, direction, speed, distance, closed=True):
        _command('mecanumDistance', direction, speed, distance)

    def mecanumVectorMove(self, vy, vx, vw):
        _command('mecanumVector', vy, vx, vw)

    def mecanumSpin(self, angle, speed, closed=True):
        _command('mecanumSpin', angle, speed, closed)

    def mecanumSpinContinuous(self, speed, direction=1):
        _command('mecanumSpinContinuous', speed, direction)

    def mecanumAllStop(self):
        _command('mecanumStop')

    def set_preset(self, color):
        _command('preset', color)

    def set_rgb_color(self, r, g, b, brightness=100):
        scale = max(0, min(100, brightness)) / 100
        _command('rgb', r * scale, g * scale, b * scale)

    def emergency_stop(self):
        _command('emergencyStop')

sleep = _sleep
sleep_ms = _advance
sleep_us = _sleep_us
ticks_ms = _ticks_ms
ticks_us = _ticks_us
ticks_diff = _ticks_diff
ticks_add = _ticks_add
sys.modules['time'] = sys.modules[__name__]
sys.modules['utime'] = sys.modules[__name__]
`;

  var files = {
    '/yugege_robot.py': shim,
    '/machine.py': `class Pin:
    OUT = 1

    def __init__(self, number, mode=OUT):
        if number != 48 or mode != self.OUT:
            raise NotImplementedError('仿真仅支持 GPIO48 板载 RGB 输出')
        self.number = number
`,
    '/neopixel.py': `from yugege_robot import _command

class NeoPixel:
    def __init__(self, pin, count):
        if pin.number != 48 or count != 1:
            raise NotImplementedError('仿真仅支持单颗 GPIO48 板载 RGB')
        self.color = (0, 0, 0)

    def __setitem__(self, index, color):
        if index != 0:
            raise IndexError('板载 RGB 只有一个像素')
        self.color = color

    def write(self):
        _command('rgb', *self.color)
`
  };

  // The desktop and web builds use the same isolated worker and bundled VM.
  async function execute(payload, send) {
    var bytes = [];
    var model = createModel(function (pose) { send({ type: 'progress', pose: pose }); });
    var moduleURL;
    var wasmURL;
    var error = '';
    var phase = 'setup';
    var truncated = false;

    function output(chunk) {
      for (var byte of chunk) {
        if (bytes.length < 12000) bytes.push(byte);
        else { truncated = true; break; }
      }
    }

    try {
      moduleURL = URL.createObjectURL(new Blob([payload.runtime.module], { type: 'text/javascript' }));
      var wasm = Uint8Array.from(atob(payload.runtime.wasm), function (char) { return char.charCodeAt(0); });
      wasmURL = URL.createObjectURL(new Blob([wasm], { type: 'application/wasm' }));
      await import(moduleURL);
      var mp = await globalThis.loadMicroPython({ url: wasmURL, linebuffer: false, stdout: output, stderr: output });
      mp.registerJsModule('_bf_sim', { command: model.command, delay: model.delay, now: model.time });
      Object.entries(files).forEach(function (entry) { mp.FS.writeFile(entry[0], entry[1]); });
      mp.runPython('import yugege_robot');
      mp.globals.set('_bf_source', payload.code);
      send({ type: 'running' });
      phase = 'program';
      mp.runPython("exec(compile(_bf_source, 'main.py', 'exec'), {'__name__': '__main__', '__file__': 'main.py'})");
    } catch (err) {
      if (err.type !== 'SimulationLimit') error = String(err.message || err).slice(0, 3000);
    } finally {
      if (moduleURL) URL.revokeObjectURL(moduleURL);
      if (wasmURL) URL.revokeObjectURL(wasmURL);
    }

    send(Object.assign(model.result(), {
      type: 'result',
      phase: phase,
      error: error,
      output: new TextDecoder().decode(new Uint8Array(bytes)),
      truncated: truncated
    }));
  }

  global.BFSimWorker = {
    files: files,
    makeSource: function () {
      return "'use strict';\nconst createModel = " + global.BFSimModel.createModel.toString() +
        ";\nconst files = " + JSON.stringify(files) + ";\nconst execute = " + execute.toString() +
        ";\nself.onmessage = ({data, ports}) => execute(data, ports[0].postMessage.bind(ports[0]));";
    }
  };
})(globalThis);
