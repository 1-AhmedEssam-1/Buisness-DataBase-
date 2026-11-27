const express = require('express');
const crypto = require('crypto');
const { rows, procedure } = require('../utils/sql-access');
const { actions, labels } = require('../modules/portal-actions');
const { assertOwnership, parseField } = require('../modules/portal-security');
const load = require('../modules/portal-data');
const render = require('../ui/render-live');
const pages = require('../ui/pages');
const input = require('../utils/input');
const { sql, pool } = require('../config/database');
const cartService = require('../modules/customer/cart-service');

const router = express.Router();

router.use('/:role', async (req, res, next) => {
  if (!Object.hasOwn(pages, req.params.role)) return next('router');
  if (!req.session.user) return res.redirect(`/login?role=${req.params.role}`);
  if (req.session.user.role !== req.params.role) return res.status(403).send('This page is not available to your account.');
  try {
    const account = await rows("SELECT user_id FROM Users WHERE user_id=@user AND account_status='Active'", { user: req.session.user.id });
    if (!account.length) return req.session.destroy(() => res.redirect('/login'));
    if (!req.session.csrf) req.session.csrf = crypto.randomBytes(24).toString('hex');
    res.locals.customerAccount = null;
    res.locals.customerCart = { count: 0 };
    if (req.session.user.role === 'customer') {
      res.locals.customerAccount = (await rows('SELECT * FROM dbo.h_CustomerProfile(@user)', { user: req.session.user.id }))[0];
      res.locals.customerCart = (await rows('SELECT COALESCE(SUM(quantity),0) AS count FROM dbo.h_CartItems(dbo.h_MyActiveCart(@user))', { user: req.session.user.id }))[0];
    }
    next();
  } catch (error) { next(error); }
});

for (const role of Object.keys(pages)) {
  router.get([`/${role}`, `/${role}/:page`], async (req, res, next) => {
    const page = req.params.page || 'home';
    // The existing address/card handlers retain their dedicated connected templates.
    if (role === 'customer' && ['addresses', 'cards'].includes(page)) return next();
    if (page !== 'password' && !Object.hasOwn(pages[role], page)) return next();
    try {
      if (page === 'password') return render(req, res, page, { passwordPage: true });
      const details = await load(req.session.user, page, req.query);
      const forms = Object.entries(actions[role])
        .filter(([key, definition]) => (key === 'checkout' ? 'checkout' : definition[1]) === page || (role === 'customer' && page === 'business-details' && ['Add_To_Cart', 'Toggle_Favorite'].includes(definition[0])))
        .filter(([key]) => role !== 'admin' || details.adminIsSuper || !['reinstate','zone','fee','assign','admin'].includes(key))
        .map(([key, definition]) => ({ key, title: labels[key], fields: definition[3], confirmation: ['cancel', 'checkout', 'reject', 'suspend', 'blacklist', 'delivered'].includes(key) }));
      // Cart creation and adding products also belong on the menu/explore screens.
      if (role === 'customer' && ['businesses', 'business-details'].includes(page)) {
        for (const key of ['create-cart', 'add-item', 'favorite']) {
          if (!forms.some(f => f.key === key)) forms.push({ key, title: labels[key], fields: actions.customer[key][3] });
        }
      }
      if (role === 'customer') forms.length = 0;
      render(req, res, page, { ...details, forms, passwordPage: false });
    } catch (error) { next(error); }
  });

  router.post(`/${role}/actions/:action`, async (req, res, next) => {
    const definition = actions[role][req.params.action];
    if (!definition) return res.status(404).send('Action not found.');
    try {
      if (!req.body._csrf || req.body._csrf !== req.session.csrf) return res.status(403).send('Your form expired. Refresh the page and try again.');
      const [name, destination, identity, fields, scope] = definition;
      const values = Object.fromEntries(fields.map(field => parseField(field, req.body)));
      if (identity) values[identity] = req.session.user.id;
      let result;
      if (role === 'customer' && req.params.action === 'add-item') {
        result = await cartService.addItem(req.session.user.id, values.product_id, values.quantity, values.notes, values.cart_id);
      } else {
        await assertOwnership(req.session.user, scope, values);
        result = { code: await procedure(name, values) };
      }
      const code = result.code;
      const messages = {
        0: 'Your changes were saved.',
        '-1': 'Check the supplied details. A record may be missing or an input invalid.',
        '-2': 'This record already exists or there is already an active cart.',
        '-3': 'This account does not have permission for that action.',
        '-4': 'The current status does not allow this action.',
        '-5': 'The business and delivery address must be in the same zone.',
        '-6': 'The resulting quantity would exceed the limit.',
        '-7': 'Payment could not be made. Check the card expiry/ownership or wallet balance.',
        '-8': 'No rider is available in this delivery zone. Please try again later.',
        '-9': 'Your cart is empty. Add a product before checkout.'
      };
      const successes = { Checkout_Cart: 'Your order has been placed. View it in My orders.', Add_To_Cart: 'Added to your bag.', Remove_From_Cart: 'Removed from your bag.', Reorder: 'Your available favorites are ready in a new bag.', Cancel_Order: 'Your order was cancelled. Any eligible refund is shown below.', Submit_Feedback: 'Thank you for your feedback.', Rate_Rider: 'Thank you for rating your rider.' };
      const message = code === 0 ? successes[name] || messages[0] : name==='Add_To_Cart' && code===-1 && !res.locals.customerAccount?.active_address_id ? 'Choose an active delivery address before adding products.' : messages[code] || `The action was rejected (code ${code}).`;
      if (code===0 && name==='Toggle_Favorite') {
        const table = values.item_type==='Business'?'Favorite_Business':'Favorite_Product';
        const column = values.item_type==='Business'?'business_id':'product_id';
        result.saved = (await rows(`SELECT 1 AS saved FROM ${table} WHERE customer_id=@user AND ${column}=@item`, { user: req.session.user.id, item: values.item_id })).length>0;
      }
      if (req.get('accept')?.includes('application/json')) return res.status(code === 0 ? 200 : 400).json({ ...result, message });
      req.session.notice = message;
      if (role === 'customer' && typeof req.body.return_to === 'string' && /^\/customer\/(businesses|business-details|favorites|cart|order-details)(\?|$)/.test(req.body.return_to)) {
        return res.redirect(req.body.return_to);
      }
      if (role==='customer' && name==='Checkout_Cart' && code!==0) return res.redirect('/customer/checkout');
      res.redirect(`/${role}/${destination === 'home' ? '' : destination}`);
    } catch (error) { next(error); }
  });

  router.post(`/${role}/password`, async (req, res, next) => {
    try {
      if (req.body._csrf !== req.session.csrf) return res.status(403).send('Refresh the form and try again.');
      const old = parseField('old_password:password30', req.body)[1];
      const password = parseField('new_password:password30', req.body)[1];
      if (password !== req.body.new_password_repeat) input.invalid('The new passwords do not match.');
      const result = await pool.request()
        .input('user_id', sql.Int, req.session.user.id)
        .input('old_password', sql.VarChar(30), old)
        .input('new_password', sql.VarChar(30), password)
        .input('new_password_repeat', sql.VarChar(30), req.body.new_password_repeat)
        .output('success', sql.Bit)
        .execute('dbo.Change_Password');
      req.session.notice = result.output.success ? 'Your password was changed.' : 'Check your old password and enter a different new password.';
      res.redirect(`/${role}/password`);
    } catch (error) { next(error); }
  });
}

module.exports = router;
