(function (global) {
  'use strict';

  var units = 0.01; // 1 scene unit = 100 mm.
  var defaults = { yaw: 0.92, pitch: 1.04, zoom: 1 };

  function positionForPose(pose) {
    return { x: pose.x * units, z: pose.y * units, yaw: -pose.heading };
  }

  function interpolatePose(start, end, time) {
    if (!end || end.time <= start.time) return start;
    var t = Math.max(0, Math.min(1, (time - start.time) / (end.time - start.time)));
    return Object.assign({}, start, {
      x: start.x + (end.x - start.x) * t,
      y: start.y + (end.y - start.y) * t,
      heading: start.heading + (end.heading - start.heading) * t,
      time: start.time + (end.time - start.time) * t
    });
  }

  function summarizeRoute(frames) {
    if (!frames.length) return { x: 0, z: 0, span: 0 };
    var x0 = Infinity;
    var x1 = -Infinity;
    var z0 = Infinity;
    var z1 = -Infinity;
    frames.forEach(function (pose) {
      x0 = Math.min(x0, pose.x);
      x1 = Math.max(x1, pose.x);
      z0 = Math.min(z0, pose.y);
      z1 = Math.max(z1, pose.y);
    });
    return { x: (x0 + x1) * units / 2, z: (z0 + z1) * units / 2, span: Math.hypot(x1 - x0, z1 - z0) * units };
  }

  function makeCar(T) {
    var root = new T.Group();
    function metal(color, roughness) {
      return new T.MeshStandardMaterial({ color: color, roughness: roughness, metalness: 0.36 });
    }
    var shell = metal(0x345260, 0.36);
    var edge = metal(0x7fa7b4, 0.38);
    var mint = metal(0x19a795, 0.34);
    var black = metal(0x111e26, 0.73);
    var rubber = new T.MeshStandardMaterial({ color: 0x202e36, roughness: 0.96 });
    var tread = new T.MeshStandardMaterial({ color: 0x364b55, roughness: 0.85 });
    var board = metal(0x143b41, 0.55);
    var gold = metal(0xc7a476, 0.42);
    var screw = metal(0x91abb1, 0.38);
    var lamp = new T.MeshStandardMaterial({ color: 0x9dfcff, emissive: 0x64e6ff, emissiveIntensity: 1.55 });
    var orange = new T.MeshStandardMaterial({ color: 0xfbc18e, emissive: 0xff6e37, emissiveIntensity: 1.15 });
    var chip = metal(0x0f212a, 0.63);
    var glass = metal(0x384c5b, 0.28);

    function mesh(geometry, material, x, y, z, parent) {
      var element = new T.Mesh(geometry, material);
      element.position.set(x, y, z);
      (parent || root).add(element);
      return element;
    }

    function box(w, h, depth, material, x, y, z, parent) {
      return mesh(new T.BoxGeometry(w, h, depth), material, x, y, z, parent);
    }

    function plate(length, width, cut, height, material, x, y) {
      var a = length / 2;
      var b = width / 2;
      var shape = new T.Shape();
      [[-a + cut, -b], [a - cut, -b], [a, -b + cut], [a, b - cut],
        [a - cut, b], [-a + cut, b], [-a, b - cut], [-a, -b + cut]].forEach(function (p, i) {
        if (i === 0) shape.moveTo(p[0], p[1]);
        else shape.lineTo(p[0], p[1]);
      });
      shape.closePath();
      var geometry = new T.ExtrudeGeometry(shape, {
        depth: height, steps: 1, bevelEnabled: true, bevelSize: 0.038,
        bevelThickness: 0.028, bevelSegments: 2, curveSegments: 1
      });
      var body = mesh(geometry, material, x, y, 0);
      body.rotation.x = -Math.PI / 2;
    }

    function cylinder(radius, height, material, x, y, z, side, segments, parent) {
      var part = mesh(new T.CylinderGeometry(radius, radius, height, segments || 24), material, x, y, z, parent);
      if (side) part.rotation.x = Math.PI / 2;
      return part;
    }

    plate(2.86, 1.52, 0.21, 0.14, black, -0.04, 0.28);
    plate(2.67, 1.47, 0.20, 0.13, edge, 0.01, 0.51);
    plate(2.50, 1.43, 0.22, 0.095, shell, 0.02, 0.63);
    plate(2.15, 1.16, 0.20, 0.055, board, -0.05, 0.763);
    plate(0.77, 1.43, 0.18, 0.14, mint, 1.03, 0.565);
    box(0.10, 0.17, 1.14, glass, 1.39, 0.59, 0);
    box(0.035, 0.055, 1.00, lamp, 1.446, 0.63, 0);
    box(0.115, 0.12, 0.80, black, -1.39, 0.48, 0);
    box(0.026, 0.05, 0.54, orange, -1.458, 0.51, 0);

    [-1.02, 0.79].forEach(function (x) {
      [-0.55, 0.55].forEach(function (z) {
        cylinder(0.070, 0.15, black, x, 0.65, z, false, 16);
        cylinder(0.059, 0.027, screw, x, 0.847, z, false, 12);
        box(0.052, 0.006, 0.011, black, x, 0.863, z);
      });
    });

    box(0.61, 0.13, 0.52, chip, -0.09, 0.871, 0);
    box(0.47, 0.031, 0.39, edge, -0.08, 0.947, 0);
    box(0.30, 0.012, 0.045, mint, -0.08, 0.969, 0.035);
    box(0.38, 0.115, 0.53, black, -0.70, 0.878, 0);
    box(0.047, 0.063, 0.32, edge, -0.91, 0.88, 0);
    [-1, 1].forEach(function (sign) {
      box(1.22, 0.015, 0.035, gold, -0.16, 0.825, sign * 0.41);
      box(0.37, 0.019, 0.020, mint, 0.43, 0.832, sign * 0.315);
      for (var i = 0; i < 7; i++) {
        var px = -0.32 + i * 0.074;
        box(0.026, 0.024, 0.075, screw, px, 0.834, sign * 0.285);
      }
      for (var j = 0; j < 3; j++) box(0.09, 0.056, 0.11, j === 2 ? lamp : black, 0.45 + j * 0.105, 0.852, sign * 0.17);
    });
    cylinder(0.168, 0.075, glass, 0.94, 0.783, 0, false, 30);
    var statusLight = lamp.clone();
    cylinder(0.103, 0.013, statusLight, 0.94, 0.829, 0, false, 24);
    cylinder(0.135, 0.1, black, -1.06, 0.20, 0, false, 18);
    mesh(new T.SphereGeometry(0.112, 16, 10), rubber, -1.06, 0.112, 0);

    var wheels = [-1, 1, -1, 1].map(function (sign, index) {
      var pivot = new T.Group();
      pivot.position.set(-0.20, 0.40, sign * 0.91);
      pivot.visible = index < 2;
      root.add(pivot);
      cylinder(0.385, 0.29, rubber, 0, 0, 0, true, 40, pivot);
      cylinder(0.281, 0.314, black, 0, 0, 0, true, 32, pivot);
      cylinder(0.228, 0.329, edge, 0, 0, 0, true, 32, pivot);
      cylinder(0.180, 0.343, shell, 0, 0, 0, true, 32, pivot);
      cylinder(0.098, 0.378, mint, 0, 0, 0, true, 18, pivot);
      for (var i = 0; i < 24; i++) {
        var angle = i / 24 * 2 * Math.PI;
        var cleat = box(0.027, 0.033, 0.268, tread, Math.sin(angle) * 0.382, Math.cos(angle) * 0.382, 0, pivot);
        cleat.rotation.z = -angle;
      }
      for (var j = 0; j < 6; j++) {
        var theta = j / 6 * 2 * Math.PI;
        cylinder(0.026, 0.019, black, Math.cos(theta) * 0.145, Math.sin(theta) * 0.145, sign * 0.179, true, 12, pivot);
      }
      return pivot;
    });
    return { root: root, wheels: wheels, statusLight: statusLight };
  }

  function makeFloor(T, scene) {
    var floor = new T.Mesh(new T.PlaneGeometry(220, 220), new T.MeshStandardMaterial({
      color: 0x182832, roughness: 0.94, metalness: 0.1
    }));
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);
    var grid = new T.GridHelper(120, 240, 0x496b7e, 0x304c5d);
    grid.material.transparent = true;
    grid.material.opacity = 0.56;
    grid.position.y = 0.007;
    scene.add(grid);
    var majorGrid = new T.GridHelper(120, 30, 0x5b818b, 0x375968);
    majorGrid.position.y = 0.010;
    scene.add(majorGrid);

    function marker(size, width, height, color) {
      var ring = new T.Mesh(new T.RingGeometry(size - width, size, 72), new T.MeshBasicMaterial({
        color: color, side: T.DoubleSide, transparent: true, opacity: 0.7
      }));
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = height;
      scene.add(ring);
    }
    marker(1.85, 0.024, 0.015, 0x65adac);
    marker(1.92, 0.007, 0.016, 0x477a8c);

    var accents = new T.Group();
    for (var i = 0; i < 4; i++) {
      var angle = i * Math.PI / 2;
      var block = new T.Mesh(new T.BoxGeometry(0.28, 0.011, 0.062), new T.MeshBasicMaterial({ color: 0x85d8c6 }));
      block.position.set(1.91 * Math.cos(angle), 0.022, 1.91 * Math.sin(angle));
      block.rotation.y = -angle;
      accents.add(block);
    }
    scene.add(accents);
  }

  function makeShadow(T, car) {
    var graphic = document.createElement('canvas');
    graphic.width = graphic.height = 64;
    var ctx = graphic.getContext('2d');
    var fade = ctx.createRadialGradient(32, 32, 7, 32, 32, 31);
    fade.addColorStop(0, 'rgba(0, 0, 0, .82)');
    fade.addColorStop(0.60, 'rgba(0, 0, 0, .43)');
    fade.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, 64, 64);
    var shadow = new T.Mesh(new T.PlaneGeometry(4.1, 3.2), new T.MeshBasicMaterial({
      map: new T.CanvasTexture(graphic), transparent: true, depthWrite: false
    }));
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.023;
    car.add(shadow);
  }

  function makeTrajectory(T, scene) {
    var geometry = new T.BufferGeometry();
    var trail = new T.Mesh(geometry, new T.MeshBasicMaterial({
      color: 0x6ce6ca, side: T.DoubleSide, depthWrite: false, transparent: true, opacity: 0.87
    }));
    trail.frustumCulled = false;
    scene.add(trail);

    function setFrames(frames) {
      var positions = new Float32Array(Math.max(0, frames.length - 1) * 18);
      for (var i = 1; i < frames.length; i++) {
        var a = positionForPose(frames[i - 1]);
        var b = positionForPose(frames[i]);
        var distance = Math.hypot(b.x - a.x, b.z - a.z);
        var dx = distance ? (b.z - a.z) / distance * 0.038 : 0;
        var dz = distance ? (a.x - b.x) / distance * 0.038 : 0;
        var y = 0.029;
        positions.set([
          a.x + dx, y, a.z + dz, a.x - dx, y, a.z - dz, b.x + dx, y, b.z + dz,
          b.x + dx, y, b.z + dz, a.x - dx, y, a.z - dz, b.x - dx, y, b.z - dz
        ], (i - 1) * 18);
      }
      var old = geometry;
      geometry = new T.BufferGeometry();
      geometry.setAttribute('position', new T.BufferAttribute(positions, 3));
      trail.geometry = geometry;
      old.dispose();
    }

    return { setFrames: setFrames, show: function (index) { geometry.setDrawRange(0, index * 6); } };
  }

  function create(T, canvas, controls) {
    var renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'low-power' });
    renderer.setPixelRatio(Math.min(global.devicePixelRatio || 1, 1.8));
    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.13;
    var scene = new T.Scene();
    scene.background = new T.Color(0x10202b);
    scene.fog = new T.FogExp2(0x10202b, 0.035);
    var camera = new T.PerspectiveCamera(37, 1, 0.05, 250);
    var ambient = new T.HemisphereLight(0xc7e6fc, 0x47646d, 1.6);
    var key = new T.DirectionalLight(0xffeddb, 2.7);
    key.position.set(5, 11, 4);
    var fill = new T.DirectionalLight(0x76dbff, 1.4);
    fill.position.set(-4, 2.5, -6);
    scene.add(ambient, key, fill);
    makeFloor(T, scene);
    var car = makeCar(T);
    makeShadow(T, car.root);
    scene.add(car.root);
    var trajectory = makeTrajectory(T, scene);
    var target = new T.Vector3();
    var view = 'follow';
    var yaw = defaults.yaw;
    var pitch = defaults.pitch;
    var zoom = defaults.zoom;
    var frames = [];
    var summary = summarizeRoute(frames);
    var wheelTurns = [];
    var pose = { x: 0, y: 0, heading: 0 };
    var width = 0;
    var height = 0;
    var drag = null;
    var contextLost = false;
    var lastRgb;

    function draw() {
      var w = canvas.clientWidth;
      var h = canvas.clientHeight;
      if (!w || !h || contextLost) return;
      if (w !== width || h !== height) {
        width = w;
        height = h;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      }

      var p = positionForPose(pose);
      var overview = view === 'overview';
      target.set(overview ? summary.x : p.x + 0.19, overview ? 0.13 : 0.45, overview ? summary.z : p.z);
      var aspectFactor = Math.max(1, 1.10 / camera.aspect);
      var radius = (overview ? Math.max(8.2, summary.span * 1.75 + 3.8) : 7.0) * zoom * aspectFactor;
      camera.position.set(
        target.x + radius * Math.sin(pitch) * Math.cos(yaw),
        target.y + radius * Math.cos(pitch),
        target.z + radius * Math.sin(pitch) * Math.sin(yaw)
      );
      camera.lookAt(target);
      scene.fog.density = Math.min(0.035, 0.34 / radius);
      renderer.render(scene, camera);
    }

    function setView(next) {
      view = next;
      yaw = defaults.yaw;
      pitch = view === 'overview' ? 0.62 : defaults.pitch;
      zoom = 1;
      controls.follow.setAttribute('aria-pressed', String(view === 'follow'));
      controls.overview.setAttribute('aria-pressed', String(view === 'overview'));
      draw();
    }

    function orbit(dx, dy) {
      yaw -= dx * 0.008;
      pitch = Math.max(0.19, Math.min(1.50, pitch - dy * 0.008));
      draw();
    }

    function changeZoom(scale) {
      zoom = Math.max(0.58, Math.min(3.4, zoom * scale));
      draw();
    }

    controls.follow.addEventListener('click', function () { setView('follow'); });
    controls.overview.addEventListener('click', function () { setView('overview'); });
    canvas.addEventListener('pointerdown', function (event) {
      if (drag || event.button !== 0) return;
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
      canvas.setPointerCapture(event.pointerId);
      canvas.classList.add('is-orbiting');
    });
    canvas.addEventListener('pointermove', function (event) {
      if (!drag || drag.id !== event.pointerId) return;
      var dx = event.clientX - drag.x;
      var dy = event.clientY - drag.y;
      drag.x = event.clientX;
      drag.y = event.clientY;
      orbit(dx, dy);
    });
    canvas.addEventListener('lostpointercapture', function () {
      drag = null;
      canvas.classList.remove('is-orbiting');
    });
    canvas.addEventListener('wheel', function (event) {
      event.preventDefault();
      var delta = event.deltaY * (event.deltaMode === 1 ? 15 : event.deltaMode === 2 ? height : 1);
      changeZoom(Math.exp(Math.max(-0.45, Math.min(0.45, delta * 0.0016))));
    }, { passive: false });
    canvas.addEventListener('keydown', function (event) {
      var moves = { ArrowLeft: [-14, 0], ArrowRight: [14, 0], ArrowUp: [0, -14], ArrowDown: [0, 14] };
      if (Object.hasOwn(moves, event.key)) orbit(moves[event.key][0], moves[event.key][1]);
      else if (event.key === '+' || event.key === '=') changeZoom(0.88);
      else if (event.key === '-') changeZoom(1.13);
      else return;
      event.preventDefault();
    });
    canvas.addEventListener('webglcontextlost', function (event) {
      event.preventDefault();
      contextLost = true;
      controls.error.textContent = '3D 图形连接暂时中断';
      controls.error.hidden = false;
    });
    canvas.addEventListener('webglcontextrestored', function () {
      contextLost = false;
      controls.error.hidden = true;
      draw();
    });

    function setFrames(next) {
      frames = next;
      summary = summarizeRoute(frames);
      trajectory.setFrames(frames);
      var rotation = [0, 0, 0, 0];
      wheelTurns = frames.map(function (frame, i) {
        if (i) {
          var dt = Math.max(0, frame.time - frames[i - 1].time) / 1000;
          var slide = frame.sideways || 0;
          var speeds = [frame.left + slide, frame.right - slide, frame.left - slide, frame.right + slide];
          for (var wheel = 0; wheel < rotation.length; wheel++) rotation[wheel] += speeds[wheel] * dt * units / 0.40;
        }
        return rotation.slice();
      });
    }

    return {
      render: function (next, index, displayPose) {
        if (frames !== next) setFrames(next);
        pose = displayPose || frames[index];
        var position = positionForPose(pose);
        car.root.position.set(position.x, 0, position.z);
        car.root.rotation.y = position.yaw;
        var rotation = wheelTurns[index];
        var following = wheelTurns[index + 1] || rotation;
        var timeA = frames[index].time;
        var timeB = (frames[index + 1] || frames[index]).time;
        var t = timeB > timeA ? Math.max(0, Math.min(1, (pose.time - timeA) / (timeB - timeA))) : 0;
        var mecanum = pose.chassis === 'mecanum';
        car.wheels.forEach(function (wheel, i) {
          wheel.visible = i < 2 || mecanum;
          wheel.position.x = mecanum ? (i < 2 ? 0.79 : -0.86) : -0.20;
          wheel.rotation.z = -(rotation[i] + (following[i] - rotation[i]) * t);
        });
        if (pose.rgb !== lastRgb) {
          lastRgb = pose.rgb;
          if (lastRgb) {
            car.statusLight.color.setRGB(lastRgb[0] / 255, lastRgb[1] / 255, lastRgb[2] / 255);
            car.statusLight.emissive.copy(car.statusLight.color);
          } else {
            car.statusLight.color.setHex(0x9dfcff);
            car.statusLight.emissive.setHex(0x64e6ff);
          }
        }
        trajectory.show(index);
        draw();
      }
    };
  }

  global.BFSimulatorScene = { create: create, positionForPose: positionForPose, summarizeRoute: summarizeRoute, interpolatePose: interpolatePose };
})(globalThis);
