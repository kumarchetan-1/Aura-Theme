(function () {
  'use strict';

  var ITEM_SELECTORS = [
    '.aura-faq-item',
    '.aura-faq-popular__item',
    '.aura-faq-categories__card'
  ].join(',');

  var SECTION_SELECTORS = [
    '.aura-faq',
    '.aura-faq-popular',
    '.aura-faq-categories'
  ].join(',');

  function matchesQuery(text, query) {
    if (!query) return true;
    var haystack = text.toLowerCase();
    var needle = query.toLowerCase();
    if (haystack.indexOf(needle) !== -1) return true;
    return needle.split(/\s+/).every(function (word) {
      return word.length > 1 && haystack.indexOf(word) !== -1;
    });
  }

  document.querySelectorAll('[data-aura-faq-search]').forEach(function (searchRoot) {
    var form = searchRoot.querySelector('form');
    var input = searchRoot.querySelector('[data-aura-faq-search-input]');
    var emptyEl = searchRoot.querySelector('[data-aura-faq-search-empty]');
    if (!input) return;

    var page = searchRoot.closest('[data-aura-faq-page]') || document;

    function filterFaqs() {
      var query = input.value.trim();
      var visibleCount = 0;

      page.querySelectorAll(ITEM_SELECTORS).forEach(function (item) {
        var match = matchesQuery(item.textContent, query);
        item.classList.toggle('is-hidden', !match);
        item.setAttribute('aria-hidden', match ? 'false' : 'true');

        if (match) {
          visibleCount += 1;
          if (query && item.tagName === 'DETAILS') {
            item.open = true;
          }
        }
      });

      page.querySelectorAll(SECTION_SELECTORS).forEach(function (section) {
        var items = section.querySelectorAll(ITEM_SELECTORS);
        var anyVisible = Array.from(items).some(function (el) {
          return !el.classList.contains('is-hidden');
        });
        section.classList.toggle('aura-faq-section--filtered-out', query.length > 0 && !anyVisible);
      });

      if (emptyEl) {
        emptyEl.hidden = !query || visibleCount > 0;
      }
    }

    input.addEventListener('input', filterFaqs);

    if (form) {
      form.addEventListener('submit', function (event) {
        event.preventDefault();
        filterFaqs();

        var query = input.value.trim();
        if (!query) return;

        var firstMatch = page.querySelector(ITEM_SELECTORS.split(',').map(function (selector) {
          return selector.trim() + ':not(.is-hidden)';
        }).join(','));

        if (firstMatch) {
          firstMatch.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      });
    }
  });
})();
