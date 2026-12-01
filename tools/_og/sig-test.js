// Share image: the title and today's example verdict on the left, the live chart on the right.
(() => {
  const chart = document.querySelector('#chart');
  if (!chart) return 'no chart';
  const css = document.createElement('style');
  css.textContent = `
    #og{position:fixed;inset:0;width:1200px;height:630px;z-index:2147483000;overflow:hidden;font-family:'Space Grotesk',system-ui,sans-serif;color:#170B26;
      background:radial-gradient(rgba(23,11,38,.07) 1px,transparent 1.2px) 0 0/16px 16px,#FFF3DC}
    #og .b{position:absolute;left:56px;top:48px;display:flex;align-items:center;gap:10px;font:15px Bungee,sans-serif}
    #og .b i{width:24px;height:24px;border-radius:6px;background:#170B26;display:grid;place-items:center}
    #og .b i::after{content:"";width:11px;height:11px;border-radius:50%;background:linear-gradient(#FFC93C 0 50%,#FF3D81 50%)}
    #og h1{position:absolute;left:56px;top:104px;width:470px;margin:0;font:56px/1 Bungee,sans-serif}
    #og h1 span{color:#5B2A86}
    #og p{position:absolute;left:56px;top:330px;width:440px;margin:0;font-size:22px;line-height:1.4;color:#4A3D5C;font-weight:500}
    #og .chips{position:absolute;left:56px;bottom:56px;display:flex;gap:10px}
    #og .chips span{border:2px solid #170B26;border-radius:999px;padding:6px 14px;font-weight:700;font-size:16px;background:#FFF8EA}
    #og .chips span:first-child{background:#00C9A7}
    #og .card{position:absolute;right:48px;top:96px;width:600px;background:#FFF8EA;border:2px solid #170B26;border-radius:16px;box-shadow:8px 8px 0 #170B26;padding:22px 20px}
    #og .tag{display:inline-block;font:13px Bungee,sans-serif;border:2px solid #170B26;border-radius:999px;padding:5px 12px;background:#00C9A7}
    #og .v{font-size:19px;font-weight:600;line-height:1.35;margin:12px 0 10px}
    #og .v .c1{color:#C21857} #og .v .c2{color:#1872B8}
    #og .ch{background:#fff;border:1.5px solid rgba(23,11,38,.28);border-radius:12px;padding:6px}
    #og .ch svg{display:block;width:100%;height:auto}
    #og .ch svg text{font-family:'Space Grotesk',sans-serif;fill:#4A3D5C}
    #og .ch svg .lbl{font-size:12px} #og .ch svg .lbl-strong{font-size:13px;font-weight:700;fill:#170B26}`;
  document.head.appendChild(css);
  const og = document.createElement('div');
  og.id = 'og';
  og.innerHTML = `<div class="b"><i></i>SHYAM KOTNANA · TOOLS</div>
    <h1>SIGNIFICANCE TEST <span>CALCULATOR</span></h1>
    <p>Is the gap between two survey numbers real, or just noise? Two percentages, two means or a whole crosstab row.</p>
    <div class="chips"><span>Free</span><span>Sig letters</span><span>No sign-up</span></div>
    <div class="card"><span class="tag">${document.querySelector('#verdict-tag').textContent}</span>
    <div class="v">${document.querySelector('#verdict-text').innerHTML}</div><div class="ch"></div></div>`;
  og.querySelector('.ch').appendChild(chart.cloneNode(true));
  document.body.appendChild(og);
  return 'ok';
})()
