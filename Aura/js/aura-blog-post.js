(function () {
  var MOBILE_MAX = 991;
  var sidebar = null;
  var bodyEl = null;
  var tocSlot = null;
  var extrasSlot = null;

  function slugify(text) {
    return text.toLowerCase().trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-');
  }

  function getHeadingText(heading) {
    return (heading.textContent || '').replace(/\s+/g, ' ').trim();
  }

  function collectHeadings() {
    if (!bodyEl) return [];

    var selectors = [
      'h2',
      '.hs_cos_wrapper_type_rich_text h2',
      '.widget-type-rich_text h2'
    ];
    var seen = [];
    var results = [];

    selectors.forEach(function (selector) {
      bodyEl.querySelectorAll(selector).forEach(function (heading) {
        if (seen.indexOf(heading) !== -1) return;
        var text = getHeadingText(heading);
        if (!text) return;
        seen.push(heading);
        results.push(heading);
      });
    });

    return results;
  }

  function clearTocLists(desktopList, mobileList) {
    if (desktopList) desktopList.innerHTML = '';
    if (mobileList) mobileList.innerHTML = '';
  }

  function buildToc() {
    sidebar = document.querySelector('[data-aura-blog-sidebar]');
    bodyEl = document.querySelector('[data-aura-blog-body]');
    if (!bodyEl) return;

    var desktopList = sidebar
      ? sidebar.querySelector('[data-aura-toc-list]')
      : document.querySelector('[data-aura-toc-list]');
    var mobileList = sidebar
      ? sidebar.querySelector('[data-aura-toc-list-mobile]')
      : document.querySelector('[data-aura-toc-list-mobile]');
    if (!desktopList && !mobileList) return;

    clearTocLists(desktopList, mobileList);

    var headings = collectHeadings();
    var usedIds = {};

    headings.forEach(function (heading, index) {
      var text = getHeadingText(heading);
      if (!text) return;

      var baseId = slugify(text) || 'section-' + (index + 1);
      var id = baseId;
      var count = 1;
      while (usedIds[id] || document.getElementById(id)) {
        id = baseId + '-' + count;
        count += 1;
      }
      usedIds[id] = true;
      heading.id = id;

      var item = document.createElement('li');
      item.className = 'aura-blog-sidebar__toc-item';
      var link = document.createElement('a');
      link.href = '#' + id;
      link.textContent = text;
      item.appendChild(link);

      if (desktopList) desktopList.appendChild(item.cloneNode(true));
      if (mobileList) mobileList.appendChild(item);
    });

    var tocCard = sidebar
      ? sidebar.querySelector('[data-aura-sidebar-toc]')
      : document.querySelector('[data-aura-sidebar-toc]');
    var nav = tocCard ? tocCard.querySelector('.aura-blog-sidebar__toc-nav') : null;
    var existingEmpty = nav ? nav.querySelector('.aura-blog-sidebar__toc-empty') : null;

    if (existingEmpty) {
      existingEmpty.remove();
    }

    if (tocCard && headings.length === 0 && nav) {
      var emptyNote = document.createElement('p');
      emptyNote.className = 'aura-blog-sidebar__toc-empty';
      emptyNote.textContent = 'Add H2 headings in this article to populate the table of contents.';
      nav.appendChild(emptyNote);
    }
  }

  function isMobile() {
    return window.matchMedia('(max-width: ' + MOBILE_MAX + 'px)').matches;
  }

  function layoutSidebar() {
    sidebar = document.querySelector('[data-aura-blog-sidebar]');
    tocSlot = document.querySelector('[data-aura-toc-mobile-slot]');
    extrasSlot = document.querySelector('[data-aura-sidebar-mobile-slot]');

    if (!sidebar) return;

    var tocCard = document.querySelector('[data-aura-sidebar-toc]');
    var promoCard = document.querySelector('[data-aura-sidebar-promo]');
    var caseCard = document.querySelector('[data-aura-sidebar-case-studies]');
    var topGroup = sidebar.querySelector('.aura-blog-sidebar__top');
    var stickySlot = sidebar.querySelector('.aura-blog-sidebar__sticky-slot');
    var caseParent = stickySlot || sidebar;

    if (!isMobile()) {
      if (topGroup && tocCard && tocCard.parentElement !== topGroup) {
        topGroup.insertBefore(tocCard, topGroup.firstChild);
      }

      if (topGroup && promoCard && promoCard.parentElement !== topGroup) {
        if (tocCard && tocCard.parentElement === topGroup) {
          topGroup.insertBefore(promoCard, tocCard.nextSibling);
        } else {
          topGroup.appendChild(promoCard);
        }
      }

      if (caseCard && caseParent && caseCard.parentElement !== caseParent) {
        caseParent.appendChild(caseCard);
      }

      return;
    }

    if (tocCard && tocSlot && tocCard.parentElement !== tocSlot) {
      tocSlot.appendChild(tocCard);
    }

    if (extrasSlot) {
      if (promoCard && promoCard.parentElement !== extrasSlot) {
        extrasSlot.appendChild(promoCard);
      }
      if (caseCard && caseCard.parentElement !== extrasSlot) {
        extrasSlot.appendChild(caseCard);
      }
    }

    initSidebarShare();
  }

  function initTocToggle() {
    document.querySelectorAll('[data-aura-toc-toggle]').forEach(function (btn) {
      var panelId = btn.getAttribute('aria-controls');
      var panel = panelId ? document.getElementById(panelId) : btn.nextElementSibling;
      if (!panel) return;

      btn.addEventListener('click', function () {
        var expanded = btn.getAttribute('aria-expanded') === 'true';
        btn.setAttribute('aria-expanded', expanded ? 'false' : 'true');
        panel.hidden = expanded;
      });
    });
  }

  function initShareCopy() {
    document.querySelectorAll('[data-aura-copy-link]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var url = btn.getAttribute('data-share-url') || window.location.href;
        if (navigator.clipboard) {
          navigator.clipboard.writeText(url).then(function () {
            var label = btn.querySelector('[data-copy-label]');
            if (label) {
              var original = label.textContent;
              label.textContent = 'Copied';
              setTimeout(function () { label.textContent = original; }, 2000);
            }
          });
        }
      });
    });
  }

  function initMediaFallback() {
    document.querySelectorAll('.aura-blog-post__media-img[data-fallback]').forEach(function (img) {
      img.addEventListener('error', function () {
        var fallback = img.getAttribute('data-fallback');
        if (!fallback || img.getAttribute('data-fallback-applied') === 'true') return;
        img.setAttribute('data-fallback-applied', 'true');
        img.src = fallback;
      });
    });
  }

  function initSidebarShare() {
    var article = document.querySelector('.aura-blog-post');
    var pageUrl = (article && article.getAttribute('data-share-url')) || window.location.href;
    var pageTitle = document.title || '';
    var url = encodeURIComponent(pageUrl);
    var title = encodeURIComponent(pageTitle);

    document.querySelectorAll('[data-aura-sidebar-share]').forEach(function (shareRoot) {
      shareRoot.querySelectorAll('[data-share-network]').forEach(function (link) {
        var network = link.getAttribute('data-share-network');
        var href = link.getAttribute('href') || '';
        if (!href || href === '#') {
          if (network === 'facebook') href = 'https://www.facebook.com/sharer/sharer.php?u=' + url;
          if (network === 'linkedin') href = 'https://www.linkedin.com/sharing/share-offsite/?url=' + url;
          if (network === 'twitter') href = 'https://twitter.com/intent/tweet?url=' + url + '&text=' + title;
          if (network === 'whatsapp') href = 'https://wa.me/?text=' + title + '%20' + url;
          link.href = href;
        }
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
      });
    });
  }

  function syncStickySidebarOffset() {
    var root = document.documentElement;
    if (isMobile()) {
      root.style.removeProperty('--aura-blog-sidebar-sticky-top');
      root.style.removeProperty('--aura-blog-sidebar-sticky-max-height');
      return;
    }

    var fixedHeader = document.querySelector('.aura-header--fix-on-scroll');
    if (fixedHeader) {
      var headerHeight = Math.round(fixedHeader.getBoundingClientRect().height);
      root.style.setProperty('--aura-blog-sidebar-sticky-top', headerHeight + 'px');
      root.style.setProperty(
        '--aura-blog-sidebar-sticky-max-height',
        'calc(100vh - ' + headerHeight + 'px - var(--aura-space-4))'
      );
      return;
    }

    root.style.removeProperty('--aura-blog-sidebar-sticky-top');
    root.style.removeProperty('--aura-blog-sidebar-sticky-max-height');
  }

  function initBlogPost() {
    buildToc();
    layoutSidebar();
    syncStickySidebarOffset();
    initTocToggle();
    initShareCopy();
    initMediaFallback();
    initSidebarShare();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initBlogPost);
  } else {
    initBlogPost();
  }

  var resizeTimer;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      layoutSidebar();
      syncStickySidebarOffset();
    }, 150);
  });
})();
