const CALLOUT_META = {
  note: '笔记', tip: '提示', info: '说明', warning: '注意', danger: '警告',
  success: '完成', question: '疑问', quote: '引用', important: '重要',
  abstract: '摘要', todo: '待办', example: '示例'
};

export function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[character]);
}

export function icon(name, className = '') {
  return `<svg class="${className}" width="18" height="18" aria-hidden="true"><use href="#i-${name}"/></svg>`;
}

function stripLeadingText(node, count) {
  let remaining = count;
  while (remaining > 0 && node.firstChild) {
    const child = node.firstChild;
    if (child.nodeType !== 3) break;
    if (child.textContent.length <= remaining) {
      remaining -= child.textContent.length;
      node.removeChild(child);
    } else {
      child.textContent = child.textContent.slice(remaining);
      remaining = 0;
    }
  }
}

export function renderMarkdown(markdown) {
  if (!window.marked) return escapeHtml(markdown).replace(/\r?\n/g, '<br>');
  const template = document.createElement('template');
  template.innerHTML = String(window.marked.parse(markdown)).trim();
  // 把 Obsidian 的 > [!note] 语法渲染成真正的 callout 卡片
  for (const quote of template.content.querySelectorAll('blockquote')) {
    const first = quote.firstElementChild;
    if (first?.tagName !== 'P') continue;
    const match = first.textContent.match(/^\s*\[!([A-Za-z]+)\][+-]?\s*/);
    if (!match) continue;
    const type = match[1].toLowerCase();
    stripLeadingText(first, match[0].length);
    while (first.firstChild && (first.firstChild.nodeName === 'BR' ||
      (first.firstChild.nodeType === 3 && !first.firstChild.textContent.trim()))) first.firstChild.remove();
    quote.classList.add('callout', `callout-${CALLOUT_META[type] ? type : 'note'}`);
    const title = document.createElement('div');
    title.className = 'callout-title';
    title.innerHTML = `${icon('quote', 'callout-icon')}<span>${escapeHtml(CALLOUT_META[type] || type)}</span>`;
    quote.prepend(title);
  }
  return template.innerHTML;
}

export function renderLibrary(categories) {
  document.getElementById('content').innerHTML = categories.map((category, index) => {
    const items = category.quotes.map((quote, quoteIndex) =>
      `<div class="quote-item" id="quote-${index}-${quoteIndex}" tabindex="-1">` +
      `<span class="quote-number" aria-hidden="true">${escapeHtml(quote.num)}</span>` +
      `<div class="quote-text">${renderMarkdown(quote.body)}</div>` +
      `<button type="button" class="copy-quote" aria-label="复制第 ${escapeHtml(quote.num)} 条语录" title="复制语录"></button></div>`).join('');
    return `<section class="category" id="section-${category.id}">` +
      `<h3><button type="button" class="category-header" id="title-${category.id}" aria-expanded="false" aria-controls="${category.id}">` +
      `<span class="category-index" aria-hidden="true">${String(index + 1).padStart(2, '0')}</span>` +
      `<span class="category-name">${escapeHtml(category.name)}</span>` +
      `<span class="category-preview" aria-hidden="true"></span>` +
      `<span class="category-count">${category.quotes.length} 条</span>${icon('chevron', 'chevron')}</button></h3>` +
      `<div class="quotes" id="${category.id}" aria-hidden="true" inert><div class="quotes-inner">${items}</div></div></section>`;
  }).join('');
  document.getElementById('toc').innerHTML = categories.map(category =>
    `<a class="toc-item" id="toc-${category.id}" href="#section-${category.id}" title="${escapeHtml(category.name)}">` +
    `<span class="toc-name">${escapeHtml(category.name)}</span><span class="toc-count">${category.quotes.length}</span></a>`).join('');
  const total = categories.reduce((sum, category) => sum + category.quotes.length, 0);
  document.getElementById('stats').innerHTML = `<span class="stat"><strong>${categories.length}</strong> 个分类</span>` +
    `<span class="stat-dot" aria-hidden="true"></span><span class="stat"><strong>${total}</strong> 条语录</span>`;
  document.getElementById('toc-total').textContent = String(categories.length).padStart(2, '0');
  // Search and previews use rendered readable text rather than Markdown syntax.
  return categories.flatMap((category, categoryIndex) => category.quotes.map((quote, quoteIndex) => {
    const element = document.getElementById(`quote-${categoryIndex}-${quoteIndex}`);
    const readable = element.querySelector('.quote-text').cloneNode(true);
    readable.querySelectorAll('.callout-title').forEach(title => title.remove());
    readable.querySelectorAll('br').forEach(br => br.replaceWith('\n'));
    // Detached innerText is not layout aware; textContent retains authored line breaks.
    const text = readable.textContent.trim();
    if (quoteIndex === 0) {
      document.querySelector(`#title-${category.id} .category-preview`).textContent = text.replace(/\s+/g, ' ').slice(0, 80);
    }
    return { categoryId: category.id, categoryName: category.name, number: quote.num, id: element.id, text };
  }));
}

export function renderError(error) {
  document.getElementById('content').innerHTML = `<div class="state error" role="alert">` +
    `<p>${escapeHtml(error?.message || '加载失败')}</p>` +
    '<p class="state-hint">本地请双击 <code>打开网页.cmd</code>（需安装 Python 3）；在线请确认 <code>心灵鸡汤.md</code> 已提交到 Pages 发布分支并完成部署。</p>' +
    '<button type="button" id="retry" class="tool-btn">重新加载</button></div>';
}
