/* Standard Commodities Group - site scripts: mobile menu, smooth scroll, enquiry form, legal modals */
(function () {
  'use strict';

  var CONTACT_EMAIL = 'info@stancom.com.au';
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* Footer year */
  var yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* Mobile menu */
  var menuBtn = document.getElementById('menu-button');
  var menu = document.getElementById('mobile-menu');

  function setMenu(open) {
    if (!menuBtn || !menu) return;
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menu.hidden = !open;
    var iconOpen = menuBtn.querySelector('[data-icon="open"]');
    var iconClose = menuBtn.querySelector('[data-icon="close"]');
    if (iconOpen) iconOpen.classList.toggle('hidden', open);
    if (iconClose) iconClose.classList.toggle('hidden', !open);
  }

  if (menuBtn && menu) {
    menuBtn.addEventListener('click', function () {
      setMenu(menuBtn.getAttribute('aria-expanded') !== 'true');
    });
    menu.addEventListener('click', function (e) {
      if (e.target.closest('a')) setMenu(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menuBtn.getAttribute('aria-expanded') === 'true') {
        setMenu(false);
        menuBtn.focus();
      }
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth >= 1024) setMenu(false);
    });
  }

  /* Smooth scroll for in-page links, moving focus to the target for keyboard users */
  document.addEventListener('click', function (e) {
    var link = e.target.closest('a[href^="#"]');
    if (!link) return;
    var hash = link.getAttribute('href');
    if (!hash || hash.length < 2) return;
    var target = document.getElementById(hash.slice(1));
    if (!target) return;
    e.preventDefault();
    target.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'start' });
    if (history.pushState) history.pushState(null, '', hash);
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
  });

  /* Enquiry form: client-side validation, then a prefilled email in the visitor's own email app */
  var form = document.getElementById('contact-form');
  var statusEl = document.getElementById('form-status');
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  var PHONE_RE = /^[+()\d\s.-]{6,20}$/;

  function field(name) { return form.elements[name]; }

  function setError(input, message) {
    var err = document.getElementById(input.id + '-error');
    if (message) {
      input.setAttribute('aria-invalid', 'true');
      if (err) { err.textContent = message; err.hidden = false; }
    } else {
      input.removeAttribute('aria-invalid');
      if (err) { err.textContent = ''; err.hidden = true; }
    }
  }

  function validateField(input) {
    var value = input.value.trim();
    var msg = '';
    switch (input.name) {
      case 'name':
        if (!value) msg = 'Please enter your name.';
        break;
      case 'email':
        if (!value) msg = 'Please enter your email address.';
        else if (!EMAIL_RE.test(value)) msg = 'Please enter a valid email address, for example name@company.com.au.';
        break;
      case 'phone':
        if (value && !PHONE_RE.test(value)) msg = 'Please enter a valid phone number, or leave this field blank.';
        break;
      case 'topic':
        if (!value) msg = 'Please choose what your enquiry is about.';
        break;
      case 'message':
        if (!value) msg = 'Please enter a message.';
        else if (value.length < 10) msg = 'Please add a little more detail (at least 10 characters).';
        break;
    }
    setError(input, msg);
    return !msg;
  }

  function setStatus(type, html) {
    if (!statusEl) return;
    statusEl.className = type === 'ok' ? 'status-ok' : (type === 'error' ? 'status-error' : '');
    statusEl.innerHTML = html;
  }

  if (form) {
    var checked = ['name', 'email', 'phone', 'topic', 'message'];
    var attempted = false;

    checked.forEach(function (name) {
      var input = field(name);
      if (!input) return;
      input.addEventListener('blur', function () {
        if (attempted || input.value.trim()) validateField(input);
      });
      input.addEventListener('input', function () {
        if (input.getAttribute('aria-invalid') === 'true') validateField(input);
      });
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      attempted = true;
      var firstInvalid = null;
      checked.forEach(function (name) {
        var input = field(name);
        if (input && !validateField(input) && !firstInvalid) firstInvalid = input;
      });

      if (firstInvalid) {
        setStatus('error', 'Please correct the highlighted fields and try again.');
        firstInvalid.focus();
        return;
      }

      var name = field('name').value.trim();
      var org = field('organisation').value.trim();
      var email = field('email').value.trim();
      var phone = field('phone').value.trim();
      var topic = field('topic').value.trim();
      var message = field('message').value.trim();

      var subject = 'Website enquiry: ' + topic + ' - ' + name + (org ? ' (' + org + ')' : '');
      var body = [
        message,
        '',
        '---',
        'Name: ' + name,
        org ? 'Organisation: ' + org : null,
        'Email: ' + email,
        phone ? 'Phone: ' + phone : null,
        'Enquiry about: ' + topic,
        '',
        'Sent from the enquiry form at standardcommoditiesaustraliaptyltd.shop'
      ].filter(function (line) { return line !== null; }).join('\r\n');

      var href = 'mailto:' + CONTACT_EMAIL +
        '?subject=' + encodeURIComponent(subject) +
        '&body=' + encodeURIComponent(body);

      window.location.href = href;

      setStatus('ok',
        '<strong>Your email app has opened with your message. Press send to reach us.</strong> ' +
        'If no email app opened, please email us directly at ' +
        '<a class="text-link" href="mailto:' + CONTACT_EMAIL + '">' + CONTACT_EMAIL + '</a> ' +
        'or call <a class="text-link" href="tel:+61293398400">+61 2 9339 8400</a>.');
    });
  }

  /* Legal modals (native <dialog>, Esc closes) */
  var lastTrigger = null;

  function openModal(dialog) {
    if (!dialog) return;
    if (typeof dialog.showModal === 'function') {
      dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
    }
    document.documentElement.classList.add('modal-open');
    var closeBtn = dialog.querySelector('[data-modal-close]');
    if (closeBtn) closeBtn.focus();
  }

  function closeModal(dialog) {
    if (!dialog) return;
    if (typeof dialog.close === 'function') {
      dialog.close();
    } else {
      dialog.removeAttribute('open');
      onClosed();
    }
  }

  function onClosed() {
    document.documentElement.classList.remove('modal-open');
    if (lastTrigger) lastTrigger.focus();
  }

  document.querySelectorAll('[data-modal-open]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      lastTrigger = btn;
      openModal(document.getElementById(btn.getAttribute('data-modal-open')));
    });
  });

  document.querySelectorAll('dialog.legal-modal').forEach(function (dialog) {
    dialog.addEventListener('close', onClosed);
    dialog.querySelectorAll('[data-modal-close]').forEach(function (btn) {
      btn.addEventListener('click', function () { closeModal(dialog); });
    });
    // Click on the backdrop closes the dialog
    dialog.addEventListener('click', function (e) {
      if (e.target === dialog) closeModal(dialog);
    });
    // Fallback Esc handling for browsers without native dialog support
    dialog.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && typeof dialog.showModal !== 'function') closeModal(dialog);
    });
  });
})();
