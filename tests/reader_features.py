"""Feature checks mixed into the browser suite; no application test hooks are exposed."""
import pathlib


class ReaderFeatureChecks:
    def test_remote_fonts_do_not_block_content_or_paint(self):
        pending = []
        self.page.route('https://fonts.googleapis.com/**', lambda route: pending.append(route))
        try:
            self.page.goto(self.url, wait_until='domcontentloaded')
            self.page.wait_for_selector('.category')
            self.assertEqual(len(pending), 1, 'font stylesheet must still be pending')
            self.assertEqual(self.page.locator('#reader-fonts').get_attribute('media'), 'print')
            self.assertEqual(self.page.locator('.quote-item').count(), 60)
            self.assertTrue(self.page.locator('.category-header').first.is_visible())
            self.page.wait_for_function("performance.getEntriesByType('paint').length > 0")
        finally:
            for route in pending:
                route.fulfill(status=200, content_type='text/css', body='')
        self.page.wait_for_function("document.getElementById('reader-fonts').media === 'all'")

    def test_late_search_target_toc_visibility_without_page_scroll_side_effects(self):
        self.use_real_markdown()
        self.page.set_viewport_size({'width': 1440, 'height': 960})
        self.page.emulate_media(reduced_motion='reduce')
        self.load()
        name = self.page.locator('.category-name').last.inner_text()
        last_toc = self.page.locator('.toc-item').last
        category_id = last_toc.get_attribute('id').removeprefix('toc-')
        section = self.page.locator(f'#section-{category_id}')
        quote_id = section.locator('.quote-item').first.get_attribute('id')
        self.page.locator('#search-trigger').click()
        self.page.locator('#search-input').fill(name)
        self.page.keyboard.press('Enter')
        self.page.wait_for_selector(f'#{quote_id}.is-target')
        self.page.wait_for_function('''() => {
          const toc=document.getElementById('toc'), item=toc.querySelector('[aria-current]');
          if (!item) return false;
          const box=toc.getBoundingClientRect(), row=item.getBoundingClientRect();
          return row.top >= box.top - 1 && row.bottom <= box.bottom + 1;
        }''')
        self.assertEqual(last_toc.get_attribute('aria-current'), 'true')
        # Scroll the directory manually while leaving page position and active category untouched.
        document_position = self.page.evaluate('scrollY')
        self.page.locator('#toc').evaluate('el => el.scrollTop=0')
        self.page.evaluate("window.dispatchEvent(new Event('scroll'))")
        self.page.evaluate('() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))')
        self.assertEqual(self.page.locator('#toc').evaluate('el => el.scrollTop'), 0)
        self.assertAlmostEqual(self.page.evaluate('scrollY'), document_position, delta=1)
        self.page.set_viewport_size({'width': 390, 'height': 640})
        self.page.wait_for_function("innerWidth === 390 && document.getElementById('sidebar').inert")
        mobile_position = self.page.evaluate('scrollY')
        self.click('#menu-btn')
        self.page.wait_for_function('''() => {
          const toc=document.getElementById('toc'), item=toc.querySelector('[aria-current]');
          const box=toc.getBoundingClientRect(), row=item.getBoundingClientRect();
          return row.top >= box.top - 1 && row.bottom <= box.bottom + 1;
        }''')
        self.assertAlmostEqual(self.page.evaluate('scrollY'), mobile_position, delta=1)

    def test_search_keyboard_literal_input_selection_and_focus(self):
        self.load()
        self.page.locator('#search-trigger').focus()
        self.page.keyboard.press('Control+k')
        self.assertTrue(self.page.locator('#search-dialog').is_visible())
        self.assertTrue(self.page.locator('#search-input').evaluate('(el) => el === document.activeElement'))
        self.page.locator('#search-input').fill('QUOTE 2-8')
        self.assertEqual(self.page.locator('.search-result').count(), 1)
        self.page.locator('#search-input').evaluate("el => el.dispatchEvent(new KeyboardEvent('keydown', {key:'Enter',isComposing:true,bubbles:true}))")
        self.assertTrue(self.page.locator('#search-dialog').is_visible(), 'IME confirmation must not navigate')
        self.page.keyboard.press('Enter')
        self.aligned('#quote-2-7', 100)
        self.assertTrue(self.page.locator('#quote-2-7').evaluate('(el) => el === document.activeElement'))
        self.assertEqual(self.page.locator('.quote-item.is-target').count(), 1)
        self.assertEqual(self.page.locator('#title-category-2').get_attribute('aria-expanded'), 'true')
        self.page.locator('#search-trigger').click()
        self.page.locator('#search-input').fill('<img src=x onerror=alert(1)>')
        self.assertEqual(self.page.locator('.search-result').count(), 0)
        self.assertEqual(self.page.locator('#search-results img').count(), 0)
        self.page.keyboard.press('Escape')
        self.assertFalse(self.page.locator('#search-dialog').is_visible())
        self.assertTrue(self.page.locator('#search-trigger').evaluate('(el) => el === document.activeElement'))
        self.page.locator('#search-trigger').click()
        self.page.locator('#search-input').fill('Category 3')
        self.assertEqual(self.page.locator('.search-result').count(), 15)
        self.page.keyboard.press('ArrowDown')
        self.page.keyboard.press('ArrowDown')
        self.page.keyboard.press('Enter')
        self.aligned('#quote-3-1', 100)
        self.assertTrue(self.page.locator('#quote-3-1').evaluate('(el) => el === document.activeElement'))

    def test_search_mobile_modal_no_stacked_drawer_and_reduced_motion_focus(self):
        self.page.set_viewport_size({'width': 390, 'height': 844})
        self.page.emulate_media(reduced_motion='reduce')
        self.load()
        self.click('#menu-btn')
        self.page.keyboard.press('Control+k')
        self.assertEqual(self.page.locator('#menu-btn').get_attribute('aria-expanded'), 'false')
        self.assertFalse(self.page.locator('main').evaluate('(el) => el.inert'))
        self.page.locator('#search-input').fill('Quote 1-3')
        self.page.keyboard.press('Enter')
        self.aligned('#quote-1-2', 100)
        self.assertTrue(self.page.locator('#quote-1-2').evaluate('(el) => el === document.activeElement'))
        self.page.locator('#search-trigger').click()
        self.page.mouse.click(2, 2)
        self.assertFalse(self.page.locator('#search-dialog').is_visible())
        self.assertTrue(self.page.locator('#search-trigger').evaluate('(el) => el === document.activeElement'))
        self.click('#menu-btn')
        self.click('#sidebar .brand')
        self.assertEqual(self.page.locator('#menu-btn').get_attribute('aria-expanded'), 'false')
        self.assertFalse(self.page.locator('main').evaluate('(el) => el.inert'))
        self.assertAlmostEqual(self.page.evaluate('scrollY'), 0, delta=2)

    def test_search_full_category_and_last_navigation(self):
        self.use_markdown('# Many\n' + '\n'.join(f'{i}. Searchable quote {i}' for i in range(1, 96)))
        self.load()
        self.page.locator('#search-trigger').click()
        self.page.locator('#search-input').fill('Many')
        self.assertEqual(self.page.locator('.search-result').count(), 95, 'no permanent search result truncation')
        self.page.keyboard.press('Escape')
        self.use_real_markdown()
        self.load()
        self.page.emulate_media(reduced_motion='reduce')
        source = self.page.locator('.category-name').first.inner_text()
        expected = self.page.locator('.category').first.locator('.quote-item').count()
        self.page.locator('#search-trigger').click()
        self.page.locator('#search-input').fill(source)
        sources = self.page.locator('.result-source').all_text_contents()
        self.assertEqual(sum(text.startswith(source + ' · ') for text in sources), expected)
        self.page.keyboard.press('Escape')
        last_id = self.page.locator('.toc-item').last.get_attribute('id')
        self.click(f'#{last_id}')
        self.at_bottom()
        self.assertEqual(self.page.locator(f'#{last_id}').get_attribute('aria-current'), 'true')

    def test_copy_success_failure_and_random_quote(self):
        self.page.add_init_script("window.copied=[]; Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>window.copied.push(text)},configurable:true})")
        self.load()
        self.click('#title-category-0')
        self.finish()
        button = self.page.locator('#quote-0-0 .copy-quote')

        def assert_normal_icon():
            self.assertTrue(button.is_visible())
            appearance = button.evaluate('''el => {
              const style=getComputedStyle(el,'::before');
              return {empty:el.matches(':empty'), children:el.childNodes.length,
                mask:style.maskImage, width:parseFloat(style.width), height:parseFloat(style.height),
                display:style.display, content:style.content};
            }''')
            self.assertTrue(appearance['empty'])
            self.assertEqual(appearance['children'], 0, 'ordinary copy buttons contain no SVG or whitespace nodes')
            self.assertNotEqual(appearance['mask'], 'none')
            self.assertNotEqual(appearance['display'], 'none')
            self.assertNotIn(appearance['content'], ['none', 'normal'])
            self.assertGreater(appearance['width'], 0)
            self.assertGreater(appearance['height'], 0)
            self.assertIn('复制第', button.get_attribute('aria-label'))
            self.assertEqual(button.get_attribute('title'), '复制语录')

        assert_normal_icon()
        self.click('#quote-0-0 .copy-quote')
        self.page.wait_for_function('window.copied.length === 1')
        copied = self.page.evaluate('window.copied[0]')
        self.assertIn('Preserved callout.', copied)
        self.assertNotIn('笔记', copied)
        self.assertNotIn('复制', copied)
        self.assertIn('已复制', self.page.locator('#toast').inner_text())
        self.assertEqual(button.locator('use').get_attribute('href'), '#i-check')
        self.assertEqual(button.get_attribute('aria-label'), '已复制语录')
        self.page.evaluate("Object.defineProperty(navigator,'clipboard',{value:{writeText:async()=>{throw Error('denied')}},configurable:true})")
        self.click('#quote-0-0 .copy-quote')
        self.page.wait_for_function("document.getElementById('toast').textContent.includes('复制失败')")
        assert_normal_icon()
        self.page.evaluate("Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>window.copied.push(text)},configurable:true})")
        self.click('#quote-0-0 .copy-quote')
        self.page.wait_for_function('window.copied.length === 2')
        self.assertEqual(button.locator('use').get_attribute('href'), '#i-check')
        self.page.wait_for_function("document.querySelector('#quote-0-0 .copy-quote').matches(':empty')")
        assert_normal_icon()
        self.click('#random-quote')
        self.page.wait_for_selector('.quote-item.is-target')
        self.assertTrue(self.page.locator('.quote-item.is-target').evaluate('(el) => el === document.activeElement'))

    def test_missing_marked_and_local_file_guidance(self):
        self.page.route('**/marked.min.js', lambda route: route.fulfill(status=200, content_type='application/javascript', body=''))
        self.load()
        self.click('#title-category-0')
        self.finish()
        self.assertIn('[a focusable link]', self.page.locator('#quote-0-0 .quote-text').inner_text())
        self.assertEqual(self.page.locator('#quote-0-0 .quote-text a').count(), 0)
        # file:// blocks ES modules; the static shell must explain how to run locally.
        self.page.goto((pathlib.Path(__file__).resolve().parents[1] / 'index.html').as_uri(), wait_until='domcontentloaded')
        self.assertIn('打开网页.cmd', self.page.locator('body').inner_text())
