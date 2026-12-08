// Juniper Supply Co. demo storefront: build configuration.
// This is the ONLY file that differs between the fixed build and a "broken" build.
// Each flag sits on its own line so a regression is a one-line change on a branch.
window.JUNIPER_BUILD = {
  BUILD_ID: 'checkout-2.0',
  CART_COUNT_FIXED: true,
  PROMO_FIXED: false,
  EMAIL_ERROR_FIXED: true,
  GUEST_CHECKOUT_ENABLED: true,
  CONFIRMATION_HEADING: 'Thanks for your order',
};
