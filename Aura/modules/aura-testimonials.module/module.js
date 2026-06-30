(function() {
  var MAX_RETRIES = 40;

  function readBool(value) {
    return value === 'true' || value === '1';
  }

  function initSlider(root) {
    if (!root || root.dataset.splideReady === 'true') return;

    var slider = root.querySelector('[data-splide-root]');
    if (!slider) return;

    var slides = slider.querySelectorAll('.splide__slide');
    var slideCount = slides.length;
    if (!slideCount) return;

    var interval = parseInt(root.getAttribute('data-autoplay'), 10) || 4500;
    var layout = root.getAttribute('data-layout') || 'slider';
    var transition = root.getAttribute('data-transition') || 'slide';
    var showArrows = readBool(root.getAttribute('data-show-arrows'));
    var showPagination = readBool(root.getAttribute('data-show-pagination'));
    var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var isFeatured = layout === 'featured';
    var canLoop = slideCount > 1;
    var useFadeTransition = transition === 'fade';

    root.dataset.splideReady = 'true';

    var base = {
      arrows: showArrows,
      pagination: showPagination,
      autoplay: canLoop && !reduced,
      interval: interval,
      pauseOnHover: true,
      pauseOnFocus: true,
      speed: useFadeTransition ? 800 : 600,
      easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
      rewind: !canLoop
    };

    var options;

    if (useFadeTransition) {
      options = Object.assign({}, base, {
        type: 'fade',
        perPage: 1,
        perMove: 1,
        gap: 0,
        rewind: true
      });
    } else if (isFeatured) {
      options = Object.assign({}, base, {
        type: canLoop ? 'loop' : 'slide',
        perPage: 1,
        perMove: 1,
        gap: 0
      });
    } else {
      options = Object.assign({}, base, {
        type: canLoop ? 'loop' : 'slide',
        perPage: 3,
        perMove: 1,
        gap: '24px',
        breakpoints: {
          991: { perPage: Math.min(2, slideCount), gap: '16px' },
          575: { perPage: 1, gap: '12px' }
        }
      });
    }

    var splide = new Splide(slider, options);
    splide.mount();
  }

  function boot(attempt) {
    attempt = attempt || 0;

    if (!window.Splide) {
      if (attempt < MAX_RETRIES) {
        window.setTimeout(function() { boot(attempt + 1); }, 100);
      }
      return;
    }

    document.querySelectorAll('.aura-testimonials').forEach(initSlider);
  }

  boot();

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function() { boot(); });
  }

  window.addEventListener('load', function() { boot(); });
})();
