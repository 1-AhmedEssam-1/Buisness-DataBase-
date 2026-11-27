// Each entry names one official procedure and its permitted form fields.
// Identity parameters are injected by the server, never trusted from the form.
const actions = {
  customer: {
    'create-cart': ['Create_Cart', 'cart', 'customer_id', []],
    'add-item': ['Add_To_Cart', 'cart', null, ['cart_id:id?', 'product_id:id', 'quantity:quantity', 'notes:text255?'], 'cart'],
    'remove-item': ['Remove_From_Cart', 'cart', null, ['cart_id:id', 'product_id:id'], 'cart'],
    checkout: ['Checkout_Cart', 'orders', null, ['cart_id:id', 'voucher_id:id?', 'payment_method:Cash|Card|Wallet', 'card_id:id?'], 'cart'],
    cancel: ['Cancel_Order', 'orders', null, ['order_id:id'], 'order'],
    reorder: ['Reorder', 'cart', null, ['order_id:id', 'address_id:id'], 'order-address'],
    favorite: ['Toggle_Favorite', 'favorites', 'customer_id', ['item_id:id', 'item_type:Business|Product']],
    feedback: ['Submit_Feedback', 'orders', null, ['suborder_id:id', 'headline:text100', 'description:text500?', 'rating:rating'], 'suborder'],
    'rate-rider': ['Rate_Rider', 'orders', null, ['suborder_id:id', 'rider_rating:rating'], 'suborder']
  },
  partner: {
    register: ['Register_Business', 'business', 'partner_id', ['name:text100', 'description:text255?', 'link_website:text255?', 'zone_id:id', 'opening_hour:time', 'closing_hour:time', 'expected_delivery_time:id', 'phone:phone?', 'business_type:Restaurant|Pharmacy', 'cuisine_type:text50?', 'food_category:text50?', 'pharmacy_type:text50?']],
    update: ['Update_Business_Info', 'business', null, ['business_id:id', 'opening_hour:time?', 'closing_hour:time?', 'phone:phone?', 'link_website:text255?'], 'business'],
    product: ['Upsert_Product', 'products', null, ['business_id:id', 'product_id:id?', 'name:text100', 'description:text255?', 'category:text50', 'price:money', 'is_available:0|1'], 'business-product'],
    availability: ['Toggle_Product_Status', 'products', null, ['product_id:id', 'is_available:0|1'], 'product'],
    promotion: ['Set_Product_Promotion', 'products', null, ['product_id:id', 'discount_amount:money'], 'product']
  },
  rider: {
    availability: ['Set_Rider_Availability', 'home', 'rider_id', ['is_available:0|1']],
    pickup: ['Mark_Picked_Up', 'deliveries', null, ['delivery_id:id'], 'delivery'],
    delivered: ['Mark_Delivered', 'deliveries', null, ['delivery_id:id'], 'delivery']
  },
  admin: {
    approve: ['Approve_Business', 'approvals', 'admin_id', ['business_id:id']],
    reject: ['Reject_Business', 'approvals', 'admin_id', ['business_id:id']],
    suspend: ['Suspend_Business', 'businesses', 'admin_id', ['business_id:id', 'reason:text255']],
    reinstate: ['Reinstate_Business', 'businesses', 'super_admin_id', ['business_id:id']],
    zone: ['Create_Zone', 'zones', 'super_admin_id', ['zone_name:text50', 'delivery_fee:money']],
    fee: ['Update_Zone_Fee', 'zones', 'super_admin_id', ['zone_id:id', 'new_fee:money']],
    assign: ['Assign_Admin_Zone', 'admins', 'super_admin_id', ['admin_id:id', 'zone_id:id']],
    admin: ['Create_Admin', 'admins', 'super_admin_id', ['first_name:text30', 'middle_name:text30?', 'last_name:text30', 'username:text30', 'password:password30', 'email:email', 'phone:phone', 'dob:date', 'role:Super Admin|Zone Admin', 'zone_id:id?']],
    voucher: ['Issue_Voucher', 'vouchers', 'admin_id', ['customer_id:id', 'promo_code:text30', 'is_percentage:0|1', 'amount:money', 'expiry_date:date']],
    blacklist: ['Blacklist_Customer', 'blacklist', 'admin_id', ['customer_id:id', 'reason:text255']],
    lift: ['Lift_Customer_Blacklist', 'blacklist', 'admin_id', ['customer_id:id']]
  }
};

const labels = {
  'create-cart': 'Start a new cart', 'add-item': 'Add to cart', 'remove-item': 'Remove item',
  checkout: 'Place order', cancel: 'Cancel order', reorder: 'Order again', favorite: 'Toggle favorite',
  feedback: 'Leave feedback', 'rate-rider': 'Rate your rider', register: 'Register or resubmit business',
  update: 'Update business details', product: 'Add or edit product', availability: 'Change availability',
  promotion: 'Set product discount', pickup: 'Mark picked up', delivered: 'Mark delivered',
  approve: 'Approve business', reject: 'Reject business', suspend: 'Suspend business',
  reinstate: 'Reinstate business', zone: 'Create delivery zone', fee: 'Update delivery fee',
  assign: 'Assign zone admin', admin: 'Create administrator', voucher: 'Issue voucher',
  blacklist: 'Blacklist customer', lift: 'Lift customer blacklist'
};
module.exports = { actions, labels };
