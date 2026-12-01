// Share image for Local Radar (Mumbai locals): hero with stickers instead of the search box.
(() => {
  ['#hero .lede', '#search', '#search-results', '#fav-chips', '#hero-status', 'label[for="search"]', '.or-type', '#card-btn'].forEach((s) => document.querySelectorAll(s).forEach((e) => (e.style.visibility = 'hidden')));
  document.querySelectorAll('#hero p, #hero label, #hero span').forEach((e) => { if (/or type a station/i.test(e.textContent)) e.style.visibility = 'hidden'; });
  const lines = [['Western', '#EF4A27', '#fff'], ['Central', '#34B556', '#fff'], ['Harbour', '#5664AE', '#fff'], ['Trans-Harbour', '#EBAB27', '#170B26'], ['Port', '#F06291', '#170B26']];
  const box = document.createElement('div');
  box.innerHTML = '<div style="position:fixed;left:0;right:0;top:20px;display:flex;justify-content:center;gap:12px;flex-wrap:wrap;font:700 19px Space Grotesk,sans-serif;z-index:99">' +
    lines.map(([n, bg, fg], i) => `<span style="background:${bg};color:${fg};border:3px solid #170B26;box-shadow:4px 4px 0 #170B26;border-radius:999px;padding:6px 16px;transform:rotate(${[-3, 2, -2, 3, -1][i]}deg)">${n}</span>`).join('') +
    '</div><div style="position:fixed;left:50%;bottom:118px;transform:translateX(-50%) rotate(-2deg);background:#FFC93C;color:#170B26;border:3px solid #170B26;box-shadow:5px 5px 0 #170B26;border-radius:16px;padding:8px 18px;font:700 22px Space Grotesk,sans-serif;white-space:nowrap;z-index:99">GPS · live countdown · every local, every line</div>';
  document.body.appendChild(box);
  return 'ok';
})()
