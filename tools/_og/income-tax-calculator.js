// Share image for the income tax calculator: fills a sample salary so the regime battle shows real numbers.
(async () => {
  const el = document.querySelector('#grossSalary');
  if (el) {
    el.value = '1500000';
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }
  await new Promise((r) => setTimeout(r, 3500));
  return 'ok';
})()
