// Play feature graphic 1024x500 from the cover board
const run = require('./shoot.js'); const fs = require('fs');
const L = process.env.LANG2 || 'ko';
const crop = 'data:image/png;base64,' + fs.readFileSync(process.env.CROP).toString('base64');
run(async ({ p, ev, shot }) => {
  await p.waitForTimeout(3500);
  await p.evaluate(crop => {
    const box = document.querySelector('#cover .cvMemo'), Q = s => box.querySelector(s);
    box.style.cssText += ';width:1024px;height:500px;transform:none;animation:none';
    const S = (el, css) => { el.style.cssText += ';' + css; };
    S(Q('.cmT'), 'left:44px;right:auto;width:430px;top:44px;height:196px;padding-top:' + (document.documentElement.lang === 'ko' ? 30 : 50) + 'px'); Q('.cmT h1').style.fontSize = ({ ko: '64px', en: '41px', ja: '45px' })[document.documentElement.lang];
    S(Q('.cmStrip'), 'left:60px;right:auto;width:410px;top:262px;font-size:19px');
    const cards = box.querySelectorAll('.cmCard'), pins = box.querySelectorAll('.cmPin');
    [[70, 336, -5], [205, 330, 2], [340, 338, 6]].forEach(([x, y, r], i) => { S(cards[i], `left:${x}px;top:${y}px;transform:rotate(${r}deg);width:100px`); S(pins[i], `left:${x + 43}px;top:${y - 7}px`); });
    S(Q('.cmGo'), 'display:none'); S(Q('.cmTap'), 'display:none');
    const pol = Q('.cmPol'); S(pol, 'left:492px;top:40px;transform:rotate(-3deg) scale(1.04);transform-origin:top left');
    // second polaroid: busy salon
    const p2 = pol.cloneNode(true); p2.querySelector('.cap').removeAttribute('data-i18n');
    p2.querySelector('.cap').textContent = ({ ko: '오늘도 손님 가득!', en: 'Packed with customers!', ja: '今日も満員!' })[document.documentElement.lang] || '';
    const im = p2.querySelector('img'); im.removeAttribute('id'); im.src = crop; im.style.cssText = 'position:absolute;width:250px;height:230px;left:0;top:0;object-fit:cover;image-rendering:auto';
    S(p2, 'left:776px;top:176px;transform:rotate(5deg) scale(0.88);transform-origin:top left;z-index:3');
    box.appendChild(p2);
    const cv = document.getElementById('cover'); cv.style.justifyContent = 'flex-start'; cv.style.alignItems = 'flex-start';
  }, crop);
  await p.waitForTimeout(800);
  await shot('feature_' + L);
});
