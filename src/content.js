/** Markdown is the only content source; this module has no DOM or application state. */
export function parseContent(text) {
  const lines = String(text || '').split(/\r?\n/);
  const categories = [];
  let current;
  function flush() {
    if (current?.quotes.length) {
      current.id = `category-${categories.length}`;
      categories.push(current);
    }
    current = null;
  }
  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim();
    if (/^#{1,2}\s/.test(trimmed)) {
      flush();
      current = { name: trimmed.replace(/^#{1,2}\s*/, ''), quotes: [] };
      continue;
    }
    const match = trimmed.match(/^(\d+)\.\s*(.*)$/);
    if (!match || !current) continue;
    let body = match[2];
    let j = i + 1;
    while (j < lines.length) {
      const next = lines[j].trim();
      if (!next || /^---+$/.test(next)) { body += '\n'; j++; continue; }
      if (/^#{1,2}\s/.test(next) || /^(\d+)\.\s*/.test(next)) break;
      body += '\n' + lines[j++];
    }
    // 列表项下的续行通常缩进 1-4 格，去掉后 > 引用块才能正确解析
    body = body.split('\n').map((line, index) => index ? line.replace(/^[ \t]{1,4}/, '') : line).join('\n');
    if (body.trim()) current.quotes.push({ num: match[1], body });
    i = j - 1;
  }
  flush();
  return categories;
}

export async function loadContent({ fetcher = globalThis.fetch, protocol = globalThis.location?.protocol } = {}) {
  if (protocol === 'file:') {
    throw new Error('请双击项目里的「打开网页.cmd」读取最新语录，或访问 GitHub Pages 网页');
  }
  const response = await fetcher(encodeURI('心灵鸡汤.md'), { cache: 'no-store' });
  if (!response.ok) throw new Error(`语录文件加载失败（HTTP ${response.status}）`);
  const categories = parseContent(await response.text());
  if (!categories.length) throw new Error('文件内容为空或格式不正确');
  return categories;
}
