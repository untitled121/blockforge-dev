(function (global) {
  'use strict';

  var BF = global.BF;
  var sample = [
    'from yugege_robot import YugegeRobot',
    'import time',
    '',
    'robot = YugegeRobot()',
    'robot.diffStraight(50)',
    'time.sleep_ms(1000)',
    'robot.diffSpin(90, 30, True)',
    'robot.diffStop()',
    "print('已停止')"
  ].join('\n');
  var initial = { x: 0, y: 0, heading: 0, time: 0, left: 0, right: 0 };
  var names = {
    init: 'init', geometry: 'configChassisGeometry', drive: 'diffDrive', straight: 'diffStraight',
    straightDistance: 'diffStraightDistance', spin: 'diffSpin', spinContinuous: 'diffSpinContinuous',
    stop: 'diffStop', mecanumStop: 'mecanumAllStop', emergencyStop: 'emergency_stop',
    mecanumMove: 'mecanumMove', mecanumDistance: 'mecanumMoveDistance', mecanumVector: 'mecanumVectorMove',
    mecanumSpin: 'mecanumSpin', mecanumSpinContinuous: 'mecanumSpinContinuous', rgb: 'set_rgb_color', preset: 'set_preset'
  };

  var els;
  var active = null;
  var animation = 0;
  var lastLog = '';
  var path = [initial];
  var frameIndex = 0;
  var runtimeLoading;
  var sceneLoading;
  var sceneView;
  var displayPose;

  function getRuntime() {
    if (global.BFSimulatorRuntime) return Promise.resolve(global.BFSimulatorRuntime);
    if (runtimeLoading) return runtimeLoading;
    runtimeLoading = new Promise(function (resolve, reject) {
      var script = document.createElement('script');
      script.src = 'vendor/micropython/runtime.js';
      script.onload = function () {
        script.remove();
        if (global.BFSimulatorRuntime) resolve(global.BFSimulatorRuntime);
        else reject(new Error('MicroPython 运行时内容无效'));
      };
      script.onerror = function () {
        script.remove();
        reject(new Error('无法加载 MicroPython 运行时'));
      };
      document.head.append(script);
    }).catch(function (error) {
      runtimeLoading = null;
      throw error;
    });
    return runtimeLoading;
  }

  function prepareScene() {
    if (sceneLoading) return;
    sceneLoading = true;
    var script = document.createElement('script');
    script.src = 'vendor/three/runtime.js';
    script.onload = function () {
      script.remove();
      try {
        sceneView = global.BFSimulatorScene.create(global.BFThree, els.canvas, {
          follow: els.follow, overview: els.overview, error: els.viewError
        });
        els.viewControls.hidden = false;
        els.viewError.hidden = true;
        draw();
      } catch (error) {
        console.warn('3D renderer:', error.message);
        els.viewError.textContent = '当前设备无法显示 3D。程序仍可运行，结果可在运行日志中查看。';
      }
    };
    script.onerror = function () {
      script.remove();
      els.viewError.textContent = '无法加载 3D 视图。程序仍可正常运行。';
    };
    document.head.append(script);
  }

  function draw() {
    if (!els.canvas.clientWidth || !els.canvas.clientHeight) return;
    var pose = displayPose || path[frameIndex];
    if (sceneView) sceneView.render(path, frameIndex, pose);
    else prepareScene();
    var deg = Math.round(pose.heading * 180 / Math.PI);
    els.pose.textContent = (pose.time / 1000).toFixed(2) + ' s · ' + deg + '° · ' +
      Math.round(pose.x) + ', ' + Math.round(pose.y) + ' mm';
  }

  function setStatus(text, error) {
    els.status.textContent = text;
    els.status.classList.toggle('is-err', Boolean(error));
  }

  function updateButtons() {
    els.run.disabled = Boolean(active);
    els.sample.disabled = Boolean(active);
    els.stop.disabled = !active && !animation;
  }

  function stopAnimation() {
    if (animation) global.cancelAnimationFrame(animation);
    animation = 0;
  }

  function play(frames, pose, complete) {
    stopAnimation();
    displayPose = null;
    path = Array.isArray(frames) && frames.length ? frames.slice(0, 2000) : [initial, pose || initial];
    if (pose) path.push(pose);
    var duration = Math.min(4400, (pose ? pose.time : 0) * 0.7);
    if (!duration || !complete || global.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      frameIndex = path.length - 1;
      draw();
      return;
    }
    frameIndex = 0;
    var started = global.performance.now();

    function advance(now) {
      var progress = Math.min(1, (now - started) / duration);
      var elapsed = pose.time * progress;
      while (frameIndex + 1 < path.length && path[frameIndex + 1].time <= elapsed) frameIndex++;
      displayPose = global.BFSimulatorScene.interpolatePose(path[frameIndex], path[frameIndex + 1], elapsed);
      draw();
      animation = progress < 1 ? global.requestAnimationFrame(advance) : 0;
      if (!animation) updateButtons();
    }

    animation = global.requestAnimationFrame(advance);
  }

  function dispose(run) {
    global.clearTimeout(run.timer);
    if (run.channel) {
      run.channel.port1.postMessage('stop');
      run.channel.port1.close();
    }
    if (run.frame) run.frame.remove();
    active = null;
  }

  function showReport(run, result, message, error) {
    var pose = result && result.pose || run.partial.at(-1);
    var chassis = pose && pose.chassis === 'mecanum' ? '麦轮' : '双轮差速';
    var data = ['虚拟试跑 · ' + chassis + ' · ' + run.source, message];
    if (pose) {
      data.push('虚拟时间 ' + (pose.time / 1000).toFixed(2) + ' s；位置 ' + Math.round(pose.x) +
        ', ' + Math.round(pose.y) + ' mm；朝向 ' + Math.round(pose.heading * 180 / Math.PI) + '°');
      if (pose.left || pose.right || pose.sideways) data.push('程序结束时，末次电机指令仍为运动状态。');
    }
    if (result && Array.isArray(result.events)) {
      data.push('', '小车 API 调用（最近 ' + result.events.length + ' 条，共 ' + result.calls + ' 次）');
      result.events.forEach(function (event) {
        data.push('[' + (event.time / 1000).toFixed(2) + ' s] robot.' + (names[event.name] || event.name) +
          '(' + event.args.map(function (value) { return JSON.stringify(value); }).join(', ') + ')');
      });
    }
    if (result && result.output) data.push('', '程序输出', String(result.output).slice(0, 12000));
    if (result && result.truncated) data.push('程序输出过长，已截取。');
    if (error) data.push('', String(error).slice(0, 3000));
    lastLog = data.join('\n');
    els.log.textContent = lastLog;
    els.logWrapper.hidden = false;
    els.logWrapper.open = Boolean(error);
    if (error) {
      var details = String(error).trim().split(/\r?\n/).filter(Boolean);
      var location = /File "main\.py", line (\d+)/.exec(error);
      message += (location ? ' · main.py 第 ' + location[1] + ' 行' : '') + ' · ' + details.at(-1).slice(0, 160);
    }
    setStatus(message, error);
    play(result ? result.frames : run.partial, pose, Boolean(result && !error));
    updateButtons();
  }

  function handleMessage(run, data) {
    if (active !== run || !data || typeof data.type !== 'string') return;
    if (data.type === 'running') {
      global.clearTimeout(run.timer);
      run.timer = global.setTimeout(function () {
        if (active !== run) return;
        dispose(run);
        showReport(run, null, '程序未在执行时限内结束', '请检查是否反复等待真实设备，或在循环里没有推进虚拟时间。');
      }, 7000);
      setStatus('正在执行 main.py');
    } else if (data.type === 'progress' && run.partial.length < 160) {
      run.partial.push(data.pose);
    } else if (data.type === 'result' || data.type === 'failure') {
      dispose(run);
      var message = data.error
        ? (data.phase === 'program' ? '程序运行失败' : '虚拟运行环境启动失败')
        : ({ time: '达到 ' + data.maxTime / 1000 + ' 秒虚拟试跑上限', commands: '达到小车指令次数上限' }[data.limit] || '程序已运行完毕');
      showReport(run, data.type === 'result' ? data : null, message, data.error);
    }
  }

  function stop() {
    if (active) {
      var run = active;
      dispose(run);
      showReport(run, null, '已停止虚拟运行');
    } else if (animation) {
      stopAnimation();
      updateButtons();
    }
  }

  async function run(code, source) {
    init();
    var tab = document.querySelector('.tab[data-tab="simulator"]');
    if (!tab.classList.contains('active')) tab.click();
    if (active) return;
    if (!String(code || '').trim()) {
      setStatus('代码编辑器中没有可运行的程序', true);
      return;
    }
    if (code.length > 150000) {
      setStatus('代码超过虚拟运行的长度上限', true);
      return;
    }

    stopAnimation();
    var task = { source: source || '当前 main.py', partial: [initial] };
    active = task;
    path = [initial];
    frameIndex = 0;
    displayPose = null;
    els.logWrapper.hidden = true;
    lastLog = '';
    setStatus('正在加载虚拟运行环境');
    updateButtons();
    draw();

    task.timer = global.setTimeout(function () {
      if (active !== task) return;
      dispose(task);
      showReport(task, null, '虚拟运行环境启动超时', '运行器未报告启动完成，请重新进入仿真页后试跑示例。');
    }, 20000);

    try {
      var runtime = await getRuntime();
      if (active !== task) return;
      var frame = document.createElement('iframe');
      frame.hidden = true;
      frame.title = '虚拟小车隔离运行环境';
      frame.setAttribute('sandbox', 'allow-scripts');
      frame.src = 'simulator/sandbox.html';
      task.frame = frame;
      frame.addEventListener('load', function () {
        if (active !== task) return;
        var channel = new MessageChannel();
        task.channel = channel;
        channel.port1.onmessage = function (event) { handleMessage(task, event.data); };
        frame.contentWindow.postMessage({
          type: 'blockforge-sim-run',
          code: code, runtime: runtime, worker: global.BFSimWorker.makeSource()
        }, '*', [channel.port2]);
      }, { once: true });
      document.body.append(frame);
    } catch (error) {
      if (active !== task) return;
      dispose(task);
      showReport(task, null, '无法启动虚拟运行', error.message || error);
    }
  }

  function init() {
    if (els) return;
    els = {
      run: document.getElementById('btnSimRun'),
      sample: document.getElementById('btnSimSample'),
      stop: document.getElementById('btnSimStop'),
      canvas: document.getElementById('simCanvas'),
      viewError: document.getElementById('simViewError'),
      viewControls: document.getElementById('simViewControls'),
      overview: document.getElementById('btnSimOverview'),
      follow: document.getElementById('btnSimFollow'),
      status: document.getElementById('simStatus'),
      log: document.getElementById('simLog'),
      logWrapper: document.getElementById('simLogWrapper'),
      pose: document.getElementById('simPose')
    };
    els.sample.addEventListener('click', function () { run(sample, '双轮转向示例'); });
    els.stop.addEventListener('click', stop);
    new ResizeObserver(draw).observe(els.canvas);
  }

  BF.simulator = { init: init, run: run, getReport: function () { return lastLog; } };
})(window);
