import { loadContent } from './content.js';
import { renderLibrary, renderError, icon } from './render.js';
import { createReader } from './reader.js';
import { createSearch } from './search.js';

// Keep optional remote typography out of the critical rendering path.
const fontStyles = document.getElementById('reader-fonts');
const enableFonts = () => { fontStyles.media = 'all'; };
fontStyles.addEventListener('load', enableFonts, { once: true });
if (fontStyles.sheet) enableFonts();

const reader = createReader();
const search = createSearch(reader.navigate, reader.closeSidebar);
const content = document.getElementById('content');
const random = document.getElementById('random-quote');
const toast = document.getElementById('toast');
let records = [];
let toastTimer;
const copyTimers = new WeakMap();

function notify(message) {
  clearTimeout(toastTimer);
  toast.textContent = message;
  toast.classList.add('show');
  toastTimer = setTimeout(() => toast.classList.remove('show'), 3000);
}

async function refresh() {
  records = [];
  reader.mount([]);
  search.mount([]);
  random.disabled = true;
  document.getElementById('stats').textContent = '正在整理语录…';
  document.getElementById('toc-total').textContent = '—';
  document.getElementById('toc').innerHTML = '<p class="toc-empty">加载中…</p>';
  content.setAttribute('aria-busy', 'true');
  content.innerHTML = '<div class="state loading" role="status">正在加载语录…</div>';
  try {
    const categories = await loadContent();
    records = renderLibrary(categories);
    reader.mount(categories);
    search.mount(records);
    random.disabled = false;
  } catch (error) {
    document.getElementById('stats').textContent = '语录暂未加载';
    document.getElementById('toc').innerHTML = '<p class="toc-empty">目录暂不可用</p>';
    renderError(error);
  } finally {
    content.setAttribute('aria-busy', 'false');
  }
}

content.addEventListener('click', async event => {
  if (event.target.closest('#retry')) { refresh(); return; }
  const button = event.target.closest('.copy-quote');
  if (!button || button.disabled) return;
  const record = records.find(record => record.id === button.closest('.quote-item').id);
  clearTimeout(copyTimers.get(button));
  button.replaceChildren();
  button.setAttribute('aria-label', `复制第 ${record.number} 条语录`);
  button.disabled = true;
  try {
    await navigator.clipboard.writeText(record.text);
    button.innerHTML = icon('check');
    button.setAttribute('aria-label', '已复制语录');
    notify('语录已复制');
    copyTimers.set(button, setTimeout(() => {
      button.replaceChildren();
      button.setAttribute('aria-label', `复制第 ${record.number} 条语录`);
    }, 1800));
  } catch {
    notify('复制失败，请选中语录文字后手动复制');
  } finally {
    button.disabled = false;
  }
});
random.addEventListener('click', () => {
  if (!records.length) return;
  const record = records[Math.floor(Math.random() * records.length)];
  reader.navigate(record.categoryId, record.id);
});
refresh();
