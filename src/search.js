import { escapeHtml } from './render.js';

function excerpt(text, query) {
  const compact = text.replace(/\s+/g, ' ');
  const match = query ? compact.toLocaleLowerCase().indexOf(query) : -1;
  const start = Math.max(0, match - 36);
  const snippet = compact.slice(start, start + 150);
  const offset = match - start;
  const html = match < 0 ? escapeHtml(snippet) :
    escapeHtml(snippet.slice(0, offset)) + '<mark>' + escapeHtml(snippet.slice(offset, offset + query.length)) +
    '</mark>' + escapeHtml(snippet.slice(offset + query.length));
  return `${start ? '…' : ''}${html}${start + 150 < compact.length ? '…' : ''}`;
}

export function createSearch(navigate, closeSidebar) {
  const dialog = document.getElementById('search-dialog');
  const input = document.getElementById('search-input');
  const results = document.getElementById('search-results');
  const status = document.getElementById('search-status');
  const trigger = document.getElementById('search-trigger');
  let records = [];
  let visible = [];
  let active = 0;

  function highlight(index) {
    if (!visible.length) return;
    active = (index + visible.length) % visible.length;
    [...results.querySelectorAll('.search-result')].forEach((button, i) => button.classList.toggle('active', i === active));
  }
  function render() {
    const query = input.value.trim().toLocaleLowerCase();
    const matches = query ? records.filter(record => record.categoryName.toLocaleLowerCase().includes(query) ||
      record.text.toLocaleLowerCase().includes(query)) : records.filter((record, i, all) => i === 0 || record.categoryId !== all[i - 1].categoryId);
    visible = matches;
    status.textContent = query ? (matches.length ? `找到 ${matches.length} 条语录` : '没有找到匹配的语录') : '按作品开始，或输入你记得的一句话';
    results.innerHTML = visible.length ? visible.map((record, index) =>
      `<button type="button" class="search-result" data-result="${index}">` +
      `<span class="result-source">${escapeHtml(record.categoryName)} · ${escapeHtml(record.number)}</span>` +
      `<span class="result-snippet">${excerpt(record.text, query)}</span></button>`).join('') :
      '<div class="search-empty"><p>试试作品名，或更短的关键词。</p></div>';
    highlight(0);
    results.scrollTop = 0;
  }
  function open() {
    if (!records.length || dialog.open) return;
    closeSidebar();
    input.value = '';
    render();
    dialog.showModal();
    input.focus();
  }
  function choose(index) {
    const record = visible[index];
    if (!record) return;
    dialog.close();
    navigate(record.categoryId, record.id);
  }
  trigger.addEventListener('click', open);
  document.getElementById('search-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    const button = event.target.closest('.search-result');
    if (button) { choose(Number(button.dataset.result)); return; }
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
  input.addEventListener('input', event => { if (!event.isComposing) render(); });
  input.addEventListener('compositionend', render);
  results.addEventListener('focusin', event => {
    const button = event.target.closest('.search-result');
    if (button) highlight(Number(button.dataset.result));
  });
  dialog.addEventListener('keydown', event => {
    if (event.isComposing || event.keyCode === 229) return;
    if (event.key === 'Escape') {
      // Search inputs otherwise consume the first Escape to clear their value.
      event.preventDefault();
      dialog.close();
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const focused = event.target.closest('.search-result');
      const current = focused ? Number(focused.dataset.result) : active;
      highlight(focused || event.key === 'ArrowUp' ? current + (event.key === 'ArrowDown' ? 1 : -1) : current);
      results.querySelector(`[data-result="${active}"]`)?.focus();
    } else if (event.key === 'Enter' && event.target === input) {
      event.preventDefault();
      choose(active);
    }
  });
  document.addEventListener('keydown', event => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k' && !event.isComposing) {
      event.preventDefault();
      if (dialog.open) dialog.close();
      else open();
    }
  });
  return {
    mount(nextRecords) { records = nextRecords; trigger.disabled = records.length === 0; if (dialog.open) render(); }
  };
}
