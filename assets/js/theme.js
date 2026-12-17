(() => {
  const root = document.documentElement;
  const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const scrollBehavior = prefersReducedMotion ? 'auto' : 'smooth';

  const safeStorage = {
    get(key) {
      try { return localStorage.getItem(key); } catch (_) { return null; }
    },
    set(key, value) {
      try { localStorage.setItem(key, value); } catch (_) { /* Storage may be disabled. */ }
    },
    remove(key) {
      try { localStorage.removeItem(key); } catch (_) { /* Storage may be disabled. */ }
    }
  };

  const escapeHTML = (str) => String(str ?? '').replace(/[&<>'"]/g, tag => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;'
  }[tag] || tag));

  // 在原始文本上匹配后再逐段转义，避免高亮破坏 &amp; 等 HTML 实体
  const highlightText = (text, query) => {
    const source = String(text ?? '');
    const term = String(query ?? '').trim();
    if (!term) return escapeHTML(source);
    const regex = new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
    let result = '';
    let lastIndex = 0;
    let match;
    while ((match = regex.exec(source)) !== null) {
      if (!match[0]) { regex.lastIndex++; continue; }
      result += escapeHTML(source.slice(lastIndex, match.index));
      result += `<mark>${escapeHTML(match[0])}</mark>`;
      lastIndex = match.index + match[0].length;
    }
    return result + escapeHTML(source.slice(lastIndex));
  };

  // Share one index request between the search page and Spotlight. Retry failures.
  let searchIndexPromise;
  const searchableText = new WeakMap();
  window.youshuSearch = {
    load() {
      if (!searchIndexPromise) {
        searchIndexPromise = fetch('/index.json').then(response => {
          if (!response.ok) throw new Error('Search index unavailable');
          return response.json();
        }).catch(error => {
          searchIndexPromise = null;
          throw error;
        });
      }
      return searchIndexPromise;
    },
    matches(doc, query) {
      let fields = searchableText.get(doc);
      if (!fields) {
        fields = [doc.title || '', doc.snippet || '', doc.content || '', ...(doc.tags || [])]
          .map(value => (value || '').toLowerCase());
        searchableText.set(doc, fields);
      }
      return fields.some(value => value.includes(query));
    },
    escapeHTML,
    highlight: highlightText
  };

  // Coalesce bursts of events into one update before the next paint.
  const onAnimationFrame = callback => {
    let pending = false;
    return () => {
      if (pending) return;
      pending = true;
      requestAnimationFrame(() => {
        pending = false;
        callback();
      });
    };
  };

  // 1. Theme switcher with smooth transition
  const button = document.querySelector('.theme-toggle');
  const updateThemeColorMeta = (dark) => {
    const meta = document.getElementById('theme-color-meta');
    if (meta) meta.setAttribute('content', dark ? '#111317' : '#f7f8fa');
  };
  if (button) {
    const updateButton = () => {
      const dark = root.dataset.theme === 'dark';
      button.setAttribute('aria-pressed', String(dark));
      button.setAttribute('aria-label', dark ? '切换为白天模式' : '切换为夜间模式');
      button.querySelector('.theme-icon').textContent = dark ? '☀' : '☾';
      button.querySelector('.theme-label').textContent = dark ? '白天' : '夜间';
      updateThemeColorMeta(dark);
    };

    const switchTheme = () => {
      const theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
      root.dataset.theme = theme;
      root.classList.toggle('dark-mode', theme === 'dark');
      document.body.classList.toggle('dark-mode', theme === 'dark');
      safeStorage.set('xin-theme', theme);
      updateButton();

      // Sync theme to Giscus iframe
      const giscusFrame = document.querySelector('iframe.giscus-frame');
      if (giscusFrame && giscusFrame.contentWindow) {
        giscusFrame.contentWindow.postMessage(
          { giscus: { setConfig: { theme: theme === 'dark' ? 'noborder_gray' : 'light' } } },
          'https://giscus.app'
        );
      }
    };

    button.addEventListener('click', () => {
      switchTheme();
    });

    updateButton();
  }

  // 非 macOS 平台将快捷键提示从 ⌘K 切换为 Ctrl K
  const isMacLike = /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent || '');
  if (!isMacLike) {
    document.querySelectorAll('.header-search-kbd').forEach(kbd => {
      kbd.textContent = 'Ctrl K';
    });
  }

  // 2. Reading Progress Bar (缓存文档高度，避免滚动时反复触发布局计算)
  const progressBar = document.getElementById('reading-progress');
  let progressMax = 0;
  const updateProgress = () => {
    if (!progressBar) return;
    if (progressMax > 10) {
      const progress = (window.scrollY / progressMax) * 100;
      progressBar.style.width = `${Math.min(100, Math.max(0, progress))}%`;
    } else {
      progressBar.style.width = '0%';
    }
  };
  const measureProgress = () => {
    if (!progressBar) return;
    progressMax = document.documentElement.scrollHeight - window.innerHeight;
    updateProgress();
  };

  // 3. Smooth Back to Top
  const btt = document.getElementById('back-to-top');
  let bttVisible = false;
  const updateBackToTop = () => {
    if (!btt) return;
    const shouldShow = window.scrollY > 320;
    if (shouldShow === bttVisible) return;
    bttVisible = shouldShow;
    btt.classList.toggle('is-visible', shouldShow);
  };

  if (progressBar) {
    measureProgress();
    window.addEventListener('load', measureProgress, { once: true });
    if ('ResizeObserver' in window) {
      const progressObserver = new ResizeObserver(onAnimationFrame(measureProgress));
      progressObserver.observe(document.body);
    } else {
      window.addEventListener('resize', onAnimationFrame(measureProgress), { passive: true });
    }
  }

  window.addEventListener('scroll', onAnimationFrame(() => {
    updateProgress();
    updateBackToTop();
  }), { passive: true });

  if (btt) {
    btt.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: scrollBehavior });
    });
  }

  // 4. Mobile Menu Click Outside / Escape to Close
  const mobileMenu = document.querySelector('.mobile-menu');
  if (mobileMenu) {
    document.addEventListener('click', (e) => {
      if (mobileMenu.open && !mobileMenu.contains(e.target)) {
        mobileMenu.removeAttribute('open');
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && mobileMenu.open) {
        mobileMenu.removeAttribute('open');
      }
    });

    // Close when clicking nav items inside
    mobileMenu.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => {
        mobileMenu.removeAttribute('open');
      });
    });
  }

  // 5. Code Block Enhancement (Window Dots, Lang Badge & Copy)
  const codeBlocks = document.querySelectorAll('.post-content pre');
  codeBlocks.forEach(pre => {
    if (pre.querySelector('.code-copy-btn')) return;

    // Detect language from code class
    const codeEl = pre.querySelector('code');
    let lang = 'CODE';
    if (codeEl) {
      const langClass = Array.from(codeEl.classList).find(c => c.startsWith('language-') || c.startsWith('lang-'));
      if (langClass) {
        lang = langClass.replace(/^(language-|lang-)/, '').toUpperCase().slice(0, 24);
      }
    }

    // Create Header Bar
    const headerBar = document.createElement('div');
    headerBar.className = 'code-window-header';
    headerBar.innerHTML = `
      <div class="code-window-dots" aria-hidden="true">
        <span class="code-dot dot-red"></span>
        <span class="code-dot dot-yellow"></span>
        <span class="code-dot dot-green"></span>
        <span class="code-window-lang">${escapeHTML(lang)}</span>
      </div>
    `;
    pre.insertBefore(headerBar, pre.firstChild);

    // Copy Button
    const copyBtn = document.createElement('button');
    copyBtn.className = 'code-copy-btn';
    copyBtn.type = 'button';
    copyBtn.setAttribute('aria-label', '复制代码');
    copyBtn.innerHTML = '<span class="copy-icon" aria-hidden="true"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg></span><span class="copy-text">复制</span>';

    copyBtn.addEventListener('click', async () => {
      const codeElement = pre.querySelector('code') || pre;
      const textToCopy = (codeElement.innerText || '').replace(/\n\n$/, '');

      try {
        await navigator.clipboard.writeText(textToCopy);
        copyBtn.classList.add('is-copied');
        copyBtn.innerHTML = '<span class="copy-icon" aria-hidden="true">✓</span><span class="copy-text">已复制</span>';
        setTimeout(() => {
          copyBtn.classList.remove('is-copied');
          copyBtn.innerHTML = '<span class="copy-icon" aria-hidden="true"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg></span><span class="copy-text">复制</span>';
        }, 2000);
      } catch (err) {
        copyBtn.querySelector('.copy-text').textContent = '失败';
        setTimeout(() => {
          copyBtn.querySelector('.copy-text').textContent = '复制';
        }, 2000);
      }
    });

    pre.style.position = 'relative';
    pre.appendChild(copyBtn);
  });

  // 6. Article Images Spotlight / Zoom Lightbox
  const articleImages = document.querySelectorAll('.post-content img:not(.avatar)');
  if (articleImages.length > 0) {
    let lastZoomTrigger = null;
    let overlay = document.getElementById('image-zoom-overlay');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'image-zoom-overlay';
      overlay.className = 'image-zoom-overlay';
      overlay.setAttribute('role', 'dialog');
      overlay.setAttribute('aria-modal', 'true');
      overlay.setAttribute('aria-label', '图片预览');
      overlay.innerHTML = `
        <div class="zoom-backdrop"></div>
        <div class="zoom-content">
          <img class="zoom-img" alt="" decoding="async" />
          <p class="zoom-caption"></p>
        </div>
        <button class="zoom-close-btn" type="button" aria-label="关闭预览">×</button>
      `;
      document.body.appendChild(overlay);
    }

    const zoomImg = overlay.querySelector('.zoom-img');
    const zoomCaption = overlay.querySelector('.zoom-caption');
    const zoomCloseBtn = overlay.querySelector('.zoom-close-btn');
    const closeZoom = () => {
      if (!overlay.classList.contains('is-active')) return;
      overlay.classList.remove('is-active');
      document.body.classList.remove('is-zoomed');
      // 释放大图缓存，避免关闭后仍占用内存
      if (zoomImg) zoomImg.removeAttribute('src');
      if (lastZoomTrigger && typeof lastZoomTrigger.focus === 'function') {
        lastZoomTrigger.focus({ preventScroll: true });
      }
      lastZoomTrigger = null;
    };

    overlay.addEventListener('click', (e) => {
      if (!e.target.closest('.zoom-img')) {
        closeZoom();
      }
    });

    overlay.addEventListener('keydown', (e) => {
      if (e.key === 'Tab') {
        e.preventDefault();
        if (zoomCloseBtn) zoomCloseBtn.focus({ preventScroll: true });
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && overlay.classList.contains('is-active')) {
        closeZoom();
      }
    });

    const openZoom = (img) => {
      if (!zoomImg) return;
      lastZoomTrigger = img;
      zoomImg.src = img.currentSrc || img.src;
      zoomImg.alt = img.alt || '文章配图';
      if (zoomCaption) zoomCaption.textContent = img.alt || '';
      overlay.classList.add('is-active');
      document.body.classList.add('is-zoomed');
      const focusClose = () => {
        if (overlay.classList.contains('is-active') && zoomCloseBtn) {
          zoomCloseBtn.focus({ preventScroll: true });
        }
      };
      focusClose();
      requestAnimationFrame(focusClose);
      setTimeout(focusClose, 60);
    };

    articleImages.forEach(img => {
      if (img.closest('a')) return;

      img.classList.add('zoomable-image');
      img.tabIndex = 0;
      img.setAttribute('role', 'button');
      img.setAttribute('aria-label', img.alt ? `放大查看图片：${img.alt}` : '放大查看图片');
      img.addEventListener('click', () => openZoom(img));
      img.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openZoom(img);
        }
      });
    });
  }

  // 7. Table of Contents (TOC) Scroll Spy
  const tocContainer = document.querySelector('.post-toc-content, .post-toc-mobile .post-toc-content');
  if (tocContainer) {
    const tocLinks = Array.from(document.querySelectorAll('.post-toc-content a'));
    const headingMap = new Map();
    tocLinks.forEach(link => {
      const href = link.getAttribute('href');
      if (!href || !href.startsWith('#')) return;
      let id;
      try { id = decodeURIComponent(href.slice(1)); } catch (_) { id = href.slice(1); }
      if (!headingMap.has(id)) {
        const el = document.getElementById(id);
        if (el) headingMap.set(id, el);
      }
    });
    const headings = Array.from(headingMap.entries());

    if (headings.length > 0) {
      let activeId = null;
      let headingTops = [];
      const decodeHrefId = (href) => {
        if (!href || !href.startsWith('#')) return '';
        try { return decodeURIComponent(href.slice(1)); } catch (_) { return href.slice(1); }
      };
      const measureToc = () => {
        const scrollTop = window.scrollY || window.pageYOffset || 0;
        headingTops = headings.map(([id, el]) => ({
          id,
          top: el.getBoundingClientRect().top + scrollTop
        }));
      };
      const setActiveToc = (id) => {
        if (id === activeId) return;
        activeId = id;
        tocLinks.forEach(link => {
          link.classList.toggle('is-active', decodeHrefId(link.getAttribute('href')) === id);
        });
        const activeDesktopLink = document.querySelector('.post-toc .post-toc-content a.is-active');
        if (activeDesktopLink) {
          const parent = activeDesktopLink.closest('.post-toc');
          if (parent) {
            const linkRect = activeDesktopLink.getBoundingClientRect();
            const parentRect = parent.getBoundingClientRect();
            if (linkRect.top < parentRect.top + 12 || linkRect.bottom > parentRect.bottom - 12) {
              parent.scrollTop += (linkRect.top - parentRect.top) - (parent.clientHeight / 2);
            }
          }
        }
      };
      const updateTocSpy = () => {
        const scrollY = (window.scrollY || window.pageYOffset || 0) + 130;
        let currentId = null;
        for (let i = 0; i < headingTops.length; i++) {
          if (headingTops[i].top <= scrollY) currentId = headingTops[i].id;
          else break;
        }
        if (currentId) setActiveToc(currentId);
      };

      window.addEventListener('scroll', onAnimationFrame(updateTocSpy), { passive: true });
      window.addEventListener('resize', onAnimationFrame(() => { measureToc(); updateTocSpy(); }), { passive: true });
      window.addEventListener('load', () => { measureToc(); updateTocSpy(); }, { once: true });
      const postContent = document.querySelector('.post-content');
      if (postContent) {
        postContent.addEventListener('load', onAnimationFrame(() => { measureToc(); updateTocSpy(); }), true);
      }
      measureToc();
      updateTocSpy();
    }
  }

  const spotlightModal = document.getElementById('spotlight-modal');
  const spotlightInput = document.getElementById('spotlight-input');
  const spotlightResults = document.getElementById('spotlight-results');
  const spotlightStatus = document.getElementById('spotlight-status');
  const spotlightFilters = document.getElementById('spotlight-filters');
  const spotlightBody = document.querySelector('.spotlight-body');
  let searchDocuments = null;
  let activeIndex = -1;
  let isKeyboardNavigating = false;
  let lastMouseX = -1;
  let lastMouseY = -1;
  let currentFilter = 'all';
  let lastFocusedBeforeSpotlight = null;
  let lastSpotlightQuery = null;

  const highlightMatch = (text, query) => window.youshuSearch.highlight(text, query);

  const countDocuments = (docs) => {
    const counts = { all: docs.length, posts: 0, diary: 0, gallery: 0 };
    docs.forEach(doc => {
      if (Object.prototype.hasOwnProperty.call(counts, doc.section)) counts[doc.section] += 1;
    });
    return counts;
  };

  const parseQueryScope = (rawQuery) => {
    let scope = null;
    let cleanQuery = (rawQuery || '').trim();

    const prefixMatch = cleanQuery.match(/^([@#]|in:|type:)(日记|文章|相册|diary|posts?|gallery)(?:\s+(.*)|$)/i);
    if (prefixMatch) {
      const typeStr = prefixMatch[2].toLowerCase();
      if (typeStr === '日记' || typeStr === 'diary') scope = 'diary';
      else if (typeStr === '文章' || typeStr === 'post' || typeStr === 'posts') scope = 'posts';
      else if (typeStr === '相册' || typeStr === 'gallery') scope = 'gallery';
      cleanQuery = (prefixMatch[3] || '').trim();
    }

    return { scope, cleanQuery };
  };

  const updateFilterUI = (activeScope) => {
    if (!spotlightFilters) return;
    spotlightFilters.querySelectorAll('.spotlight-filter-btn').forEach(btn => {
      const isTarget = btn.dataset.filter === activeScope;
      btn.classList.toggle('is-active', isTarget);
      btn.setAttribute('aria-selected', isTarget ? 'true' : 'false');
    });
  };

  const updateFilterCounts = (counts) => {
    if (!spotlightFilters) return;
    spotlightFilters.querySelectorAll('.filter-count').forEach(span => {
      const filterKey = span.dataset.countFor;
      if (filterKey && typeof counts[filterKey] === 'number') {
        span.textContent = counts[filterKey] > 0 ? counts[filterKey] : '';
      } else {
        span.textContent = '';
      }
    });
  };

  const renderSpotlightInitial = () => {
    if (!spotlightResults) return;
    spotlightResults.innerHTML = `
      <div class="spotlight-state-empty">
        <span class="spotlight-empty-spark">✦</span>
        <p>输入关键词实时检索 · Tab 切换分类 · 支持 @日记 快速指定</p>
      </div>
    `;
    activeIndex = -1;
  };

  const setSpotlightBackgroundInert = (inert) => {
    document.querySelectorAll('header.header, main, footer.footer, #back-to-top').forEach(el => {
      if ('inert' in el) el.inert = inert;
    });
  };

  const openSpotlight = async (trigger) => {
    if (!spotlightModal) return;
    lastFocusedBeforeSpotlight = trigger || document.activeElement;
    spotlightModal.classList.add('is-open');
    spotlightModal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('is-modal-open');
    setSpotlightBackgroundInert(true);
    isKeyboardNavigating = false;
    lastMouseX = -1;
    lastMouseY = -1;
    currentFilter = 'all';
    updateFilterUI('all');
    if (spotlightInput) {
      spotlightInput.value = '';
      spotlightInput.focus({ preventScroll: true });
      requestAnimationFrame(() => {
        if (spotlightModal.classList.contains('is-open')) spotlightInput.focus({ preventScroll: true });
      });
    }
    renderSpotlightInitial();

    if (!searchDocuments) {
      if (spotlightStatus) spotlightStatus.textContent = '加载索引...';
      try {
        searchDocuments = await window.youshuSearch.load();
        if (spotlightStatus) spotlightStatus.textContent = `${searchDocuments.length} 篇内容已就绪`;
        updateFilterCounts(countDocuments(searchDocuments));
        if (spotlightInput && spotlightInput.value.trim()) {
          performSearch(spotlightInput.value);
        }
      } catch (_) {
        if (spotlightStatus) spotlightStatus.textContent = '索引异常';
      }
    } else {
      updateFilterCounts(countDocuments(searchDocuments));
    }
  };

  const closeSpotlight = () => {
    if (!spotlightModal) return;
    spotlightModal.classList.remove('is-open');
    spotlightModal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('is-modal-open');
    setSpotlightBackgroundInert(false);
    activeIndex = -1;
    isKeyboardNavigating = false;
    if (lastFocusedBeforeSpotlight && typeof lastFocusedBeforeSpotlight.focus === 'function') {
      lastFocusedBeforeSpotlight.focus({ preventScroll: true });
    }
    lastFocusedBeforeSpotlight = null;
  };

  const scrollToActiveItem = (item) => {
    if (!item) return;
    const body = spotlightBody || document.querySelector('.spotlight-body');
    if (!body) return;

    const bodyRect = body.getBoundingClientRect();
    const itemRect = item.getBoundingClientRect();

    if (itemRect.top < bodyRect.top) {
      body.scrollTop -= (bodyRect.top - itemRect.top + 6);
    } else if (itemRect.bottom > bodyRect.bottom) {
      body.scrollTop += (itemRect.bottom - bodyRect.bottom + 6);
    }
  };

  const updateActiveItem = (items) => {
    if (!items || items.length === 0) return;
    const currentActive = spotlightResults ? spotlightResults.querySelector('.spotlight-item.is-active') : null;
    if (currentActive) {
      currentActive.classList.remove('is-active');
    }
    const targetItem = items[activeIndex];
    if (targetItem) {
      targetItem.classList.add('is-active');
      scrollToActiveItem(targetItem);
    }
  };

  const renderResultsList = (matches, queryTerm, emptyMessage) => {
    if (!spotlightResults) return;

    if (matches.length === 0) {
      spotlightResults.innerHTML = emptyMessage || `
        <div class="spotlight-state-empty">
          <span class="spotlight-empty-spark">🪐</span>
          <p>未找到相关内容</p>
        </div>
      `;
      activeIndex = -1;
      return;
    }

    activeIndex = 0;
    const body = spotlightBody || document.querySelector('.spotlight-body');
    if (body) body.scrollTop = 0;

    spotlightResults.innerHTML = matches.map((item, idx) => {
      const isDiary = item.section === 'diary';
      const isGallery = item.section === 'gallery';
      const sectionBadge = isDiary ? '日记' : (isGallery ? (item.category ? `相册 · ${item.category}` : '相册') : (item.section === 'posts' ? '文章' : '页面'));
      const badgeClass = isDiary ? 'badge-diary' : (isGallery ? 'badge-gallery' : 'badge-post');
      const timeDisplay = isGallery ? (item.date || '') : `${item.year ? item.year + '-' : ''}${item.date || ''}`;
      const titleHTML = queryTerm ? highlightMatch(item.title || '', queryTerm) : escapeHTML(item.title || '');
      const snippetHTML = item.snippet ? (queryTerm ? highlightMatch(item.snippet, queryTerm) : escapeHTML(item.snippet)) : '';
      return `
        <a class="spotlight-item${idx === 0 ? ' is-active' : ''}" href="${escapeHTML(item.url)}" data-index="${idx}">
          <div class="spotlight-item-header">
            <span class="spotlight-badge ${badgeClass}">${escapeHTML(sectionBadge)}</span>
            <span class="spotlight-item-title">${titleHTML}</span>
            <time class="spotlight-item-date">${escapeHTML(timeDisplay)}</time>
          </div>
          ${snippetHTML ? `<p class="spotlight-item-snippet">${snippetHTML}</p>` : ''}
        </a>
      `;
    }).join('');
  };

  const performSearch = (query) => {
    if (!spotlightResults) return;
    lastSpotlightQuery = query;

    const { scope: parsedScope, cleanQuery } = parseQueryScope(query);
    const effectiveScope = parsedScope || currentFilter || 'all';

    if (parsedScope && currentFilter !== parsedScope) {
      currentFilter = parsedScope;
    }
    updateFilterUI(effectiveScope);

    if (!searchDocuments) {
      spotlightResults.innerHTML = '<div class="spotlight-state-empty"><p>索引加载中，请稍候...</p></div>';
      return;
    }

    if (!cleanQuery) {
      if (spotlightStatus) spotlightStatus.textContent = `${searchDocuments.length} 篇内容已就绪`;
      if (effectiveScope !== 'all') {
        const scopedDocs = searchDocuments.filter(d => d.section === effectiveScope);
        updateFilterCounts(countDocuments(searchDocuments));
        renderResultsList(scopedDocs.slice(0, 30), '', '');
        return;
      }
      renderSpotlightInitial();
      updateFilterCounts(countDocuments(searchDocuments));
      return;
    }

    const q = cleanQuery.toLowerCase();

    // 1. 全站匹配
    const allMatches = searchDocuments.filter(doc => window.youshuSearch.matches(doc, q));

    // 2. 更新分类匹配数量
    const counts = countDocuments(allMatches);
    updateFilterCounts(counts);

    // 3. 当前有效范围过滤
    const matches = effectiveScope === 'all'
      ? allMatches
      : allMatches.filter(d => d.section === effectiveScope);

    const scopeLabel = effectiveScope === 'posts' ? '文章' : (effectiveScope === 'diary' ? '日记' : (effectiveScope === 'gallery' ? '相册' : ''));
    const tipAll = effectiveScope !== 'all' && counts.all > 0
      ? `<p class="spotlight-empty-hint">在「${scopeLabel}」中未找到，但在全部中有 ${counts.all} 篇匹配结果，按 <kbd>Tab</kbd> 可切换查看。</p>`
      : '';

    const emptyMessage = `
      <div class="spotlight-state-empty">
        <span class="spotlight-empty-spark">🪐</span>
        <p>未找到${scopeLabel ? `「${scopeLabel}」中` : ''}关于 “${escapeHTML(cleanQuery)}” 的相关内容</p>
        ${tipAll}
      </div>
    `;

    if (spotlightStatus) spotlightStatus.textContent = `找到 ${matches.length} 条结果`;
    renderResultsList(matches, q, emptyMessage);
  };

  // 经典 macOS 碰壁回弹提示音 (Web Audio API 合成)
  let lastBoundarySoundTime = 0;
  const playBoundaryAlertSound = () => {
    const nowTime = Date.now();
    if (nowTime - lastBoundarySoundTime < 80) return;
    lastBoundarySoundTime = nowTime;

    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!window._boundaryAudioCtx) {
        window._boundaryAudioCtx = new AudioCtx();
      }
      const ctx = window._boundaryAudioCtx;
      if (ctx.state === 'suspended') {
        ctx.resume();
      }
      const now = ctx.currentTime;

      const osc = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(420, now);

      osc.type = 'sine';
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.exponentialRampToValueAtTime(65, now + 0.08);

      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(110, now);
      osc2.frequency.exponentialRampToValueAtTime(45, now + 0.08);

      gain.gain.setValueAtTime(0.32, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);

      osc.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc2.start(now);
      osc.stop(now + 0.085);
      osc2.stop(now + 0.085);
    } catch (_) {}
  };

  const triggerBoundaryAnimation = (direction, item) => {
    if (!item) return;
    const animClass = direction === 'down' ? 'boundary-bounce-down' : 'boundary-bounce-up';
    item.classList.remove('boundary-bounce-down', 'boundary-bounce-up');
    void item.offsetWidth;
    item.classList.add(animClass);
    setTimeout(() => {
      item.classList.remove(animClass);
    }, 180);
  };

  let spotlightSearchTimer = null;
  let spotlightComposing = false;
  const scheduleSpotlightSearch = () => {
    clearTimeout(spotlightSearchTimer);
    spotlightSearchTimer = setTimeout(() => {
      if (spotlightInput) performSearch(spotlightInput.value);
    }, 110);
  };

  if (spotlightInput) {
    spotlightInput.addEventListener('compositionstart', () => { spotlightComposing = true; });
    spotlightInput.addEventListener('compositionend', () => {
      spotlightComposing = false;
      scheduleSpotlightSearch();
    });
    spotlightInput.addEventListener('input', () => {
      if (!spotlightComposing) scheduleSpotlightSearch();
    });

    spotlightInput.addEventListener('keydown', (e) => {
      if (e.key === 'Tab') {
        e.preventDefault();
        clearTimeout(spotlightSearchTimer);
        const filters = ['all', 'posts', 'diary', 'gallery'];
        let idx = filters.indexOf(currentFilter);
        if (idx === -1) idx = 0;
        if (e.shiftKey) {
          idx = (idx - 1 + filters.length) % filters.length;
        } else {
          idx = (idx + 1) % filters.length;
        }
        currentFilter = filters[idx];
        updateFilterUI(currentFilter);

        // 如果输入框里有 @xxx 前缀，切换 Tab 时同步更新前缀；否则保留输入内容
        const { scope, cleanQuery } = parseQueryScope(spotlightInput.value);
        if (scope) {
          if (currentFilter === 'all') {
            spotlightInput.value = cleanQuery;
          } else {
            const prefixName = currentFilter === 'posts' ? '文章' : (currentFilter === 'diary' ? '日记' : '相册');
            spotlightInput.value = `@${prefixName} ${cleanQuery}`.trim();
          }
        }
        performSearch(spotlightInput.value);
        return;
      }

      // 若防抖尚未完成就按方向键/回车，先立即同步当前输入结果
      if (['Enter', 'ArrowDown', 'ArrowUp'].includes(e.key) && spotlightInput.value !== lastSpotlightQuery) {
        clearTimeout(spotlightSearchTimer);
        performSearch(spotlightInput.value);
      }

      const items = Array.from(spotlightResults ? spotlightResults.querySelectorAll('.spotlight-item') : []);
      if (items.length === 0) return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        isKeyboardNavigating = true;
        if (activeIndex < 0) {
          activeIndex = 0;
          updateActiveItem(items);
        } else if (activeIndex < items.length - 1) {
          activeIndex++;
          updateActiveItem(items);
        } else {
          // 翻到最后一项后如果还往下，一直卡在最后一项，并播放经典提示音
          playBoundaryAlertSound();
          triggerBoundaryAnimation('down', items[activeIndex]);
        }
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        isKeyboardNavigating = true;
        if (activeIndex < 0) {
          activeIndex = 0;
          updateActiveItem(items);
        } else if (activeIndex > 0) {
          activeIndex--;
          updateActiveItem(items);
        } else {
          // 翻到最前面一项后如果还在往上，一直卡在第一项，并播放经典提示音
          playBoundaryAlertSound();
          triggerBoundaryAnimation('up', items[activeIndex]);
        }
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (activeIndex >= 0 && items[activeIndex]) {
          window.location.href = items[activeIndex].href;
        }
      }
    });
  }

  if (spotlightFilters) {
    spotlightFilters.querySelectorAll('.spotlight-filter-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        clearTimeout(spotlightSearchTimer);
        currentFilter = btn.dataset.filter || 'all';
        updateFilterUI(currentFilter);
        if (spotlightInput) {
          const { scope, cleanQuery } = parseQueryScope(spotlightInput.value);
          if (scope) {
            if (currentFilter === 'all') {
              spotlightInput.value = cleanQuery;
            } else {
              const prefixName = currentFilter === 'posts' ? '文章' : (currentFilter === 'diary' ? '日记' : '相册');
              spotlightInput.value = `@${prefixName} ${cleanQuery}`.trim();
            }
          }
          spotlightInput.focus();
          performSearch(spotlightInput.value);
        }
      });
    });
  }

  if (spotlightResults) {
    spotlightResults.addEventListener('mouseover', (e) => {
      if (isKeyboardNavigating) return;
      const el = e.target.closest('.spotlight-item');
      if (!el) return;
      const currentActive = spotlightResults.querySelector('.spotlight-item.is-active');
      if (currentActive === el) return;
      if (currentActive) currentActive.classList.remove('is-active');
      el.classList.add('is-active');
      activeIndex = parseInt(el.dataset.index, 10);
    });
  }

  if (spotlightModal) {
    // 简单焦点循环：焦点在弹窗非输入控件上时，Tab 不逃逸到背景页面
    spotlightModal.addEventListener('keydown', (e) => {
      if (e.key !== 'Tab' || e.defaultPrevented) return;
      const focusables = Array.from(spotlightModal.querySelectorAll(
        'button, [href], input, [tabindex]:not([tabindex="-1"])'
      )).filter(el => !el.disabled && el.offsetParent !== null);
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    });

    spotlightModal.addEventListener('mousemove', (e) => {
      if (lastMouseX === -1 && lastMouseY === -1) {
        lastMouseX = e.clientX;
        lastMouseY = e.clientY;
        return;
      }
      if (Math.abs(e.clientX - lastMouseX) > 2 || Math.abs(e.clientY - lastMouseY) > 2) {
        lastMouseX = e.clientX;
        lastMouseY = e.clientY;
        if (isKeyboardNavigating) {
          isKeyboardNavigating = false;
          const item = e.target.closest('.spotlight-item');
          if (item && spotlightResults) {
            const currentActive = spotlightResults.querySelector('.spotlight-item.is-active');
            if (currentActive) currentActive.classList.remove('is-active');
            item.classList.add('is-active');
            activeIndex = parseInt(item.dataset.index, 10);
          }
        }
      }
    });
  }

  // Bind Open/Close Triggers
  const navSearchLinks = document.querySelectorAll('.nav-search');
  navSearchLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      openSpotlight(link);
    });
  });

  const spotlightBackdrop = document.getElementById('spotlight-backdrop');
  if (spotlightBackdrop) spotlightBackdrop.addEventListener('click', closeSpotlight);

  const spotlightCloseBtn = document.getElementById('spotlight-close-btn');
  if (spotlightCloseBtn) spotlightCloseBtn.addEventListener('click', closeSpotlight);

  document.addEventListener('keydown', (e) => {
    const activeEl = document.activeElement;
    const isInput = activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA' || activeEl.isContentEditable);

    if (e.key === 'Escape' && spotlightModal && spotlightModal.classList.contains('is-open')) {
      e.preventDefault();
      closeSpotlight();
      return;
    }

    if (!isInput && ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || e.key === '/')) {
      e.preventDefault();
      if (spotlightModal && spotlightModal.classList.contains('is-open')) {
        closeSpotlight();
      } else {
        openSpotlight();
      }
    }
  });

  // 9. External Links Security (fallback for raw HTML links; Markdown 链接由 render hook 处理)
  const contentLinks = document.querySelectorAll('.post-content a:not(.tag):not(.gallery-open):not(.is-external-link)');
  contentLinks.forEach(link => {
    const href = link.getAttribute('href');
    if (!href) return;
    if (href.startsWith('http://') || href.startsWith('https://')) {
      try {
        const linkUrl = new URL(href);
        if (linkUrl.hostname !== window.location.hostname) {
          link.setAttribute('target', '_blank');
          link.setAttribute('rel', 'noopener noreferrer');
          link.classList.add('is-external-link');
        }
      } catch (_) {}
    }
  });

  // 10. Blog running days counter
  const daysEl = document.getElementById('blog-days');
  if (daysEl) {
    const startDate = new Date('2026-01-01T00:00:00');
    const now = new Date();
    const diffTime = Math.abs(now - startDate);
    const diffDays = Math.max(1, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
    daysEl.textContent = String(diffDays);
  }

  // 11. Mouse Tracking Spotlight Effect (desktop fine pointer only, disabled for reduced motion / touch)
  if (finePointer && !prefersReducedMotion) {
    const spotlightCards = document.querySelectorAll('.article-card, .diary-card, .friend-card, .post-signature-card');
    spotlightCards.forEach(card => {
      card.classList.add('has-spotlight');
      let pointerX = 0;
      let pointerY = 0;
      const updateSpotlight = onAnimationFrame(() => {
        const rect = card.getBoundingClientRect();
        const x = pointerX - rect.left;
        const y = pointerY - rect.top;
        card.style.setProperty('--mouse-x', `${x}px`);
        card.style.setProperty('--mouse-y', `${y}px`);
      });
      card.addEventListener('mousemove', (e) => {
        pointerX = e.clientX;
        pointerY = e.clientY;
        updateSpotlight();
      });
    });
  }

  // 12. Subtle Magic Sparkle Click Feedback (desktop only; respects reduced motion & battery)
  if (finePointer && !prefersReducedMotion) {
    const sparkleTypes = ['sparkle-mana', 'sparkle-gold', 'sparkle-star'];
    document.addEventListener('click', (e) => {
      const count = 3;
      for (let i = 0; i < count; i++) {
        const sparkle = document.createElement('span');
        const type = sparkleTypes[(i + Math.floor(Math.random() * sparkleTypes.length)) % sparkleTypes.length];
        sparkle.className = `magic-sparkle ${type}`;
        sparkle.style.left = `${e.clientX}px`;
        sparkle.style.top = `${e.clientY}px`;
        const angle = (Math.PI * 2 * i) / count + (Math.random() * 0.6);
        const dist = 14 + Math.random() * 18;
        sparkle.style.setProperty('--dx', `${Math.cos(angle) * dist}px`);
        sparkle.style.setProperty('--dy', `${Math.sin(angle) * dist}px`);
        document.body.appendChild(sparkle);
        setTimeout(() => sparkle.remove(), 650);
      }
    }, { passive: true });
  }

  // 13. Lightweight Hover Prefetcher (desktop only, HTML pages only, skips data-saver / slow networks)
  const prefetchedUrls = new Set();
  const networkInfo = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  const skipPrefetch = Boolean(
    !finePointer ||
    (networkInfo && (networkInfo.saveData || /(^|-)2g$/.test(networkInfo.effectiveType || ''))) ||
    navigator.onLine === false
  );
  const prefetchUrl = (url) => {
    if (!url || skipPrefetch || prefetchedUrls.has(url) || prefetchedUrls.size >= 24) return;
    try {
      const parsed = new URL(url, window.location.href);
      if (parsed.origin !== window.location.origin) return;
      if (parsed.pathname === window.location.pathname) return;
      // 仅预取页面，跳过图片、PDF、压缩包、XML、JSON 等资源
      if (parsed.pathname.lastIndexOf('.') > parsed.pathname.lastIndexOf('/') && !/\.html?$/i.test(parsed.pathname)) return;

      prefetchedUrls.add(parsed.href);
      const link = document.createElement('link');
      link.rel = 'prefetch';
      link.href = parsed.href;
      document.head.appendChild(link);
    } catch (_) {}
  };

  if (!skipPrefetch) {
    let hoverTimer = null;
    document.addEventListener('pointerover', (e) => {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      const a = e.target.closest('a[href]');
      if (!a) return;
      if (a.target === '_blank' || a.hasAttribute('download') ||
          a.classList.contains('gallery-open') || a.classList.contains('nav-search')) return;
      clearTimeout(hoverTimer);
      hoverTimer = setTimeout(() => prefetchUrl(a.href), 80);
    }, { passive: true });
  }

  // 15. Obsidian Callout Box Parser & Renderer
  const calloutMap = {
    'note': { icon: 'ℹ️', title: 'Note', class: 'callout-note' },
    'info': { icon: 'ℹ️', title: 'Info', class: 'callout-note' },
    'tip': { icon: '💡', title: 'Tip', class: 'callout-tip' },
    'hint': { icon: '💡', title: 'Hint', class: 'callout-tip' },
    'important': { icon: '❗', title: 'Important', class: 'callout-important' },
    'warning': { icon: '⚠️', title: 'Warning', class: 'callout-warning' },
    'caution': { icon: '🔥', title: 'Caution', class: 'callout-caution' },
    'danger': { icon: '🛑', title: 'Danger', class: 'callout-danger' },
    'quote': { icon: '💬', title: 'Quote', class: 'callout-quote' },
    'example': { icon: '📝', title: 'Example', class: 'callout-example' }
  };

  document.querySelectorAll('.post-content blockquote').forEach(bq => {
    const firstP = bq.querySelector('p');
    if (!firstP) return;
    const match = firstP.innerHTML.match(/^\s*\[!([a-zA-Z]+)\]\s*(.*?)(?:<br\s*\/?>|\n|$)/);
    if (match) {
      const type = match[1].toLowerCase();
      const config = calloutMap[type] || { icon: '📌', title: match[1].toUpperCase(), class: 'callout-note' };
      const customTitle = match[2].trim() || config.title;

      firstP.innerHTML = firstP.innerHTML.replace(/^\s*\[!([a-zA-Z]+)\]\s*(.*?)(?:<br\s*\/?>|\n|$)/, '');
      if (!firstP.innerHTML.trim()) firstP.remove();

      bq.classList.add('obsidian-callout', config.class);
      const header = document.createElement('div');
      header.className = 'callout-header';
      const iconEl = document.createElement('span');
      iconEl.className = 'callout-icon';
      iconEl.setAttribute('aria-hidden', 'true');
      iconEl.textContent = config.icon;
      const titleEl = document.createElement('span');
      titleEl.className = 'callout-title';
      titleEl.textContent = customTitle;
      header.append(iconEl, titleEl);
      bq.insertBefore(header, bq.firstChild);
    }
  });

  // 16. Heading Anchors & One-Click Link Copy
  const headingElements = document.querySelectorAll('.post-content h2[id], .post-content h3[id]');
  headingElements.forEach(h => {
    if (h.querySelector('.heading-anchor')) return;
    const anchor = document.createElement('a');
    anchor.className = 'heading-anchor';
    anchor.href = `#${encodeURIComponent(h.id)}`;
    anchor.setAttribute('aria-label', '复制该小节链接');
    anchor.innerHTML = '<span aria-hidden="true">#</span>';
    anchor.addEventListener('click', async (e) => {
      e.preventDefault();
      const hash = `#${encodeURIComponent(h.id)}`;
      const url = `${window.location.origin}${window.location.pathname}${hash}`;
      history.pushState(null, '', hash);
      h.scrollIntoView({ behavior: scrollBehavior });
      try {
        await navigator.clipboard.writeText(url);
        anchor.classList.add('is-copied');
        setTimeout(() => anchor.classList.remove('is-copied'), 1600);
      } catch (_) {}
    });
    h.appendChild(anchor);
  });

  // 17. Automatic Figcaption for Post Images (skip Obsidian/auto-generated alt noise)
  document.querySelectorAll('.post-content p > img').forEach(img => {
    const alt = (img.getAttribute('alt') || '').trim();
    const isAutoAlt = alt === '文章配图' ||
      /^(pasted[\s_-]*image|image|img|screenshot|截屏|截图)[\s_-]*\d*$/i.test(alt) ||
      /\.(png|jpe?g|webp|gif|svg)$/i.test(alt);
    if (alt && !isAutoAlt && !img.parentElement.querySelector('.img-caption')) {
      const caption = document.createElement('span');
      caption.className = 'img-caption';
      caption.textContent = alt;
      img.insertAdjacentElement('afterend', caption);
    }
  });

  // 18. PDF Reader Fullscreen Control
  window.togglePdfFullscreen = function(containerId) {
    const el = document.getElementById(containerId);
    if (!el) return;
    if (!document.fullscreenElement) {
      try {
        let request = null;
        if (el.requestFullscreen) request = el.requestFullscreen();
        else if (el.webkitRequestFullscreen) request = el.webkitRequestFullscreen();
        else if (el.msRequestFullscreen) request = el.msRequestFullscreen();
        if (request && typeof request.then === 'function') {
          request.then(() => el.classList.add('is-fullscreen')).catch(() => {});
        } else {
          el.classList.add('is-fullscreen');
        }
      } catch (_) {}
    } else {
      try {
        let exit = null;
        if (document.exitFullscreen) exit = document.exitFullscreen();
        else if (document.webkitExitFullscreen) exit = document.webkitExitFullscreen();
        if (exit && typeof exit.then === 'function') exit.catch(() => {});
      } catch (_) {}
      document.querySelectorAll('.pdf-reader-container.is-fullscreen').forEach(node => {
        node.classList.remove('is-fullscreen');
      });
    }
  };

  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement) {
      document.querySelectorAll('.pdf-reader-container.is-fullscreen').forEach(el => {
        el.classList.remove('is-fullscreen');
      });
    }
  });

  // 19. Post Detail Interactive Like Button
  function initPostLikeButtons() {
    const likeButtons = document.querySelectorAll('.post-detail-like-btn');
    likeButtons.forEach(btn => {
      const id = btn.dataset.id;
      if (!id) return;
      const storageKey = 'post_liked_' + id;
      const baseLikes = parseInt(btn.dataset.likes, 10) || 0;
      const countEl = btn.querySelector('.like-count');
      const iconEl = btn.querySelector('.heart-icon');

      const renderLikeState = (liked) => {
        btn.classList.toggle('is-liked', liked);
        btn.setAttribute('aria-pressed', String(liked));
        btn.setAttribute('aria-label', liked ? '取消点赞' : '点赞');
        if (iconEl) iconEl.textContent = liked ? '♥' : '♡';
        if (countEl) countEl.textContent = liked ? baseLikes + 1 : baseLikes;
      };

      renderLikeState(safeStorage.get(storageKey) === 'true');

      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const likedNow = safeStorage.get(storageKey) === 'true';
        if (!likedNow) {
          safeStorage.set(storageKey, 'true');
          renderLikeState(true);
          btn.classList.add('animating');
        } else {
          safeStorage.remove(storageKey);
          renderLikeState(false);
        }
        setTimeout(() => btn.classList.remove('animating'), 300);
      });
    });
  }
  initPostLikeButtons();

  // 20. Pause homepage hero animations when scrolled out of view (battery saving)
  const heroCard = document.querySelector('.author-card--full-image');
  if (heroCard && 'IntersectionObserver' in window) {
    const heroObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        heroCard.classList.toggle('hero-paused', !entry.isIntersecting);
      });
    }, { threshold: 0.01 });
    heroObserver.observe(heroCard);
  }
})();
