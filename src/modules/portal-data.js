const { rows } = require('../utils/sql-access');
const input = require('../utils/input');
const { assertOwnership } = require('./portal-security');

async function load(user, page, query = {}) {
  const sections = [];
  const add = async (title, statement, values = {}) => {
    const records = await rows(statement, { user: user.id, ...values });
    sections.push({ title, records });
    return records;
  };
  const from = query.from_date ? input.date(query.from_date) : '2000-01-01';
  const to = query.to_date ? input.date(query.to_date) : new Date().toISOString().slice(0, 10);
  if (from > to) input.invalid('The start date must be before the end date.');
  const dates = { from_date: from, to_date: to };
  let selections = {};
  let adminIsSuper = false;
  let shop = null;
  const options = (records, id, label) => records.map(row => ({ value: row[id], label: row[label] }));
  const zones = await rows('SELECT * FROM dbo.h_ZoneList');
  selections.zone_id = options(zones, 'zone_id', 'zone_name');
  if (user.role === 'customer') {
    const profile = await rows('SELECT * FROM dbo.h_CustomerProfile(@user)', { user: user.id });
    const addresses = await rows('SELECT * FROM dbo.h_MyAddresses(@user)', { user: user.id });
    const cards = await rows('SELECT * FROM dbo.h_MyCards(@user)', { user: user.id });
    const cart = (await rows('SELECT dbo.h_MyActiveCart(@user) AS cart_id', { user: user.id }))[0].cart_id;
    const businesses = await rows("SELECT business_id, name AS business_name FROM Business WHERE status='Active'");
    const products = await rows("SELECT p.product_id, p.name AS product_name FROM Product p JOIN Business b ON b.business_id=p.business_id WHERE p.is_available=1 AND b.status='Active'");
    const orders = await rows('SELECT * FROM dbo.My_Order_History(@user)', { user: user.id });
    const suborders = await rows('SELECT s.suborder_id, b.name AS business_name FROM SubOrder s JOIN Business b ON b.business_id=s.business_id JOIN Orders o ON o.order_id=s.order_id JOIN Cart c ON c.cart_id=o.cart_id WHERE c.customer_id=@user', { user: user.id });
    const vouchers = await rows('SELECT * FROM dbo.h_MyVouchers(@user)', { user: user.id });
    const cartItems = cart ? await rows('SELECT * FROM dbo.h_CartItems(@cart)', { cart }) : [];
    const favoriteProducts = await rows('SELECT product_id FROM Favorite_Product WHERE customer_id=@user', { user: user.id });
    const favoriteBusinesses = await rows('SELECT business_id FROM Favorite_Business WHERE customer_id=@user', { user: user.id });
    shop = { profile: profile[0], cartId: cart, cartItems, cards, addresses, vouchers, orders,
      selectedVoucher: query.voucher_id ? input.integer(query.voucher_id) : null,
      favorites: { products: favoriteProducts.map(p=>p.product_id), businesses: favoriteBusinesses.map(b=>b.business_id) },
      returnTo: `/customer/${page==='home'?'':page}${page==='business-details'?'?business='+input.integer(query.business):''}` };
    selections = { ...selections,
      address_id: options(addresses, 'address_id', 'description'),
      card_id: cards.map(c => ({ value: c.card_id, label: `${c.card_holder_name} •••• ${c.last_four_digits}` })),
      cart_id: cart ? [{ value: cart, label: 'Your active cart' }] : [],
      product_id: options(products, 'product_id', 'product_name'),
      order_id: orders.map(o => ({ value: o.order_id, label: `Order #${o.order_id} · ${o.status}` })),
      suborder_id: suborders.map(s => ({ value: s.suborder_id, label: `${s.business_name} · delivery #${s.suborder_id}` })),
      voucher_id: options(vouchers, 'voucher_id', 'promo_code'),
      item_id: [...businesses.map(b => ({ value: b.business_id, label: `Business: ${b.business_name}` })), ...products.map(p => ({ value: p.product_id, label: `Product: ${p.product_name}` }))]
    };
    if (page === 'home') {
      sections.push({ title: 'Your account', records: profile });
      await add('Recommended for you', 'SELECT * FROM dbo.Recommended_Products(@user)');
      sections.push({ title: 'Your recent orders', records: orders.slice(0, 5) });
    } else if (page === 'businesses') {
      const keyword = query.keyword ? input.text(query.keyword, 100) : '';
      if (keyword) await add('Search results', 'SELECT * FROM dbo.Search_Platform(@user,@keyword)', { keyword });
      else await add('Businesses', "SELECT d.* FROM dbo.allBusinessProfiles d WHERE d.status='Active'");
      if (profile[0]?.active_address_id && query.category) {
        await add('Nearby category matches', 'SELECT * FROM dbo.Nearby_Businesses_By_Category(@address,@category)', { address: profile[0].active_address_id, category: input.text(query.category, 50) });
      }
    } else if (page === 'business-details') {
      const business = input.integer(query.business);
      const details = await rows("SELECT * FROM dbo.h_BusinessDetails(@business) WHERE status='Active'", { business });
      if (!details.length) input.invalid('This business is not available.');
      sections.push({ title: 'Business details', records: details });
      const menu = await add('Menu and products', 'SELECT * FROM dbo.h_BusinessProducts(@business)', { business });
      menu.forEach(product => { product.business_name = details[0].business_name; });
    } else if (page === 'favorites') {
      await add('Favorite products', 'SELECT * FROM dbo.My_Favorites(@user)');
      await add('Favorite businesses', 'SELECT b.business_id, b.name AS business_name, b.status FROM Favorite_Business f JOIN Business b ON b.business_id=f.business_id WHERE f.customer_id=@user');
      await add('Recommended products', 'SELECT * FROM dbo.Recommended_Products(@user)');
    } else if (page === 'cart' || page === 'checkout') {
      sections.push({ title: 'Your account', records: profile });
      if (cart) {
        await add('Your bag', 'SELECT * FROM dbo.h_CartItems(@cart)', { cart });
        await add('Delivery by business', 'SELECT b.business_id,b.name AS business_name,z.delivery_fee FROM CartItem ci JOIN Product p ON p.product_id=ci.product_id JOIN Business b ON b.business_id=p.business_id JOIN Cart c ON c.cart_id=ci.cart_id JOIN Address a ON a.address_id=c.address_id JOIN Zone z ON z.zone_id=a.zone_id WHERE ci.cart_id=@cart GROUP BY b.business_id,b.name,z.delivery_fee', { cart });
        const totals = await rows('SELECT COALESCE(SUM(line_total),0) AS subtotal FROM dbo.h_CartItems(@cart)', { cart });
        const fees = sections.find(s => s.title === 'Delivery by business').records.reduce((sum, b) => sum + Number(b.delivery_fee), 0);
        let discount = 0;
        if (query.voucher_id) {
          const voucher = input.integer(query.voucher_id);
          if (!vouchers.some(v => v.voucher_id === voucher)) input.invalid('Choose one of your available vouchers.');
          discount = Number((await rows('SELECT dbo.Calculate_Voucher_Discount(@voucher,@subtotal) AS discount', { voucher, subtotal: String(totals[0].subtotal) }))[0].discount);
        }
        sections.push({ title: 'Order summary', records: [{ subtotal: totals[0].subtotal, delivery_fees: fees, voucher_discount: discount, total_amount: Number(totals[0].subtotal) + fees - discount }] });
      } else sections.push({ title: 'Your bag', records: [] });
      sections.push({ title: 'Available vouchers', records: vouchers });
    } else if (page === 'orders') sections.push({ title: 'Your orders', records: orders });
    else if (page === 'order-details') {
      const order = input.integer(query.order);
      await assertOwnership(user, 'order', { order_id: order });
      sections.push({ title: 'Order summary', records: orders.filter(o => o.order_id === order) });
      await add('Deliveries and tracking', 'SELECT * FROM dbo.h_OrderSubOrders(@order)', { order });
      await add('Items', 'SELECT ci.product_id,p.name AS product_name,ci.quantity,ci.unit_price FROM Orders o JOIN CartItem ci ON ci.cart_id=o.cart_id JOIN Product p ON p.product_id=ci.product_id WHERE o.order_id=@order', { order });
    }
  } else if (user.role === 'partner') {
    const businesses = await rows('SELECT * FROM dbo.h_MyBusiness(@user)', { user: user.id });
    const products = await rows('SELECT p.product_id,p.name AS product_name FROM Product p JOIN Business b ON b.business_id=p.business_id WHERE b.partner_id=@user', { user: user.id });
    selections.business_id = options(businesses, 'business_id', 'business_name');
    selections.product_id = options(products, 'product_id', 'product_name');
    if (['home', 'business'].includes(page)) {
      sections.push({ title: 'Your business', records: businesses });
      for (const business of businesses) await add('Contact numbers', 'SELECT * FROM dbo.h_BusinessPhones(@business)', { business: business.business_id });
    }
    if (['home', 'products'].includes(page)) await add('Your products', 'SELECT * FROM dbo.h_MyProducts(@user)');
    if (['home', 'performance'].includes(page)) {
      for (const business of businesses) {
        await add('Sales', 'SELECT * FROM dbo.BusinessSalesReport(@business,@from_date,@to_date)', { business: business.business_id, ...dates });
        await add('Customer feedback', 'SELECT * FROM dbo.BusinessFeedbackOverview(@business)', { business: business.business_id });
      }
    }
  } else if (user.role === 'rider') {
    const deliveries = await rows('SELECT * FROM dbo.My_Active_Deliveries(@user)', { user: user.id });
    selections.delivery_id = deliveries.map(d => ({ value: d.delivery_id, label: `${d.business_name} · ${d.status}` }));
    if (page === 'home') await add('Your rider profile', 'SELECT * FROM dbo.h_RiderProfile(@user)');
    if (['home', 'deliveries'].includes(page)) sections.push({ title: 'Active deliveries', records: deliveries });
    if (page === 'history') await add('Delivery history', 'SELECT * FROM dbo.My_Delivery_History(@user,@from_date,@to_date)', dates);
    if (['home', 'performance'].includes(page)) {
      await add('Earnings', 'SELECT * FROM dbo.My_Earnings(@user,@from_date,@to_date)', dates);
      await add('Customer ratings', 'SELECT * FROM dbo.My_Rating_Summary(@user)');
    }
  } else if (user.role === 'admin') {
    const profile = (await rows('SELECT * FROM dbo.h_AdminProfile(@user)', { user: user.id }))[0];
    if (!profile) input.invalid('Administrator profile not found.');
    const superAdmin = profile.role === 'Super Admin';
    adminIsSuper = superAdmin;
    const scope = { super: superAdmin ? 1 : 0, zone: profile.zone_id };
    const businesses = await rows('SELECT business_id,name AS business_name,status FROM Business WHERE @super=1 OR zone_id=@zone', scope);
    const customers = await rows('SELECT customer_id,customer_name FROM dbo.h_CustomerList WHERE @super=1 OR active_zone=(SELECT zone_name FROM Zone WHERE zone_id=@zone)', scope);
    const admins = superAdmin ? await rows('SELECT * FROM dbo.h_AdminList') : [];
    selections.business_id = options(businesses, 'business_id', 'business_name');
    selections.customer_id = options(customers, 'customer_id', 'customer_name');
    selections.admin_id = options(admins.filter(a => a.role === 'Zone Admin'), 'admin_id', 'admin_name');
    if (page === 'home') {
      sections.push({ title: 'Your administrator profile', records: [profile] });
      if (superAdmin) {
        await add('Platform health', 'SELECT * FROM dbo.Platform_Health_Snapshot()');
        await add('Order reconciliation', 'SELECT * FROM dbo.Reconcile_Order_Totals()');
      } else sections.push({ title: 'Your zone businesses', records: businesses });
    } else if (page === 'businesses') {
      await add('Business directory', 'SELECT v.* FROM dbo.allBusinessProfiles v JOIN Business b ON b.business_id=v.business_id WHERE @super=1 OR b.zone_id=@zone', scope);
      await add('Suspended businesses', 'SELECT v.* FROM dbo.h_SuspendedBusinesses v JOIN Business b ON b.business_id=v.business_id WHERE @super=1 OR b.zone_id=@zone', scope);
    } else if (page === 'approvals') {
      const pending = await add('Pending businesses', 'SELECT v.* FROM dbo.PendingBusinessApprovals v JOIN dbo.Business b ON b.business_id=v.business_id WHERE @super=1 OR b.zone_id=@zone', scope);
      selections.business_id = options(pending, 'business_id', 'business_name');
    }
    else if (page === 'admins') {
      if (!superAdmin) { const error = new Error('Only super admins manage administrator accounts.'); error.status = 403; throw error; }
      sections.push({ title: 'Administrator team', records: admins });
    } else if (page === 'zones') sections.push({ title: 'Delivery zones', records: superAdmin ? zones : zones.filter(z => z.zone_id === profile.zone_id) });
    else if (page === 'vouchers') {
      await add('Active vouchers', 'SELECT v.* FROM dbo.ActiveVouchers v WHERE @super=1 OR dbo.h_AdminCanManageCustomer(@user,v.customer_id)=1', scope);
      sections.push({ title: 'Customers in your scope', records: customers });
    } else if (page === 'blacklist') {
      sections.push({ title: 'Customers in your scope', records: customers });
      await add('Account restrictions', 'SELECT * FROM dbo.h_BlacklistedCustomers WHERE @super=1 OR admin_id=@user', scope);
    } else if (page === 'analytics') {
      const zone = superAdmin ? input.integer(query.zone_id || zones[0]?.zone_id) : profile.zone_id;
      await add('Zone order report', 'SELECT * FROM dbo.ZoneOrderReport(@zone_id,@from_date,@to_date)', { zone_id: zone, ...dates });
      await add('Business counts by zone', 'SELECT v.* FROM dbo.BusinessesPerZone v WHERE @super=1 OR v.zone_id=@zone', scope);
    } else if (['revenue', 'riders', 'market'].includes(page)) {
      if (!superAdmin) { const error = new Error('Platform-wide reports require a super admin.'); error.status = 403; throw error; }
      if (page === 'revenue') await add('Daily revenue', 'SELECT * FROM dbo.Daily_Revenue_Report(@day)', { day: input.date(query.report_date || to) });
      if (page === 'riders') {
        await add('Top riders', 'SELECT * FROM dbo.TopRiders(@from_date,@to_date)', dates);
        await add('Rider performance', 'SELECT * FROM dbo.RiderPerformanceSummary');
      }
      if (page === 'market') {
        await add('Top-selling products', 'SELECT * FROM dbo.TopSellingProducts');
        await add('Business ratings', 'SELECT * FROM dbo.BusinessRatingsSummary');
        await add('Zone delivery performance', 'SELECT * FROM dbo.ZoneDeliveryPerformance');
      }
    }
  }
  return { sections, selections, adminIsSuper, shop, dateRange: { from, to } };
}

module.exports = load;
