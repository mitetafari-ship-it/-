// 抖音运行时自带 CommonJS require；这里给浏览器补一个最小实现，
// 让两端直接运行 minigame/ 下的同一份源码，不需要打包。
(() => {
  const cache = {};

  function load(url) {
    if (cache[url]) return cache[url].exports;
    const request = new XMLHttpRequest();
    request.open('GET', url, false);
    request.send();
    if (request.status !== 200) throw new Error(`Cannot load ${url}: ${request.status}`);
    const module = (cache[url] = { exports: {} });
    const run = new Function('require', 'module', 'exports', `${request.responseText}\n//# sourceURL=${url}`);
    run((path) => load(new URL(path, url).href), module, module.exports);
    return module.exports;
  }

  window.game = load(new URL('../minigame/game.js', location.href).href);
})();
