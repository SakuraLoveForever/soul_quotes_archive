# Soul Quotes Archive · Design system

## 2026-12-12 · 月下藏书

本节是本次架构与 UI/UX 整体升级的当前设计基线；下文保留的 2026-12-03 记录用于说明历史决定。新的布局规则优先于旧的尺寸约定；原文、蕾姆素材、品牌标记、默认全部收起、原生滚动和减少动态效果仍保留。

### 视觉与布局

- 方向：月下藏书。深蓝夜景横卷作为扉页，安静的书目式分类作为正文；不引入后台、主题切换或框架迁移。
- 配色：背景 `#080f1a`，侧栏 `#0b1422`，阅读表面 `#101c2c`，文字 `#e5eef7`，次要文字 `#a0b2c8`，强调 `#a6d6ee`。正文使用不透明背景，插画只出现在扉页。
- 字体：沿用系统 UI 字体与 Noto Serif SC；中文主标题 40–44px，作品名 17px，正文 16–17px / 1.95。元信息使用小号系统字体和等宽数字，不用细字承担正文。
- 字体加载：远程 Google Fonts 不得阻塞首屏、本地 Markdown 请求或应用启动。字体样式以 `media="print"` 非阻塞加载，由应用在样式已到达后启用为 `all`；保留系统字体回退、原 URL 和 `display=swap`。
- 间距：基础 4px，常用 8 / 12 / 16 / 24 / 32px。固定侧栏 264px，主内容最大宽 1136px，左右留白随宽度变化。顶栏固定在文档顶部，目标分类预留 84px 跳转距离。
- 扉页：桌面约 286–306px 高，手机至少 304px；月湖背景、左侧暗色渐变保证文字对比度、右侧沿用原始透明蕾姆图片。背景为新增本地素材，不替换原始素材。超宽屏不再挤出独立人物栏。
- 分类：统一列表边界、低对比分隔线；两位分类序号、作品名、桌面首句节选、条数和向右箭头。展开时首句节选淡出并保留布局占位，避免与正文首句重复；减少动态效果时直接隐藏。展开后保留原编号与 Markdown 层级，并在每条语录末尾提供复制按钮。
- 圆角：控件 8–10px，主阅读表面 14px，扉页 18px。阴影仅用于浮层和主要按钮；不在每行叠加独立卡片阴影。
- 图标：沿用线性 SVG 体系；品牌使用原 Simple Icons 路径与纯图标链接。功能图标不用 emoji。品牌链接在移动端仍可操作。
- 可读性：目录与桌面首句节选约 14px，主要操作和统计 13–14px，条数与辅助信息通常不小于 12px。只允许扉页装饰性英文及品牌副标使用 8–10px。不使用重复英文装饰列表标题。
- 素材：`assets/moonlake.webp` 是本次生成的月湖背景，用本机 FFmpeg/libwebp 以 quality 89、compression_level 6 等尺寸转码；不替换 `assets/rem-hero.png`。人物桌面头饰上方留约 14px，手机贴底。

### 交互与状态

- 搜索：顶栏入口与 Ctrl/Cmd+K，原生 dialog，搜索作品或语录；明确初始提示、结果数与无结果状态，输入和关闭按钮有可见标签，支持键盘与 Escape。
- 入口：扉页提供随机阅读；列表标题右侧提供展开全部/收起全部。内容尚未加载时相关控件禁用，错误状态提供重试与本地启动指引。
- 目录：当前项有细竖线、背景和文字三重提示；较长作品名可截断，完整值仍保留在链接可访问名称中。移动端抽屉有关闭按钮、遮罩、焦点约束及 Escape 关闭。
- 目录跟随：当前分类改变时，仅最小调整目录自身 `scrollTop`，不移动阅读文档；打开移动目录、切回桌面时也应让当前项可见。当前分类未变时不抢夺用户对目录的手动滚动。
- 焦点与反馈：所有可操作元素有 2px 浅蓝焦点框。复制成功/失败通过状态浮层反馈；定位的语录有静态浅蓝高亮，不依赖短暂闪烁。
- 动效：沿用原可反转手风琴、轻量进入与目录反馈；不增加持续粒子、自动轮播或正文背景运动。减少动态效果时取消位移、过渡与平滑程序滚动。
- 响应式：880px 以下启用目录抽屉，560px 以下简化节选和快捷键标识；移动端保留品牌入口，页面跳转移入顶栏而非覆盖正文。不得有横向溢出。

### 实现与验收

复用原生 ES modules、CSS、Web Animations API、Clipboard API、dialog 和本地 marked.js，不增加构建步骤或运行时依赖。主要设计参考仍为 [UI UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill)。原生交互语义参考 [WAI Accordion](https://www.w3.org/WAI/ARIA/apg/patterns/accordion/) 和 [MDN dialog](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/dialog)；上游焦点回归参考 [Radix #2942](https://github.com/radix-ui/primitives/issues/2942)，不引入 React/Radix。

验收桌面 1440/1920、平板 820、移动端 390；检查实际截图、键盘、悬停/焦点/禁用、加载/空/错误、搜索定位、复制反馈、连续折叠、默认全关闭、减少动态效果和控制台。独立验收由协调者另行执行。

---

## Intent and scope

2026-12-03: 用户授权直接实现，要求「炫酷一点，保证流畅丝滑，不要影响阅读」。保留蕾姆深蓝单主题、插画、字体、内容、现有桌面与移动布局。增强动效和反馈，不重建站点，不增加业务功能。

## Existing visual system

- Background `#080e17`, surface `#0f1926`, hover `#13202f`; opaque reading cards keep text contrast stable.
- Text `#e2ecf7`, muted `#96adc6`, accent `#7ec8e3`, strong accent `#a8d8ea`.
- Existing system UI / Noto Serif SC typography; quote text 1.02rem / 1.9, no moving or distorting text during reading.
- Preserve current 272px sidebar, 880px drawer breakpoint, 560px compact layout, 1600px artwork layout.
- Existing 14px card, 10px quote-row corners and spacing remain. Extend existing SVG icon vocabulary only if needed.

## Motion direction

「深海微光」：明显、精致、有层次，但动效集中在进入和操作时。

- Entrance: restrained staggered opacity / translateY reveals, 420–600ms, travel at most 18px; only visible / entering cards, not all quote rows. Content remains immediately interactive.
- Ambient light: soft static blue / cyan radial halos; a finite opening light sweep is allowed. No perpetual particle canvas, cursor trails, flashing backgrounds, or continuous movement behind reading text.
- Hover / press: 160–220ms easing, at most 2px lift or subtle scale, edge glow and restrained header spotlight on fine pointers. Do not tilt or transform the whole reading card.
- Accordion: continuous open AND close, 280–360ms, interrupted interactions follow the latest input without stale callbacks; all categories start collapsed on every page load/reload; expansion happens only after user input.
- Navigation: animated current-item indicator or equivalent moving accent; native scrolling remains native (no scroll hijacking). A thin non-interactive reading-progress line may track document position.
- Mobile drawer: 280–360ms slide + scrim fade; focus / Escape / tap scrim / resize handling must agree with its visible state.
- Reduced motion: no entrance displacement, ambient motion, animated folding, spotlight following, or smooth programmatic scroll; all functions remain usable. Runtime preference changes finish/cancel active effects correctly.
- States: loading, empty/malformed content, HTTP failure, hover, active/disabled navigation controls and focus indicators must remain legible and stable.

## Implementation decision and reuse

Keep HTML + CSS + Vanilla JavaScript and the existing local marked.js. Use browser CSS transitions, Web Animations API where interruption needs it, IntersectionObserver for one-time entry, and one event-driven requestAnimationFrame scheduler for scroll/pointer updates. No idle JS animation loop and no extra runtime/CDN dependency.

Primary design reference: [UI UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill), particularly motion restraint, reduced motion, visible focus, and a coherent design system. Native platform reference: [Element.animate](https://developer.mozilla.org/en-US/docs/Web/API/Element/animate).

Candidates inspected on 2026-12-03 (GitHub displayed rounded stars; GitHub API returned 403 rate limiting, so latest substantive commit/release and archive status are **unverified**, not assumed):

| Candidate | Stars | License | Reusable capability / adaptation | Cost and decision |
| --- | --- | --- | --- | --- |
| [Motion](https://github.com/motiondivision/motion) | 36.0k | [MIT](https://raw.githubusercontent.com/motiondivision/motion/main/LICENSE.md) | Vanilla animate, stagger, scroll and springs; wire into existing accordion and lifecycle | Low integration, additional shipped dependency; preferred if native APIs prove insufficient, not needed for this scope |
| [Anime.js](https://github.com/juliangarnier/anime) | 75.4k | [MIT](https://raw.githubusercontent.com/juliangarnier/anime/master/LICENSE.md) | Timelines, SVG and interactive animation; custom DOM/state integration still needed | Medium integration relative to a single static page; capabilities beyond current need |
| [GSAP](https://github.com/greensock/GSAP) | 31.7k | Custom license; full terms unverified in this check | Timelines and ScrollTrigger; would require additional distributed library and own accessibility integration | Medium integration and licensing review; unnecessary for this scope, not adopted |

No upstream runtime source copied or installed. Existing native platform capabilities cover this work; no license redistribution or build tooling added.

## Observable acceptance

1. Visible, coherent entrance / ambient accent / hover feedback and animated open-close; text is fully readable at rest.
2. Rapid repeated toggles and expand/collapse-all settle to requested states. Closed contents have no keyboard focus targets. TOC targets and progress remain correct after layout changes.
3. Existing fresh Markdown fetch, all categories default-collapsed, callouts, all category / quote content, external links, navigation, file:// guidance and error handling preserved.
4. Desktop 1440×1000 and 1920×1080; mobile 390×844 and tablet 820×1000: no horizontal overflow, readable layout, working drawer. Keyboard and runtime reduced-motion checks pass.
5. Browser console has no application exceptions. Compare before/after same-browser frame timing and main-thread long tasks over toggling, expand-all and scrolling; disclose measurements, not an unsupported universal FPS guarantee.
6. Run Node loader regression and a repeatable real-browser interaction test. Inspect actual screenshots. Independent reviewer must return PASS for final candidate.

## Non-goals

No framework migration, server/backend changes, content editing, third-party analytics, deployment, commit/push, custom cursor, autoplay media, persistent particles, scroll interception, speculative fallbacks, or unrelated refactor.


## 2026-12-03 · Brand-link icon correction

User requested the original brand logos instead of decorative dots. The top-right Xiaohongshu, GitHub and Bilibili links now use the unmodified SVG paths from [Simple Icons](https://github.com/simple-icons/simple-icons), [CC0-1.0](https://github.com/simple-icons/simple-icons/blob/develop/LICENSE.md), fetched on 2026-12-03. SVGs are embedded locally; no package or remote runtime asset request is added. Xiaohongshu uses its source brand red `#FF2442` and a viewBox cropped only around the wordmark’s existing blank space for legibility; other logo colors retain the dark-theme treatment. Standard icon size is 18px; the wide Xiaohongshu wordmark is 30px. Visible link labels remain the accessible names; decorative SVGs are aria-hidden. Existing links, hover/press behavior and mobile visibility rules are unchanged.


## 2026-12-03 · Default category state

User requested every category to start collapsed. Remove the automatic first-category expansion from the existing loader, retaining the renderer’s existing collapsed/inert/aria-hidden state. Opening a category, TOC navigation and expand-all stay unchanged. Verify initial load, expansion followed by reload, keyboard activation and navigation. No persistence or new state layer is needed.



### Icon-only refinement

User requested no adjacent platform names. Top-right brand links are now icon-only, with 42×36px centered targets. The existing title tooltip is retained and aria-label supplies each link’s accessible name; SVG shapes and destination URLs are unchanged.
