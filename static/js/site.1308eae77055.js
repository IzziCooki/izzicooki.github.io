// Tear-off tabs on the home page flyer. Without JavaScript they are ordinary email links.
const tabs = [...document.querySelectorAll('.tab')];
tabs.forEach(tab => tab.addEventListener('click', async event => {
  if (!navigator.clipboard) return;
  event.preventDefault();
  const status = document.querySelector('#tab-status');
  try { await navigator.clipboard.writeText(tab.dataset.email); }
  catch { location.href = tab.href; return; }
  status.textContent = `Copied ${tab.dataset.email}. Talk soon.`;
  // The first tab is the one keyboard and screen reader users reach, so it stays.
  if (tab === tabs[0]) return;
  tab.classList.add('tearing');
  tab.addEventListener('animationend', () => { tab.classList.remove('tearing'); tab.classList.add('taken'); }, { once: true });
}));
document.querySelectorAll('[data-print]').forEach(button => button.addEventListener('click', () => window.print()));
document.querySelectorAll('[data-confirm]').forEach(form => form.addEventListener('submit', event => { if (!window.confirm(form.dataset.confirm)) event.preventDefault(); }));
document.querySelectorAll('[data-copy-link]').forEach(button => button.addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(location.href); button.textContent = 'Link copied'; }
  catch { button.textContent = 'Copy the URL from your address bar'; }
}));
const toc = document.querySelector('#table-of-contents');
if (toc) document.querySelectorAll('#article-body h2, #article-body h3').forEach((heading, index) => {
  if (!heading.id) heading.id = `section-${index}`;
  const link = document.createElement('a'); link.href = `#${heading.id}`; link.textContent = heading.textContent; toc.append(link);
});
