// Share image for Ruthuvulu: evergreen headline (no "today" numbers), the season wheel and season stickers.
(() => {
  const q = (s) => document.querySelector(s);
  ['#now-meta', '#days-left', '#out-of-range', '.hero__cta', '.chips', '.site-header nav', '.album', '[class*="album"]'].forEach((s) => document.querySelectorAll(s).forEach((e) => (e.style.visibility = 'hidden')));
  const ww = q('.wheel-wrap'); if (ww) { ww.style.transform = 'translateY(-70px) scale(0.86)'; ww.style.transformOrigin = 'center top'; }
  const te = q('#now-te'); if (te) te.textContent = 'ఆరు ఋతువులు';
  const en = q('#now-en'); if (en) en.textContent = "India's 6 seasons, monsoon & crop calendar";
  const box = document.createElement('div');
  box.innerHTML = '<div style="position:fixed;left:48px;bottom:46px;display:flex;gap:12px;flex-wrap:wrap;max-width:600px;font:700 20px Space Grotesk,sans-serif">' +
    ['Vasanta', 'Grishma', 'Varsha', 'Sharad', 'Hemanta', 'Shishira'].map((x, i) => `<span style="background:${['#00C9A7','#FFC93C','#3FA9F5','#FFF3DC','#FF3D81','#FF7A1A'][i]};border:3px solid #170B26;box-shadow:4px 4px 0 #170B26;border-radius:999px;padding:7px 16px;transform:rotate(${[-3,2,-2,3,-1,2][i]}deg);color:#170B26">${x}</span>`).join('') +
    '</div>';
  document.body.appendChild(box);
  return 'ok';
})()
