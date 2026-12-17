(() => {
  const form = document.querySelector('.site-search');
  const input = document.getElementById('site-search-input');
  const results = document.querySelector('.search-results');
  const status = document.querySelector('.search-status');
  const filterPills = document.getElementById('search-filter-pills');
  if (!form || !input || !results || !status) return;

  let documents = [];
  let currentFilter = 'all';
  let inputTimer = null;
  let isComposing = false;

  const escapeHTML = (str) => window.youshuSearch.escapeHTML(str);
  const highlightMatch = (text, query) => window.youshuSearch.highlight(text, query);

  const params = new URLSearchParams(location.search);
  input.value = params.get('q') || '';

  const countDocuments = (docs) => {
    const counts = { all: docs.length, posts: 0, diary: 0, gallery: 0 };
    docs.forEach(doc => {
      if (Object.prototype.hasOwnProperty.call(counts, doc.section)) counts[doc.section] += 1;
    });
    return counts;
  };

  const syncURL = (query) => {
    const nextURL = new URL(location.href);
    if (query) nextURL.searchParams.set('q', query);
    else nextURL.searchParams.delete('q');
    history.replaceState({}, '', nextURL);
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
    if (!filterPills) return;
    filterPills.querySelectorAll('.search-filter-pill').forEach(btn => {
      const isTarget = btn.dataset.filter === activeScope;
      btn.classList.toggle('is-active', isTarget);
      btn.setAttribute('aria-selected', isTarget ? 'true' : 'false');
    });
  };

  const updateFilterCounts = (counts) => {
    if (!filterPills) return;
    filterPills.querySelectorAll('.pill-count').forEach(span => {
      const filterKey = span.dataset.count;
      if (filterKey && typeof counts[filterKey] === 'number') {
        span.textContent = counts[filterKey] > 0 ? counts[filterKey] : '';
      } else {
        span.textContent = '';
      }
    });
  };

  const getSectionBadge = (item) => {
    if (item.section === 'diary') return { text: '日记', class: 'diary' };
    if (item.section === 'gallery') return { text: item.category ? `相册 · ${item.category}` : '相册', class: 'gallery' };
    if (item.section === 'posts') return { text: '文章', class: 'post' };
    return { text: '页面', class: 'post' };
  };

  const renderCards = (items, term) => {
    if (!items.length) {
      results.replaceChildren();
      return;
    }

    const html = items.map(match => {
      const badge = getSectionBadge(match);
      const url = escapeHTML(match.url || '');
      const titleHTML = term ? highlightMatch(match.title || '', term) : escapeHTML(match.title || '');
      const snippetHTML = match.snippet ? (term ? highlightMatch(match.snippet, term) : escapeHTML(match.snippet)) : '';
      const dateDisplay = match.date ? `${match.year ? match.year + '-' : ''}${match.date}` : '';

      return `
        <article class="search-result-card" data-url="${url}">
          <div class="search-result-header">
            <span class="search-result-badge search-result-badge--${badge.class}">${escapeHTML(badge.text)}</span>
            <span class="search-result-arrow" aria-hidden="true">${escapeHTML(dateDisplay || '↗')}</span>
          </div>
          <h3 class="search-result-title"><a href="${url}">${titleHTML}</a></h3>
          ${snippetHTML ? `<p class="search-result-snippet">${snippetHTML}</p>` : ''}
        </article>
      `;
    }).join('');

    results.innerHTML = html;
  };

  // 事件委托：避免为每个搜索结果单独绑定监听器
  results.addEventListener('click', (e) => {
    if (e.target.closest('a')) return;
    const card = e.target.closest('.search-result-card');
    if (!card || !card.dataset.url) return;
    if (e.metaKey || e.ctrlKey) window.open(card.dataset.url, '_blank', 'noopener');
    else window.location.href = card.dataset.url;
  });

  const runSearch = (rawQuery) => {
    const { scope: parsedScope, cleanQuery } = parseQueryScope(rawQuery);
    const effectiveScope = parsedScope || currentFilter || 'all';

    if (parsedScope && currentFilter !== parsedScope) {
      currentFilter = parsedScope;
    }
    updateFilterUI(effectiveScope);

    results.replaceChildren();

    if (!documents.length) {
      status.textContent = '索引加载中，请稍候...';
      return;
    }

    if (!cleanQuery) {
      updateFilterCounts(countDocuments(documents));
      if (effectiveScope !== 'all') {
        const scopedDocs = documents.filter(d => d.section === effectiveScope);
        renderCards(scopedDocs, '');
        status.textContent = `共 ${scopedDocs.length} 篇相关内容`;
        return;
      }
      status.textContent = '输入标题、正文、标签或使用 @日记 快速检索全站内容。';
      return;
    }

    const q = cleanQuery.toLowerCase();
    const allMatches = documents.filter(doc => window.youshuSearch.matches(doc, q));
    const counts = countDocuments(allMatches);
    updateFilterCounts(counts);

    const matches = effectiveScope === 'all'
      ? allMatches
      : allMatches.filter(d => d.section === effectiveScope);

    const scopeLabel = effectiveScope === 'posts' ? '文章' : (effectiveScope === 'diary' ? '日记' : (effectiveScope === 'gallery' ? '相册' : ''));
    if (matches.length) {
      status.textContent = `在${scopeLabel ? `「${scopeLabel}」` : '全站'}找到 ${matches.length} 篇相关内容`;
    } else {
      status.textContent = `未在${scopeLabel ? `「${scopeLabel}」` : '全站'}找到关于 “${cleanQuery}” 的内容，换个关键词试试～`;
    }

    renderCards(matches, q, effectiveScope);
  };

  const loadIndex = async () => {
    try {
      documents = await window.youshuSearch.load();
      runSearch(input.value);
    } catch (_) {
      status.textContent = '加载搜索索引失败，请刷新页面重试。';
    }
  };

  if (filterPills) {
    filterPills.querySelectorAll('.search-filter-pill').forEach(btn => {
      btn.addEventListener('click', () => {
        clearTimeout(inputTimer);
        currentFilter = btn.dataset.filter || 'all';
        updateFilterUI(currentFilter);
        const { scope, cleanQuery } = parseQueryScope(input.value);
        if (scope) {
          if (currentFilter === 'all') input.value = cleanQuery;
          else {
            const prefixName = currentFilter === 'posts' ? '文章' : (currentFilter === 'diary' ? '日记' : '相册');
            input.value = `@${prefixName} ${cleanQuery}`.trim();
          }
        }
        input.focus();
        runSearch(input.value);
      });
    });
  }

  const scheduleSearch = () => {
    clearTimeout(inputTimer);
    inputTimer = setTimeout(() => {
      const query = input.value.trim();
      syncURL(query);
      runSearch(query);
    }, 110);
  };

  // 中文输入法组合输入期间不触发搜索
  input.addEventListener('compositionstart', () => { isComposing = true; });
  input.addEventListener('compositionend', () => {
    isComposing = false;
    scheduleSearch();
  });
  input.addEventListener('input', () => {
    if (!isComposing) scheduleSearch();
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    clearTimeout(inputTimer);
    const query = input.value.trim();
    syncURL(query);
    runSearch(query);
  });

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      clearTimeout(inputTimer);
      input.value = '';
      syncURL('');
      runSearch('');
    }
  });

  loadIndex();
})();
