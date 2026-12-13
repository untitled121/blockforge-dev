/**
 * BlockForge — 积木包加载器（可配置）
 * 从主进程读取 packages/ 目录下的包清单，动态加载每个包的 blocks.js / generator.js，
 * 并把包分类注入工具箱。以后积木库更新时，替换 packages/ 目录并重跑 build/import-mixly.js 即可。
 */
(function (global) {
  'use strict';

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src;
      s.onload = function () { resolve(); };
      s.onerror = function () { reject(new Error('加载失败: ' + src)); };
      document.head.appendChild(s);
    });
  }

  /* 为每个包分类注入主题色 CSS（图标与文字颜色随包分类 colour） */
  function injectCategoryStyles(categories) {
    var css = [];
    categories.forEach(function (cat) {
      var cls = 'bf-cat-pkg-' + String(cat.id).toLowerCase();
      css.push('.' + cls + ' { --bf-c: ' + cat.colour + ' !important; --bf-c-text: ' + cat.colour + ' !important; }');
    });
    if (css.length) {
      var st = document.createElement('style');
      st.textContent = css.join('\n');
      document.head.appendChild(st);
    }
  }

  function registerCategories(pkgs) {
    var cats = {};
    pkgs.forEach(function (pkg) {
      (pkg.categories || []).forEach(function (cat) {
        cats[cat.id] = {
          kind: 'category',
          name: cat.name,
          colour: cat.colour,
          cssConfig: { row: 'blocklyTreeRow bf-cat-pkg-' + String(cat.id).toLowerCase() },
          contents: cat.contents
        };
      });
    });
    global.BF.packageCategories = cats;
  }

  /* 加载所有积木包，返回 Promise<加载成功的包列表> */
  function loadPackages() {
    if (!global.bridge || !global.bridge.packages) {
      return Promise.resolve([]);
    }
    return global.bridge.packages.list().then(function (res) {
      if (!res || !res.ok || !res.packages || !res.packages.length) return [];
      var pkgs = res.packages;

      var allCats = [];
      pkgs.forEach(function (p) { allCats = allCats.concat(p.categories || []); });
      injectCategoryStyles(allCats);

      var chain = Promise.resolve();
      var loaded = [];
      pkgs.forEach(function (pkg) {
        chain = chain.then(function () {
          var base = '../../packages/' + pkg.dir + '/';
          return loadScript(base + pkg.blocks).then(function () {
            return loadScript(base + pkg.generator);
          }).then(function () {
            loaded.push(pkg);
          });
        });
      });
      return chain.then(function () {
        registerCategories(loaded);
        return loaded;
      });
    });
  }

  global.BF = global.BF || {};
  global.BF.loadPackages = loadPackages;
  global.BF.packageCategories = global.BF.packageCategories || {};
})(window);
