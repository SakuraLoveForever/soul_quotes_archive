const assert = require('node:assert/strict');
const fs = require('node:fs');

async function check() {
  const { parseContent, loadContent } = await import('../src/content.js');
  let latest = '# Test\n1. First';
  const calls = [];
  const fetcher = async (url, options) => {
    calls.push({ url, options });
    return { ok: true, text: async () => latest };
  };
  const first = await loadContent({ fetcher, protocol: 'https:' });
  assert.equal(first[0].quotes[0].body, 'First');
  latest = '# Test\n42. Updated';
  const updated = await loadContent({ fetcher, protocol: 'https:' });
  assert.equal(updated[0].quotes[0].body, 'Updated');
  assert.equal(updated[0].quotes[0].num, '42', 'preserve source numbers');
  assert.equal(first[0].quotes[0].body, 'First', 'no shared parser state');
  assert.equal(calls.length, 2);
  assert.equal(decodeURI(calls[0].url), '心灵鸡汤.md', 'relative URL supports Pages subdirectories');
  assert.equal(calls[0].options.cache, 'no-store');
  assert.equal(calls[1].options.cache, 'no-store');
  await assert.rejects(loadContent({ protocol: 'https:', fetcher: async () => ({ ok: false, status: 404 }) }), /404/);
  await assert.rejects(loadContent({ protocol: 'https:', fetcher: async () => { throw Error('offline'); } }), /offline/);
  await assert.rejects(loadContent({ protocol: 'file:', fetcher: async () => { throw Error('must not fetch local files'); } }), /打开网页\.cmd/);
  for (const text of ['', 'malformed', '# Empty\n1.  \n# Also empty']) {
    await assert.rejects(loadContent({ protocol: 'https:', fetcher: async () => ({ ok: true, text: async () => text }) }), /文件内容为空/);
  }
  const fixture = parseContent('ignored\n# Empty\n\n## <Book>\r\n7. **First**\r\n   > [!note]\r\n   > preserved\r\n\r\n---\r\n99. Second\r\n# Other\r\n2. End');
  assert.deepEqual(fixture.map(category => [category.id, category.name, category.quotes.length]), [
    ['category-0', '<Book>', 2], ['category-1', 'Other', 1]
  ]);
  assert.match(fixture[0].quotes[0].body, /\*\*First\*\*\n> \[!note\]\n> preserved/);
  assert.equal(fixture[0].quotes[1].num, '99');
  const source = fs.readFileSync('心灵鸡汤.md', 'utf8');
  const real = parseContent(source);
  const headings = [...source.matchAll(/^#{1,2}\s+(.*)$/gm)].map(match => match[1].trim());
  assert.deepEqual(real.map(category => category.name), headings);
  const numberedLines = [...source.matchAll(/^[ \t]*\d+\.[^\S\n]*([\s\S]*?)(?=^[ \t]*(?:\d+\.|#{1,2}\s)|(?![\s\S]))/gm)]
    .filter(match => match[1].trim()).length;
  assert.equal(real.reduce((sum, category) => sum + category.quotes.length, 0), numberedLines);
  const large = parseContent('# Large\n' + Array.from({ length: 150 }, (_, index) => `${index + 1}. Quote ${index}`).join('\n'));
  assert.equal(large[0].quotes.length, 150, 'large categories must not be truncated');
  assert.equal(Object.hasOwn(real[0], 'open'), false, 'content model does not persist UI expansion state');
  console.log(`PASS: fresh Markdown, cache bypass, errors/file guidance, pure parser, source names/numbers/callouts; ${real.length} categories / ${numberedLines} quotes`);
}
check().catch(error => { console.error(error); process.exitCode = 1; });
