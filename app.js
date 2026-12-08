/* Juniper Supply Co. demo storefront. All state is in memory: a reload resets everything.
   No storage, no network requests, no dialogs, no navigation. */
(function () {
  'use strict';
  var BUILD = Object.assign({
    BUILD_ID: 'unknown',
    CART_COUNT_FIXED: true,
    PROMO_FIXED: true,
    EMAIL_ERROR_FIXED: true,
    GUEST_CHECKOUT_ENABLED: true,
    CONFIRMATION_HEADING: 'Thanks for your order',
  }, window.JUNIPER_BUILD || {});

  var PRODUCTS = [
    { id: 'backpack', name: 'Field Backpack', blurb: 'Waxed canvas, 22 litres.', cents: 8000,
      art: '<path d="M38 34c0-9 5-14 12-14s12 5 12 14v30a6 6 0 0 1-6 6H44a6 6 0 0 1-6-6z" fill="#1f4d3f"/><path d="M44 20c0-5 3-8 6-8s6 3 6 8" fill="none" stroke="#1f4d3f" stroke-width="3"/><rect x="43" y="44" width="14" height="14" rx="3" fill="#cfe3c4"/><path d="M38 38h24" stroke="#cfe3c4" stroke-width="2"/>' },
    { id: 'tote', name: 'Canvas Tote', blurb: 'Heavy cotton, reinforced base.', cents: 3200,
      art: '<path d="M32 36h36l-4 32H36z" fill="#c8793f"/><path d="M41 36c0-10 3-16 9-16s9 6 9 16" fill="none" stroke="#8c4f22" stroke-width="3"/><circle cx="50" cy="52" r="5" fill="#f6e3cf"/>' },
    { id: 'mug', name: 'Enamel Mug', blurb: 'Camp classic, 350 ml.', cents: 1800,
      art: '<rect x="33" y="30" width="28" height="34" rx="4" fill="#f3f1ea" stroke="#2c3a35" stroke-width="3"/><path d="M61 38h5a6 6 0 0 1 6 6v4a6 6 0 0 1-6 6h-5" fill="none" stroke="#2c3a35" stroke-width="3"/><path d="M33 36h28" stroke="#2c3a35" stroke-width="3"/><path d="M42 22c-2-3 2-4 0-7M52 22c-2-3 2-4 0-7" fill="none" stroke="#9aa8a1" stroke-width="2" stroke-linecap="round"/>' },
  ];
  var SHIPPING = { standard: 500, express: 1500 };
  var PROMO_CODE = 'SAVE10';
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  var state;
  function reset() {
    state = { cart: {}, view: 'shop', cartOpen: false, status: '', promoApplied: false, promoMsg: '',
      shipping: 'standard', guest: false };
  }
  reset();

  var $ = function (id) { return document.getElementById(id); };
  var money = function (cents) { return '$' + (cents / 100).toFixed(2); };
  var product = function (id) { return PRODUCTS.find(function (p) { return p.id === id; }); };
  var cartIds = function () { return PRODUCTS.map(function (p) { return p.id; }).filter(function (id) { return state.cart[id]; }); };
  var count = function () { return cartIds().reduce(function (n, id) { return n + state.cart[id]; }, 0); };
  var subtotal = function () { return cartIds().reduce(function (n, id) { return n + state.cart[id] * product(id).cents; }, 0); };
  // PROMO_FIXED=false reproduces the bug: the code is reported as applied but no discount is calculated.
  var discount = function () { return state.promoApplied && BUILD.PROMO_FIXED ? Math.round(subtotal() * 0.1) : 0; };

  // Each summary row is ONE visible text line, e.g. "Subtotal $80.00".
  function row(label, value, cls) {
    return '<p class="row' + (cls ? ' ' + cls : '') + '"><span>' + label + '</span> <span>' + value + '</span></p>';
  }
  function discountRow() { return discount() ? row('Discount', '−' + money(discount())) : ''; }
  function lines(removable) {
    return cartIds().map(function (id) {
      var p = product(id);
      return '<li><div><p class="line-name">' + p.name + '</p><p class="fine">Qty ' + state.cart[id] + ' · ' + money(p.cents * state.cart[id]) + '</p></div>' +
        (removable ? '<button type="button" class="btn link" data-remove="' + id + '" aria-label="Remove ' + p.name + '">Remove</button>' : '') + '</li>';
    }).join('');
  }

  function render() {
    var n = count(), has = n > 0;
    // CART_COUNT_FIXED=false reproduces the bug: the header count never updates.
    $('cart-count').textContent = 'Cart (' + (BUILD.CART_COUNT_FIXED ? n : 0) + ')';
    $('status').hidden = !state.status; $('status').textContent = state.status;

    $('view-shop').hidden = state.view !== 'shop';
    $('view-checkout').hidden = state.view !== 'checkout';
    $('view-confirm').hidden = state.view !== 'confirm';

    var open = state.view === 'shop' && state.cartOpen;
    $('cart').hidden = !open;
    $('view-shop').classList.toggle('with-cart', open);
    $('view-cart').setAttribute('aria-expanded', String(open));
    $('cart-empty').hidden = has; $('cart-filled').hidden = !has;
    $('cart-lines').innerHTML = lines(true);
    $('cart-totals').innerHTML = row('Subtotal', money(subtotal())) + discountRow() + row('Total', money(subtotal() - discount()), 'grand');
    $('guest').hidden = !BUILD.GUEST_CHECKOUT_ENABLED;
    $('promo-msg').hidden = !state.promoMsg; $('promo-msg').textContent = state.promoMsg;
    $('apply-code').disabled = !$('promo').value.trim();

    var ship = SHIPPING[state.shipping], orderTotal = subtotal() - discount() + ship;
    $('guest-note').hidden = !state.guest;
    $('ship-standard').setAttribute('aria-pressed', String(state.shipping === 'standard'));
    $('ship-express').setAttribute('aria-pressed', String(state.shipping === 'express'));
    $('summary-lines').innerHTML = lines(false);
    $('checkout-totals').innerHTML = row('Items', money(subtotal())) + discountRow() + row('Shipping', money(ship)) + row('Order total', money(orderTotal), 'grand');
    $('confirm-h').textContent = BUILD.CONFIRMATION_HEADING;
    if (state.view !== 'confirm') $('confirm-totals').innerHTML = row('Order total', money(orderTotal), 'grand');
  }

  function emailValid() { return EMAIL_RE.test($('email').value.trim()); }
  function showEmailError(show) {
    // EMAIL_ERROR_FIXED=false reproduces the bug: an invalid email produces no message.
    var visible = show && BUILD.EMAIL_ERROR_FIXED;
    $('email-error').hidden = !visible;
    $('email-error').textContent = visible ? 'Enter a valid email address' : '';
    $('email').setAttribute('aria-invalid', String(Boolean(show)));
  }
  function go(view) { state.view = view; state.status = ''; render(); $('main').focus({ preventScroll: true }); window.scrollTo(0, 0); }
  function clearPromo() { state.promoApplied = false; state.promoMsg = ''; $('promo').value = ''; }

  $('product-list').innerHTML = PRODUCTS.map(function (p) {
    return '<li class="card"><div class="art"><svg viewBox="0 0 100 84" aria-hidden="true">' + p.art + '</svg></div>' +
      '<h2 class="card-name">' + p.name + '</h2><p class="fine">' + p.blurb + '</p><p class="price">' + money(p.cents) + '</p>' +
      '<button type="button" class="btn primary" data-add="' + p.id + '" aria-label="Add to cart: ' + p.name + '">Add to cart</button></li>';
  }).join('');

  document.addEventListener('click', function (e) {
    var t = e.target.closest('button'); if (!t) return;
    if (t.dataset.add) { state.cart[t.dataset.add] = (state.cart[t.dataset.add] || 0) + 1; state.cartOpen = true; state.status = 'Added to cart'; render(); }
    else if (t.dataset.remove) { delete state.cart[t.dataset.remove]; state.status = ''; if (!count()) clearPromo(); render(); }
  });
  $('view-cart').onclick = function () { state.view = 'shop'; state.cartOpen = true; state.status = ''; render(); };
  $('close-cart').onclick = $('continue-shopping').onclick = function () { state.cartOpen = false; state.status = ''; render(); };

  $('promo').addEventListener('input', function () {
    var code = $('promo').value.trim().toUpperCase();
    if (!state.promoApplied) state.promoMsg = code ? 'Code ready: ' + code : '';
    render();
  });
  function applyCode() {
    var code = $('promo').value.trim().toUpperCase(); if (!code) return;
    if (code === PROMO_CODE) { state.promoApplied = true; state.promoMsg = 'Code ' + PROMO_CODE + ' applied'; }
    else { state.promoApplied = false; state.promoMsg = 'Code not recognised'; }
    state.status = ''; render();
  }
  $('apply-code').onclick = applyCode;
  $('promo').addEventListener('keydown', function (e) { if (e.key === 'Enter') applyCode(); });

  $('checkout').onclick = function () { state.guest = false; go('checkout'); };
  $('guest').onclick = function () { state.guest = true; go('checkout'); };
  $('back-to-cart').onclick = function () { state.cartOpen = true; go('shop'); };
  $('ship-standard').onclick = function () { state.shipping = 'standard'; render(); };
  $('ship-express').onclick = function () { state.shipping = 'express'; render(); };
  $('email').addEventListener('input', function () { showEmailError($('email').value.trim() !== '' && !emailValid()); });
  $('place-order').onclick = function () {
    if (!emailValid()) { showEmailError(true); $('email').focus(); return; }
    // Freeze the confirmation total, then empty the cart: the order is complete.
    render(); state.cart = {}; clearPromo(); state.cartOpen = false;
    go('confirm');
  };
  $('new-order').onclick = function () {
    reset(); clearPromo(); $('email').value = 'guest@juniper.example'; $('fullname').value = 'Sample Shopper'; showEmailError(false); go('shop');
  };

  $('build-id').textContent = 'Build ' + BUILD.BUILD_ID + '.';
  render();
})();
