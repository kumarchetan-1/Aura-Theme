(function () {
  document.querySelectorAll('.aura-blog-listing').forEach(function (root) {
    var filters = root.querySelectorAll('.aura-blog-listing__filter');
    var cards = root.querySelectorAll('[data-topic]');
    if (!filters.length) return;
    filters.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var filter = btn.getAttribute('data-filter');
        filters.forEach(function (b) {
          b.classList.toggle('is-active', b === btn);
          b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
        });
        cards.forEach(function (card) {
          var topic = card.getAttribute('data-topic');
          var show = filter === 'all' || topic === filter;
          card.classList.toggle('is-hidden', !show);
        });
      });
    });
  });
})();
