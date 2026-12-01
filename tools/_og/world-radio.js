// Share image for World Radio: hides the controls and adds a tagline and language stickers.
(() => {
  for (const s of ['.dock','.zoom-keys','.header-actions','.cloud--a']) document.querySelectorAll(s).forEach(e=>e.style.visibility='hidden');
  const t=document.querySelector('.hero__sub'); if(t) t.textContent='Tap anywhere on Earth. Hear its radio.';
  const b=document.createElement('div');
  b.innerHTML='<div style="position:fixed;left:40px;bottom:44px;display:flex;gap:14px;flex-wrap:wrap;max-width:560px;font:700 22px Space Grotesk,sans-serif">'+
   ['Telugu','Hindi','Tamil','Kannada','Malayalam','+ 190 countries'].map((x,i)=>`<span style="background:${['#FFF3DC','#FFC93C','#00C9A7','#FFF3DC','#FF3D81','#3FA9F5'][i]};border:3px solid #170B26;box-shadow:5px 5px 0 #170B26;border-radius:999px;padding:8px 18px;transform:rotate(${[-3,2,-2,3,-1,2][i]}deg);color:#170B26">${x}</span>`).join('')+
   '</div><div style="position:fixed;left:40px;top:300px;font:700 26px Space Grotesk,sans-serif;color:#FFF3DC;max-width:330px;text-shadow:2px 2px 0 #170B26">Free · no sign-up<br>Local-language stations</div>';
  document.body.appendChild(b);
  return 'ok';
})()
