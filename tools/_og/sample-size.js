// Share image: the title on the left; on the right the live result (385 completes) and the crowd itself.
(() => {
  const crowd = document.querySelector('#ss-crowd');
  const big = document.querySelector('#ss-big');
  if (!crowd || !big) return 'no crowd';
  const css = document.createElement('style');
  css.textContent = `
    #og{position:fixed;inset:0;width:1200px;height:630px;z-index:2147483000;overflow:hidden;font-family:'Space Grotesk',system-ui,sans-serif;color:#170B26;
      background:radial-gradient(rgba(23,11,38,.07) 1px,transparent 1.2px) 0 0/16px 16px,#FFF3DC}
    #og .b{position:absolute;left:56px;top:48px;display:flex;align-items:center;gap:10px;font:15px Bungee,sans-serif}
    #og .b i{width:24px;height:24px;border-radius:6px;background:#170B26;display:grid;place-items:center}
    #og .b i::after{content:"";width:11px;height:11px;border-radius:50%;background:linear-gradient(#FFC93C 0 50%,#FF3D81 50%)}
    #og h1{position:absolute;left:56px;top:104px;width:470px;margin:0;font:60px/1 Bungee,sans-serif}
    #og h1 span{color:#5B2A86}
    #og p{position:absolute;left:56px;top:300px;width:440px;margin:0;font-size:22px;line-height:1.4;color:#4A3D5C;font-weight:500}
    #og .chips{position:absolute;left:56px;bottom:56px;display:flex;gap:10px}
    #og .chips span{border:2px solid #170B26;border-radius:999px;padding:6px 14px;font-weight:700;font-size:16px;background:#FFF8EA}
    #og .chips span:first-child{background:#00C9A7}
    #og .card{position:absolute;right:48px;top:64px;width:600px;background:#FFF8EA;border:2px solid #170B26;border-radius:16px;box-shadow:8px 8px 0 #170B26;padding:20px 22px}
    #og .lab{font:13px Bungee,sans-serif;color:#7A6E8A;letter-spacing:.06em}
    #og .num{font:64px/1 Bungee,sans-serif;margin:6px 0 4px}
    #og .meta{font-size:15px;color:#4A3D5C}
    #og #ss-crowd{height:300px;margin-top:14px}`;
  document.head.appendChild(css);
  const og = document.createElement('div');
  og.id = 'og';
  og.innerHTML = `<div class="b"><i></i>SHYAM KOTNANA · TOOLS</div>
    <h1>SAMPLE SIZE <span>CALCULATOR</span></h1>
    <p>How many interviews you need, how precise the result will be, and how to split quotas across cities.</p>
    <div class="chips"><span>Free</span><span>Margin of error</span><span>Quotas</span></div>
    <div class="card"><div class="lab">REQUIRED COMPLETES</div><div class="num">${big.textContent}</div>
    <div class="meta">at 95% confidence, ±5 points margin of error</div></div>`;
  document.body.appendChild(og);
  og.querySelector('.card').appendChild(crowd);
  return 'ok';
})()
