(() => {
  const tabBtns = document.querySelectorAll('.album-filter-tab, .album-tab-btn');
  const sections = document.querySelectorAll('.album-section');
  const dialog = document.querySelector('.lightbox');

  // Category Tab Switching
  const switchCategory = (cat, updateURL = true) => {
    tabBtns.forEach(btn => {
      const isActive = btn.dataset.cat === cat;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
    });

    sections.forEach(sec => {
      const hide = cat !== 'all' && sec.dataset.category !== cat;
      sec.hidden = hide;
      sec.classList.toggle('is-hidden', hide);
    });

    if (updateURL) {
      const base = window.location.pathname + window.location.search;
      history.replaceState(null, '', cat === 'all' ? base : `${base}#${encodeURIComponent(cat)}`);
    }
  };

  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => switchCategory(btn.dataset.cat));
  });

  // Tag Filtering within each section
  sections.forEach(sec => {
    const tagBtns = sec.querySelectorAll('.tag-filter-btn');
    const cards = sec.querySelectorAll('.album-card');
    const emptyMsg = sec.querySelector('.album-empty-msg');

    const filterByTag = (tag) => {
      tagBtns.forEach(btn => {
        btn.classList.toggle('active', btn.dataset.tag === tag);
      });

      let visibleCount = 0;
      cards.forEach(card => {
        const cardTags = (card.dataset.tags || '').split(' ').filter(Boolean);
        const match = (tag === 'all') || cardTags.includes(tag);
        card.hidden = !match;
        if (match) visibleCount++;
      });

      if (emptyMsg) {
        emptyMsg.style.display = visibleCount === 0 ? 'block' : 'none';
      }
    };

    tagBtns.forEach(btn => {
      btn.addEventListener('click', () => filterByTag(btn.dataset.tag));
    });

    // Tag pills inside card click
    sec.querySelectorAll('.album-card-tag, .card-tag-pill').forEach(pill => {
      pill.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const tag = pill.dataset.tag;
        filterByTag(tag);
      });
    });
  });

  // Handle URL hash on load (只切换到实际存在的相册分区)
  const initialHashRaw = window.location.hash.replace('#', '');
  let initialHash = initialHashRaw;
  try { initialHash = decodeURIComponent(initialHashRaw); } catch (_) {}
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (initialHash.startsWith('album-')) {
    // 搜索索引直达具体照片：切换到对应分区后滚动定位并短暂高亮
    const targetCard = document.getElementById(initialHash);
    if (targetCard) {
      const targetSection = targetCard.closest('.album-section');
      if (targetSection && targetSection.dataset.category) {
        switchCategory(targetSection.dataset.category, false);
      }
      requestAnimationFrame(() => {
        targetCard.scrollIntoView({ block: 'center', behavior: reduceMotion ? 'auto' : 'smooth' });
        targetCard.classList.add('is-highlighted');
        setTimeout(() => targetCard.classList.remove('is-highlighted'), 2400);
      });
    }
  } else if (['photography', 'daily', 'anime'].includes(initialHash) &&
      Array.from(sections).some(sec => sec.dataset.category === initialHash)) {
    switchCategory(initialHash, false);
  }

  // Lightbox Implementation
  if (!dialog) return;

  const lbImage = dialog.querySelector('.lightbox-image');
  const lbCaption = dialog.querySelector('.lightbox-caption');
  const lbCategory = dialog.querySelector('.lightbox-category-tag');
  const lbTags = dialog.querySelector('.lightbox-tags-display');
  const lbCount = dialog.querySelector('.lightbox-count');
  const lbOriginal = dialog.querySelector('.lightbox-original');
  const lbClose = dialog.querySelector('.lightbox-close');
  const lbPrev = dialog.querySelector('.lightbox-prev');
  const lbNext = dialog.querySelector('.lightbox-next');

  let currentVisibleLinks = [];
  let currentIndex = 0;

  const getVisibleLinks = () => {
    const albumLinks = Array.from(document.querySelectorAll(
      '.album-section:not(.is-hidden) .album-card:not([hidden]) .gallery-open'
    ));
    if (albumLinks.length) return albumLinks;
    return Array.from(document.querySelectorAll('.gallery-open'));
  };

  const showLightboxImage = (index) => {
    if (!currentVisibleLinks.length) return;
    currentIndex = (index + currentVisibleLinks.length) % currentVisibleLinks.length;
    const link = currentVisibleLinks[currentIndex];

    lbImage.src = link.dataset.image;
    lbImage.alt = link.dataset.caption || '';
    if (lbCaption) lbCaption.textContent = link.dataset.caption || '';
    if (lbCategory) lbCategory.textContent = link.dataset.category || '';
    if (lbTags) {
      const parts = [];
      if (link.dataset.date) parts.push(`📅 ${link.dataset.date}`);
      if (link.dataset.tags) parts.push(`🏷️ ${link.dataset.tags}`);
      lbTags.textContent = parts.join('   ');
    }
    if (lbCount) {
      lbCount.textContent = `${String(currentIndex + 1).padStart(2, '0')} / ${String(currentVisibleLinks.length).padStart(2, '0')}`;
    }
    if (lbOriginal) {
      // href 指向原图（若存在 original），data-image 是压缩后的展示图
      lbOriginal.href = link.dataset.original || link.href || link.dataset.image;
    }
  };

  document.addEventListener('click', (e) => {
    const link = e.target.closest('.gallery-open');
    if (!link) return;

    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();

    currentVisibleLinks = getVisibleLinks();
    const idx = currentVisibleLinks.indexOf(link);
    if (idx !== -1) {
      showLightboxImage(idx);
    } else {
      currentVisibleLinks = [link];
      showLightboxImage(0);
    }

    dialog.showModal();
    document.body.classList.add('viewing-art');
  });

  if (lbClose) lbClose.addEventListener('click', () => dialog.close());
  if (lbPrev) lbPrev.addEventListener('click', () => showLightboxImage(currentIndex - 1));
  if (lbNext) lbNext.addEventListener('click', () => showLightboxImage(currentIndex + 1));

  dialog.addEventListener('close', () => {
    document.body.classList.remove('viewing-art');
    // 释放灯箱大图解码缓存，避免关闭后继续占用内存
    lbImage.removeAttribute('src');
    currentVisibleLinks = [];
    currentIndex = 0;
  });

  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });

  dialog.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      showLightboxImage(currentIndex - 1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      showLightboxImage(currentIndex + 1);
    }
  });

  // Touch Swipe Gesture Support on Mobile
  let touchStartX = 0;
  let touchStartY = 0;
  let touchEndX = 0;
  let touchEndY = 0;

  const handleSwipe = () => {
    const diffX = touchEndX - touchStartX;
    const diffY = touchEndY - touchStartY;
    if (Math.abs(diffX) > 45 && Math.abs(diffX) > Math.abs(diffY) * 1.4) {
      showLightboxImage(diffX < 0 ? currentIndex + 1 : currentIndex - 1);
    } else if (diffY > 90 && Math.abs(diffY) > Math.abs(diffX) * 2) {
      dialog.close();
    }
  };

  dialog.addEventListener('touchstart', (e) => {
    if (e.touches.length > 0) {
      touchStartX = e.touches[0].screenX;
      touchStartY = e.touches[0].screenY;
    }
  }, { passive: true });

  dialog.addEventListener('touchend', (e) => {
    if (e.changedTouches.length > 0) {
      touchEndX = e.changedTouches[0].screenX;
      touchEndY = e.changedTouches[0].screenY;
      handleSwipe();
    }
  }, { passive: true });
})();
