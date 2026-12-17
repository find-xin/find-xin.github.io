(() => {
  const safeStorage = {
    get(key) {
      try { return localStorage.getItem(key); } catch (_) { return null; }
    },
    set(key, value) {
      try { localStorage.setItem(key, value); } catch (_) {}
    },
    remove(key) {
      try { localStorage.removeItem(key); } catch (_) {}
    }
  };

  // ===== 1. Waterfall Layout (Masonry) & Filtering =====
  const wrapper = document.getElementById('diary-waterfall-wrapper');
  if (wrapper) {
    const originalCards = Array.from(wrapper.querySelectorAll('.diary-card'));

    function getColumnCount() {
      const width = window.innerWidth;
      if (width <= 768) return 2;
      if (width <= 1100) return 3;
      return 4;
    }

    let currentCols = 0;
    let activeTag = 'all';
    let resizeTimer = null;
    let lastLayoutWidth = 0;

    function renderMasonry() {
      const cols = getColumnCount();
      currentCols = cols;
      lastLayoutWidth = wrapper.getBoundingClientRect().width;

      const filtered = originalCards.filter(card => {
        if (activeTag === 'all') return true;
        const tags = (card.dataset.tags || '').split(',').map(s => s.trim());
        return tags.includes(activeTag);
      });

      wrapper.classList.add('is-masonry-active');
      wrapper.textContent = '';
      if (filtered.length === 0) {
        wrapper.innerHTML = '<div class="diary-empty"><p>暂时没有该分类的日记～</p></div>';
        return;
      }

      const colDivs = [];
      for (let i = 0; i < cols; i++) {
        const col = document.createElement('div');
        col.className = 'diary-waterfall-column';
        wrapper.appendChild(col);
        colDivs.push(col);
      }

      // 先全部放入第一列（列宽与其他列一致），一次布局读取全部卡片高度，再按最短列分配。
      const firstCol = colDivs[0];
      filtered.forEach(card => firstCol.appendChild(card));
      const gap = parseFloat(getComputedStyle(firstCol).rowGap || getComputedStyle(firstCol).gap) || 0;
      const cardHeights = filtered.map(card => card.offsetHeight + gap);

      const heights = new Array(cols).fill(0);
      const columns = Array.from({ length: cols }, () => []);
      for (let i = 0; i < filtered.length; i++) {
        let shortest = 0;
        for (let c = 1; c < cols; c++) {
          if (heights[c] < heights[shortest]) shortest = c;
        }
        columns[shortest].push(filtered[i]);
        heights[shortest] += cardHeights[i];
      }

      // 清空第一列后按列批量插入，只触发必要的 DOM 变更
      firstCol.textContent = '';
      for (let c = 0; c < cols; c++) {
        if (!columns[c].length) continue;
        const fragment = document.createDocumentFragment();
        columns[c].forEach(card => fragment.appendChild(card));
        colDivs[c].appendChild(fragment);
      }
    }

    renderMasonry();

    // 所有卡片/图片均已带真实宽高，无需在 load 时无条件重建；
    // 仅在列数或容器宽度变化时重新平衡列高。
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        const widthChanged = wrapper.getBoundingClientRect().width !== lastLayoutWidth;
        if (getColumnCount() !== currentCols || widthChanged) {
          renderMasonry();
        }
      }, 150);
    }, { passive: true });

    // Tag filter tab click handling
    const tabs = document.querySelectorAll('.diary-filter-tab');
    tabs.forEach(tab => {
      tab.addEventListener('click', () => {
        tabs.forEach(t => {
          const isActive = t === tab;
          t.classList.toggle('active', isActive);
          t.setAttribute('aria-selected', isActive ? 'true' : 'false');
        });
        activeTag = tab.dataset.tag || 'all';
        renderMasonry();
      });
    });

    // Card click navigation & card tag quick filtering
    wrapper.addEventListener('click', (e) => {
      // 1. If clicked on a tag inside the card, trigger filtering
      const tagEl = e.target.closest('.diary-card-tag');
      if (tagEl) {
        e.preventDefault();
        e.stopPropagation();
        const rawTag = tagEl.textContent.replace(/^#/, '').trim();
        const matchingTab = Array.from(document.querySelectorAll('.diary-filter-tab')).find(
          t => (t.dataset.tag || '') === rawTag
        );
        if (matchingTab) {
          matchingTab.click();
        }
        return;
      }

      // 2. If clicked on like button or an actual link, don't hijack
      if (e.target.closest('.diary-like-btn') || e.target.closest('a')) return;

      // 3. Navigate to article
      const card = e.target.closest('.diary-card');
      if (!card) return;
      const link = card.querySelector('.diary-card-title a') || card.querySelector('a');
      if (!link) return;
      if (e.metaKey || e.ctrlKey) {
        window.open(link.href, '_blank', 'noopener');
      } else {
        window.location.href = link.href;
      }
    });
  }

  // ===== 2. Interactive Like Button =====
  function initLikeButtons() {
    const likeButtons = document.querySelectorAll('.diary-like-btn, .diary-detail-like-btn');
    likeButtons.forEach(btn => {
      const id = btn.dataset.id;
      if (!id) return;
      const storageKey = 'diary_liked_' + id;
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

  initLikeButtons();

  // ===== 3. Diary Detail Share Button =====
  const shareBtn = document.querySelector('.diary-share-btn');
  if (shareBtn) {
    const originalHTML = shareBtn.innerHTML;
    let resetTimer = null;
    shareBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(window.location.href);
        shareBtn.innerHTML = '<span>已复制链接 ✓</span>';
        clearTimeout(resetTimer);
        resetTimer = setTimeout(() => { shareBtn.innerHTML = originalHTML; }, 2000);
      } catch (_) {
        window.prompt('复制文章链接：', window.location.href);
      }
    });
  }
})();
