(function () {
  'use strict';

  document.querySelectorAll('[data-aura-documentation]').forEach(function (root) {
    var navLinks = root.querySelectorAll('.aura-docs-hub__nav a[href^="#"]');
    var sections = [];
    var progressBar = root.querySelector('.aura-docs-hub__progress span');
    var searchInput = root.querySelector('[data-aura-doc-search]');
    var articles = root.querySelectorAll('.aura-docs-hub__article');

    navLinks.forEach(function (link) {
      var id = link.getAttribute('href');
      if (!id || id.charAt(0) !== '#') return;
      var target = root.querySelector(id);
      if (target) sections.push({ link: link, target: target });
    });

    function setActive() {
      if (!sections.length) return;
      var scroll = window.scrollY + 140;
      var current = sections[0];
      sections.forEach(function (item) {
        if (item.target.offsetTop <= scroll) current = item;
      });
      navLinks.forEach(function (link) {
        link.classList.remove('is-active');
        link.removeAttribute('aria-current');
      });
      if (current) {
        current.link.classList.add('is-active');
        current.link.setAttribute('aria-current', 'true');
      }
    }

    function setProgress() {
      if (!progressBar) return;
      var progressRoot = progressBar.parentElement;
      var docTop = root.offsetTop;
      var docHeight = root.offsetHeight - window.innerHeight;
      var pct = 0;
      if (docHeight > 0) {
        pct = Math.min(100, Math.max(0, ((window.scrollY - docTop) / docHeight) * 100));
      }
      progressBar.style.width = pct + '%';
      if (progressRoot) {
        progressRoot.setAttribute('aria-valuenow', String(Math.round(pct)));
        var hasScrolled = window.scrollY > 12;
        progressRoot.classList.toggle('is-visible', hasScrolled);
        progressRoot.setAttribute('aria-hidden', hasScrolled ? 'false' : 'true');
      }
    }

    function onScroll() {
      setActive();
      setProgress();
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    navLinks.forEach(function (link) {
      link.addEventListener('click', function (event) {
        var id = link.getAttribute('href');
        if (!id || id.charAt(0) !== '#') return;
        var target = root.querySelector(id);
        if (!target) return;
        event.preventDefault();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        if (history.replaceState) history.replaceState(null, '', id);
      });
    });

    if (searchInput && articles.length) {
      searchInput.addEventListener('input', function () {
        var query = searchInput.value.trim().toLowerCase();
        articles.forEach(function (article) {
          var text = article.textContent.toLowerCase();
          var match = !query || text.indexOf(query) !== -1;
          article.classList.toggle('is-hidden', !match);
          article.classList.toggle('is-highlight', match && query.length > 1);
        });
        navLinks.forEach(function (link) {
          var id = link.getAttribute('href');
          var target = id ? root.querySelector(id) : null;
          if (!target) return;
          link.parentElement.classList.toggle('is-hidden', target.classList.contains('is-hidden'));
        });
      });
    }

    root.querySelectorAll('[data-aura-doc-tabs]').forEach(function (tabRoot) {
      var buttons = tabRoot.querySelectorAll('[role="tab"]');
      var panels = tabRoot.querySelectorAll('[role="tabpanel"]');
      buttons.forEach(function (button) {
        button.addEventListener('click', function () {
          var tabId = button.getAttribute('data-tab');
          buttons.forEach(function (btn) {
            btn.setAttribute('aria-selected', btn === button ? 'true' : 'false');
          });
          panels.forEach(function (panel) {
            panel.classList.toggle('is-active', panel.getAttribute('data-panel') === tabId);
          });
        });
      });
    });

    root.querySelectorAll('[data-aura-doc-copy]').forEach(function (button) {
      button.addEventListener('click', function () {
        var block = button.closest('[data-aura-doc-code]');
        if (!block) return;
        var code = block.querySelector('code');
        if (!code) return;
        var text = code.textContent;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(function () {
            button.textContent = 'Copied!';
            setTimeout(function () { button.textContent = 'Copy'; }, 1600);
          });
        }
      });
    });
  });
})();
