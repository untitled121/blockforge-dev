/* Ideal differential and mecanum kinematics. All positions are millimetres and time is virtual. */
(function (global) {
  'use strict';

  function createModel(onFrame) {
    var x = 0;
    var y = 0;
    var heading = 0;
    var time = 0;
    var left = 0;
    var right = 0;
    var track = 160;
    var sideways = 0;
    var chassis = 'diff';
    var rgb = null;
    var directions = {
      '前进': [1, 0], '后退': [-1, 0], '左平移': [0, -1], '右平移': [0, 1],
      '左前': [1, -1], '右前': [1, 1], '左后': [-1, -1], '右后': [-1, 1]
    };
    var presets = {
      red: [255, 0, 0], green: [0, 255, 0], blue: [0, 0, 255], yellow: [255, 255, 0],
      cyan: [0, 255, 255], purple: [180, 0, 255], white: [255, 255, 255], off: [0, 0, 0]
    };
    var calls = 0;
    var events = [];
    var frames = [];
    var limit = '';
    var maxTime = 30000;
    var maxWheelSpeed = 450;

    function number(value) {
      if (typeof value !== 'number' || !Number.isFinite(value)) throw new Error('速度、角度和时间需要是有限数值');
      return value;
    }

    function wheel(percent) {
      return Math.max(-100, Math.min(100, number(percent))) * maxWheelSpeed / 100;
    }

    function snapshot() {
      return { x: x, y: y, heading: heading, time: time, left: left, right: right, sideways: sideways, chassis: chassis, rgb: rgb };
    }

    function recordFrame() {
      var frame = snapshot();
      frames.push(frame);
      if (onFrame && frames.length % 8 === 0) onFrame(frame);
    }

    function delay(ms) {
      var requested = Math.max(0, number(ms));
      var rest = Math.min(requested, maxTime - time);
      while (rest > 0.00001) {
        var dt = Math.min(rest, 40);
        var delta = (left - right) / track * dt / 1000;
        var distance = (left + right) / 2 * dt / 1000;
        var midpoint = heading + delta / 2;
        var lateral = sideways * dt / 1000;
        x += distance * Math.cos(midpoint) - lateral * Math.sin(midpoint);
        y += distance * Math.sin(midpoint) + lateral * Math.cos(midpoint);
        heading += delta;
        time += dt;
        rest -= dt;
        recordFrame();
      }
      if (time >= maxTime - 0.00001) limit = 'time';
      return !limit;
    }

    function drive(a, b, lateral) {
      left = a;
      right = b;
      sideways = lateral || 0;
    }

    function moveInDirection(direction, speed) {
      if (!Object.hasOwn(directions, direction)) throw new Error('未知麦轮方向：' + direction);
      var vector = directions[direction];
      var magnitude = wheel(speed) / Math.hypot(vector[0], vector[1]);
      drive(vector[0] * magnitude, vector[0] * magnitude, vector[1] * magnitude);
    }

    function channel(value) {
      return Math.round(Math.min(255, Math.max(0, number(value))));
    }

    function command(name, a, b, c) {
      if (limit) return false;
      if (++calls > 800) {
        limit = 'commands';
        return false;
      }
      var args = [a, b, c].filter(function (value) { return typeof value === 'number' || typeof value === 'boolean' || typeof value === 'string'; });
      if (events.length === 100) events.shift();
      events.push({ time: time, name: name, args: args });

      if (name === 'init') {
        if (a !== 'diff' && a !== 'mecanum') throw new Error('尚未支持该仿真底盘：' + a);
        chassis = a;
        drive(0, 0);
        recordFrame();
      } else if (name === 'mecanumMove' || name === 'mecanumDistance') {
        chassis = 'mecanum';
        moveInDirection(a, b);
        if (name === 'mecanumDistance') {
          var distance = Math.abs(number(c));
          var moveSpeed = Math.hypot(left, sideways);
          if (distance && !moveSpeed) throw new Error('速度为零，无法完成麦轮定距动作');
          if (distance) delay(distance / moveSpeed * 1000);
          if (!limit) drive(0, 0);
        }
      } else if (name === 'mecanumVector') {
        chassis = 'mecanum';
        var forward = wheel(a);
        var yaw = wheel(c);
        drive(forward + yaw, forward - yaw, wheel(b));
      } else if (name === 'rgb' || name === 'preset') {
        if (name === 'preset' && !Object.hasOwn(presets, a)) throw new Error('未知 RGB 预设：' + a);
        rgb = name === 'rgb' ? [channel(a), channel(b), channel(c)] : presets[a];
        recordFrame();
      } else if (name === 'geometry') {
        var requestedTrack = number(a);
        if (requestedTrack < 20 || requestedTrack > 2000) throw new Error('模拟轮距需在 20–2000 mm 之间');
        track = requestedTrack;
      } else if (name === 'drive') {
        drive(wheel(a), wheel(b));
      } else if (name === 'straight') {
        drive(wheel(a), wheel(a));
      } else if (name === 'spinContinuous' || name === 'mecanumSpinContinuous') {
        if (name === 'mecanumSpinContinuous') chassis = 'mecanum';
        var speed = Math.abs(wheel(a)) * Math.sign(number(b));
        drive(speed, -speed);
      } else if (name === 'spin' || name === 'mecanumSpin' || name === 'straightDistance') {
        if (name === 'mecanumSpin') chassis = 'mecanum';
        var turning = name !== 'straightDistance';
        var motorSpeed = turning ? b : a;
        var magnitude = Math.abs(wheel(motorSpeed));
        var target = number(turning ? a : b);
        if (target && !magnitude) throw new Error('速度为零，无法完成定角或定距动作');
        if (target) {
          var direction = Math.sign(target);
          if (turning) {
            drive(direction * magnitude, -direction * magnitude);
            delay(Math.abs(target) * Math.PI / 180 * track / (2 * magnitude) * 1000);
          } else {
            var velocity = magnitude * direction * Math.sign(motorSpeed);
            drive(velocity, velocity);
            delay(Math.abs(target) / magnitude * 1000);
          }
        }
        if (!limit) drive(0, 0);
      } else if (name === 'stop' || name === 'mecanumStop' || name === 'emergencyStop') {
        drive(0, 0);
      } else {
        throw new Error('未支持的虚拟车操作：' + name);
      }
      return !limit;
    }

    recordFrame();
    return {
      command: command,
      delay: delay,
      time: function () { return time; },
      result: function () {
        return { pose: snapshot(), frames: frames, events: events, calls: calls, limit: limit, maxTime: maxTime };
      }
    };
  }

  global.BFSimModel = { createModel: createModel };
})(globalThis);
