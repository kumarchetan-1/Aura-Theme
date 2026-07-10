(function () {
  'use strict';

  function normalizeEmailPrefItem(item, index) {
    if (!item || item.dataset.auraNormalized === 'true') {
      return null;
    }

    var checkbox = item.querySelector('input[type="checkbox"]');
    if (!checkbox) {
      return null;
    }

    if (!checkbox.id) {
      checkbox.id = 'aura-email-pref-' + index;
    }

    if (item.querySelector('.aura-email-pref-layout')) {
      item.dataset.auraNormalized = 'true';
      return checkbox;
    }

    var itemInner = item.querySelector('.item-inner');
    var host = itemInner || item;
    var fakelabel = host.querySelector('.fakelabel');
    var titleText = '';
    var descEl = null;

    if (fakelabel) {
      var titleSpan = fakelabel.querySelector('span');
      if (titleSpan) {
        titleText = titleSpan.textContent.trim();
      }
      descEl = host.querySelector('p:not(.header)');
    } else {
      var label = item.querySelector('label');
      if (label) {
        var labelSpan = label.querySelector('span');
        titleText = (labelSpan ? labelSpan.textContent : label.textContent).trim();
        if (label.getAttribute('for') && !checkbox.id) {
          checkbox.id = label.getAttribute('for');
        }
      } else {
        var siblingLabel = host.querySelector(':scope > label');
        if (siblingLabel) {
          titleText = siblingLabel.textContent.trim();
        }
      }
      descEl = host.querySelector(':scope > p:not(.header)');
    }

    if (descEl && descEl.textContent.replace(/\s+/g, '').length === 0) {
      descEl = null;
    }

    var layout = document.createElement('div');
    layout.className = 'aura-email-pref-layout';

    var checkboxWrap = document.createElement('div');
    checkboxWrap.className = 'aura-email-pref-checkbox';
    checkbox.parentNode.removeChild(checkbox);
    checkboxWrap.appendChild(checkbox);

    var copy = document.createElement('div');
    copy.className = 'aura-email-pref-copy';

    if (titleText) {
      var title = document.createElement('label');
      title.className = 'aura-email-pref-title';
      title.setAttribute('for', checkbox.id);
      title.textContent = titleText;
      copy.appendChild(title);
    }

    if (descEl) {
      descEl.classList.add('aura-email-pref-description');
      copy.appendChild(descEl);
    }

    layout.appendChild(checkboxWrap);
    layout.appendChild(copy);

    if (itemInner) {
      itemInner.innerHTML = '';
      itemInner.appendChild(layout);
    } else {
      item.innerHTML = '';
      item.appendChild(layout);
    }

    item.dataset.auraNormalized = 'true';
    return checkbox;
  }

  function wireEmailPreferenceItems(form) {
    if (!form || form.dataset.auraPrefsReady === 'true') {
      return;
    }

    var items = form.querySelectorAll('.item, .subscribe-options > p:not(.header)');

    items.forEach(function (item, index) {
      var checkbox = normalizeEmailPrefItem(item, index);
      if (!checkbox) {
        return;
      }

      item.classList.add('aura-email-pref-item');

      var labelText = item.textContent.toLowerCase();
      if (labelText.indexOf('unsubscribe') !== -1) {
        item.classList.add('aura-email-pref-item--unsubscribe');
      }

      checkbox.addEventListener('click', function (event) {
        event.stopPropagation();
      });

      item.addEventListener('click', function (event) {
        if (checkbox.disabled) {
          return;
        }

        if (event.target === checkbox || event.target.closest('label') || event.target.closest('a')) {
          return;
        }

        checkbox.checked = !checkbox.checked;
        checkbox.dispatchEvent(new Event('change', { bubbles: true }));
      });
    });

    form.dataset.auraPrefsReady = 'true';
  }

  function initSearchResultsHeader() {
    var queryEl = document.querySelector('[data-aura-search-query]');
    if (!queryEl) {
      return;
    }

    var params = new URLSearchParams(window.location.search);
    var term = (params.get('term') || params.get('q') || '').trim();

    if (term) {
      queryEl.textContent = 'Showing results for \u201c' + term + '\u201d';
    }
  }

  function getMembershipMessageText(el) {
    if (!el) {
      return '';
    }

    return el.textContent.replace(/\s+/g, '');
  }

  function isValidMembershipMessage(text) {
    if (!text) {
      return false;
    }

    var normalized = text.toLowerCase();
    return normalized !== 'undefined' && normalized !== 'null';
  }

  function wireMembershipShowPassword(root) {
    if (!root) {
      return;
    }

    root.querySelectorAll('a[class*="show-password"]').forEach(function (link) {
      if (link.dataset.auraShowPasswordReady === 'true') {
        return;
      }

      var field = link.closest('.hs-form-field');
      var input = field ? field.querySelector('input[type="password"], input[type="text"]') : null;
      var href = link.getAttribute('href') || '';
      var match = href.match(/show_password\(['"]([^'"]+)['"]\)/);

      if (!input && match) {
        input = document.getElementById(match[1]);
      }

      if (!input) {
        return;
      }

      var showLabel = link.textContent.trim() || 'Show password';
      var hideLabel = /^show\b/i.test(showLabel)
        ? showLabel.replace(/^show\b/i, 'Hide')
        : 'Hide password';

      link.setAttribute('href', '#');
      link.setAttribute('role', 'button');

      link.addEventListener('click', function (event) {
        event.preventDefault();

        var isPassword = input.type === 'password';
        input.type = isPassword ? 'text' : 'password';
        link.textContent = isPassword ? hideLabel : showLabel;
        link.setAttribute('aria-pressed', isPassword ? 'true' : 'false');
      });

      link.dataset.auraShowPasswordReady = 'true';
    });
  }

  function wireMembershipFormLabels(form) {
    if (!form) {
      return;
    }

    form.querySelectorAll('.hs-form-field label[for]').forEach(function (label) {
      var fieldId = label.getAttribute('for');
      if (!fieldId) {
        return;
      }

      var input = form.querySelector('#' + CSS.escape(fieldId));
      if (input && !input.id) {
        input.id = fieldId;
      }
    });
  }

  function wireMembershipConsentFields(root) {
    if (!root) {
      return;
    }

    root.querySelectorAll('input[type="checkbox"][name="explicit_consent"]').forEach(function (checkbox) {
      var field = checkbox.closest('.hs-form-field');
      var label = field ? field.querySelector('label[for], label') : null;

      if (label && checkbox.id) {
        label.setAttribute('for', checkbox.id);
      }

      if (field) {
        field.classList.add('aura-membership-consent-field');
      }
    });
  }

  function cleanupMembershipShell(root) {
    if (!root || root.dataset.auraMembershipReady === 'true') {
      return;
    }

    root.querySelectorAll('.hs-form-field').forEach(function (field) {
      var hasControl = field.querySelector('input:not([type="hidden"]), textarea, select');
      var messageEl = field.querySelector('.hs-error-msg, .hs-membership-global-error, .hs-membership-global-message');
      var messageText = getMembershipMessageText(messageEl);
      var hasMessage = isValidMembershipMessage(messageText);

      field.classList.remove(
        'aura-membership-alert',
        'aura-membership-alert--error',
        'aura-membership-alert--success',
        'aura-membership-requirements'
      );

      if (!hasControl && !hasMessage) {
        field.hidden = true;
        field.classList.add('aura-membership-field--empty');
      } else {
        field.hidden = false;
        field.classList.remove('aura-membership-field--empty');

        if (!hasControl && hasMessage) {
          if (field.id === 'hs-membership-password-requirements' || field.classList.contains('form-input-validation-message')) {
            field.classList.add('aura-membership-requirements');
          } else {
            field.classList.add('aura-membership-alert');

            if (field.querySelector('.hs-membership-global-message')) {
              field.classList.add('aura-membership-alert--success');
            } else {
              field.classList.add('aura-membership-alert--error');
            }
          }
        }
      }
    });

    root.querySelectorAll('#hs-membership-password-requirements, .form-input-validation-message').forEach(function (field) {
      field.classList.add('aura-membership-requirements');
    });

    var form = root.querySelector('form#hs-membership-form, form');
    if (form) {
      wireMembershipFormLabels(form);
    }

    wireMembershipConsentFields(root);
    wireMembershipShowPassword(root);

    root.dataset.auraMembershipReady = 'true';
  }

  function initMembershipForms() {
    document.querySelectorAll('.aura-system-membership-form, .aura-system-split__membership').forEach(cleanupMembershipShell);
  }

  function initEmailPrefsForm() {
    wireEmailPreferenceItems(document.getElementById('email-prefs-form'));
  }

  function initSystemPages() {
    initMembershipForms();
    initEmailPrefsForm();
    initSearchResultsHeader();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initSystemPages);
  } else {
    initSystemPages();
  }
})();
