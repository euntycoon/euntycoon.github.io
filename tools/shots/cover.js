const run = require('./shoot.js');
run(async ({ p, shot }) => { await p.waitForTimeout(4000); await shot('cover');
  console.log(await p.evaluate(() => { const c = document.getElementById('cover'); return [c.scrollHeight, c.clientHeight, innerHeight]; })); });
