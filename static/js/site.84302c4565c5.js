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
const editor = document.querySelector('#editor-form');
if (editor) {
  let changed = false;
  editor.addEventListener('input', () => { changed = true; document.querySelector('#save-status').textContent = 'Unsaved changes'; });
  editor.addEventListener('submit', () => { changed = false; });
  window.addEventListener('beforeunload', event => { if (changed) { event.preventDefault(); event.returnValue = ''; } });
  const saveButton = editor.querySelector('[type=submit]');
  const uploadInputs = [...editor.querySelectorAll('[data-image-upload]')];
  const markChanged = () => editor.dispatchEvent(new Event('input', { bubbles: true }));
  uploadInputs.forEach(input => input.addEventListener('change', async () => {
    const file = input.files[0];
    if (!file) return;
    const type = input.dataset.imageUpload;
    const status = document.querySelector(`#${type}-upload-status`);
    if (file.size > 5 * 1024 * 1024) {
      status.textContent = 'Choose an image smaller than 5 MB.';
      input.value = '';
      return;
    }
    status.textContent = 'Uploading image…';
    uploadInputs.forEach(element => { element.disabled = true; });
    saveButton.disabled = true;
    const data = new FormData();
    data.append('image', file);
    data.append('alt', document.querySelector(type === 'cover' ? '#cover-image-alt' : '#inline-image-alt').value);
    try {
      const response = await fetch(editor.dataset.uploadUrl, {
        method: 'POST', body: data,
        headers: { 'X-CSRFToken': editor.querySelector('[name=csrfmiddlewaretoken]').value }
      });
      if (response.redirected) throw new Error('Your session expired. Sign in again to upload images.');
      let image;
      try { image = await response.json(); }
      catch { throw new Error('Upload failed. Please check your connection and try again.'); }
      if (!response.ok) throw new Error(image.error || 'The image could not be uploaded.');
      if (type === 'cover') {
        document.querySelector('#id_cover_image').value = image.id;
        const preview = document.querySelector('#cover-image-preview');
        preview.src = image.url; preview.alt = image.alt || 'Card image preview'; preview.hidden = false;
        document.querySelector('#remove-cover-image').hidden = false;
        status.textContent = 'Card image uploaded. Save the post to apply it.';
      } else {
        const body = document.querySelector('#id_body');
        const alt = (image.alt || 'Blog image').replace(/[\\\[\]]/g, '\\$&').replace(/[\r\n]+/g, ' ');
        body.setRangeText(`\n\n![${alt}](${image.url})\n\n`, body.selectionStart, body.selectionEnd, 'end');
        body.focus();
        status.textContent = 'Image inserted into Markdown. Save the post to keep your changes.';
      }
      markChanged();
    } catch (error) { status.textContent = error.message; }
    finally {
      uploadInputs.forEach(element => { element.disabled = false; });
      saveButton.disabled = false;
      input.value = '';
    }
  }));
  document.querySelector('#remove-cover-image').addEventListener('click', event => {
    document.querySelector('#id_cover_image').value = '';
    const preview = document.querySelector('#cover-image-preview');
    preview.hidden = true; preview.removeAttribute('src');
    event.target.hidden = true;
    document.querySelector('#cover-upload-status').textContent = 'Card image removed. Save the post to apply this change.';
    markChanged();
  });
  const slug = document.querySelector('#id_slug');
  document.querySelector('#id_title').addEventListener('input', event => {
    if (!slug.value || slug.dataset.auto === 'true') { slug.value = event.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 190); slug.dataset.auto = 'true'; }
  });
  slug.addEventListener('input', () => { slug.dataset.auto = 'false'; });
  document.querySelector('#preview-markdown').addEventListener('click', async event => {
    const output = document.querySelector('#markdown-output');
    event.target.disabled = true;
    try {
      const response = await fetch('/studio/markdown/', { method: 'POST', body: new FormData(editor), headers: { 'X-CSRFToken': editor.querySelector('[name=csrfmiddlewaretoken]').value } });
      if (!response.ok) throw new Error('Preview failed');
      output.innerHTML = (await response.json()).html; output.hidden = false;
    } catch { output.textContent = 'Preview could not load. Save your changes and try again.'; output.hidden = false; }
    finally { event.target.disabled = false; }
  });
}
