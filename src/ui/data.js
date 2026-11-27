const businesses = [
  { id: 1, name: "Koshary El Tahrir", subtitle: "Egyptian comfort, made with love", category: "Egyptian", rating: "4.9", reviews: "240+", time: "20–30 min", fee: 20, art: "bowl", color: "peach", tag: "Neighborhood favorite", zone: "Maadi" },
  { id: 2, name: "Pizza Roma", subtitle: "A little slice of happiness", category: "Pizza", rating: "4.8", reviews: "180+", time: "25–35 min", fee: 20, art: "pizza", color: "lavender", tag: "Fresh from the oven", zone: "Maadi" },
  { id: 3, name: "Seif Pharmacy", subtitle: "Your everyday care essentials", category: "Pharmacy", rating: "4.9", reviews: "120+", time: "15–25 min", fee: 20, art: "care", color: "mint", tag: "Care, delivered", zone: "Maadi" },
  { id: 4, name: "Sweet Corner", subtitle: "There’s always room for dessert", category: "Desserts", rating: "4.7", reviews: "95+", time: "20–30 min", fee: 25, art: "dessert", color: "pink", tag: "A sweet little break", zone: "New Cairo" },
];
const products = [
  { id: 1, name: "Signature Koshary", business: "Koshary El Tahrir", category: "Egyptian", price: 65, old: 80, art: "bowl", color: "peach", description: "Rice, lentils, crispy onions & our signature tomato sauce." },
  { id: 2, name: "Margherita Pizza", business: "Pizza Roma", category: "Pizza", price: 120, old: 0, art: "pizza", color: "lavender", description: "Stone-baked dough, fresh mozzarella & basil." },
  { id: 3, name: "Strawberry Cloud", business: "Sweet Corner", category: "Desserts", price: 55, old: 65, art: "dessert", color: "pink", description: "A little pot of strawberry, vanilla & happiness." },
  { id: 4, name: "Everyday Care Kit", business: "Seif Pharmacy", category: "Pharmacy", price: 95, old: 0, art: "care", color: "mint", description: "A thoughtfully packed collection of care essentials." },
];
const orders = [
  { id: "DH-1028", business: "Koshary El Tahrir + Pizza Roma", date: "Today, 12:42 PM", status: "In Progress", total: 290, items: "3 items · 2 businesses", art: "bowl", color: "peach" },
  { id: "DH-1021", business: "Pizza Roma", date: "Yesterday, 7:15 PM", status: "Delivered", total: 140, items: "1 item · 1 business", art: "pizza", color: "lavender" },
  { id: "DH-1016", business: "Seif Pharmacy", date: "Nov 22, 10:20 AM", status: "Delivered", total: 115, items: "2 items · 1 business", art: "care", color: "mint" },
];
const people = {
  customer: { name: "Ahmed", full: "Ahmed Salem", initials: "AS", role: "Customer", caption: "A little local goes a long way." },
  admin: { name: "Mona", full: "Mona Hassan", initials: "MH", role: "Super Admin", caption: "Keep the neighborhood moving." },
  partner: { name: "Tarek", full: "Tarek Fouad", initials: "TF", role: "Business partner", caption: "Good things are growing here." },
  rider: { name: "Ali", full: "Ali Ibrahim", initials: "AI", role: "Delivery rider", caption: "Every delivery makes a difference." },
};
const nav = {
  customer: [["Your space", [["home", "Overview", "grid"], ["businesses", "Explore nearby", "search"], ["favorites", "Your favorites", "heart"], ["orders", "My orders", "bag"]]], ["Your essentials", [["addresses", "My addresses", "pin"], ["cards", "Saved cards", "card"], ["cart", "Your cart", "bag"], ["checkout", "Checkout", "wallet"]]]],
  admin: [["Workspace", [["home", "Overview", "grid"], ["businesses", "Businesses", "store"], ["approvals", "Approvals", "check"], ["admins", "Admin team", "users"]]], ["Platform", [["vouchers", "Vouchers", "ticket"], ["blacklist", "Customer governance", "shield"], ["zones", "Delivery zones", "pin"], ["analytics", "Zone insights", "chart"], ["revenue", "Revenue", "wallet"], ["riders", "Rider leaderboard", "bike"], ["market", "Market insights", "star"]]]],
  partner: [["Your business", [["home", "Overview", "grid"], ["business", "Business profile", "store"], ["products", "Your products", "bag"], ["performance", "Performance", "chart"]]]],
  rider: [["On the road", [["home", "Overview", "grid"], ["deliveries", "Active deliveries", "bike"], ["history", "Delivery history", "clock"], ["performance", "Earnings & ratings", "chart"]]]],
};
module.exports = { businesses, products, orders, people, nav };
