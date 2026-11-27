/* All interactions here are explicitly local design previews, not SQL writes. */
const $ = (selector, parent = document) => parent.querySelector(selector);
const $$ = (selector, parent = document) => [...parent.querySelectorAll(selector)];
let toastTimer;
function toast(message) {
  const element = $("#toast");
  if (!element) return;
  element.textContent = message;
  element.classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => element.classList.remove("visible"), 4200);
}

const modalTypes = {
  address: ["A new place to call local.", [["Address label", "text", "Home, work, somewhere lovely"], ["Zone", "select", "Maadi|Zamalek|New Cairo|Heliopolis"], ["Full address", "textarea", "Street, building, apartment and any helpful details"]]],
  card: ["Keep checkout effortless.", [["Card-holder name", "text", "Name on card"], ["Card number", "card", "16 digits"], ["Expiration date", "date", ""]]],
  reorder: ["A favorite, all over again.", [["Deliver to", "select", "Home · Maadi|Work · Maadi"]]],
  feedback: ["Leave a little love.", [["Headline", "text", "How was your order?"], ["Business rating", "select", "5 stars|4 stars|3 stars|2 stars|1 star"], ["Rider rating", "select", "5 stars|4 stars|3 stars|2 stars|1 star"], ["Your feedback", "textarea", "Tell us what made your day"]]],
  zone: ["Hello, new neighborhood.", [["Zone name", "text", "Neighborhood name"], ["Delivery fee (EGP)", "number", "25"]]],
  "zone-fee": ["A fair fee for every doorstep.", [["New delivery fee (EGP)", "number", "25"]]],
  admin: ["Welcome to the team.", [["First name", "text", "First name"], ["Last name", "text", "Last name"], ["Username", "text", "Username"], ["Email", "email", "you@example.com"], ["Password", "password", "Temporary password"], ["Phone", "phone", "11 digits"], ["Role", "select", "Zone Admin|Super Admin"], ["Zone", "select", "Maadi|Zamalek|New Cairo|Heliopolis"]]],
  "assign-zone": ["A neighborhood to look after.", [["Assign zone", "select", "Maadi|Zamalek|New Cairo|Heliopolis"]]],
  voucher: ["Give a little delight.", [["Customer", "select", "Ahmed Salem|Sara Mostafa|Nour Ali"], ["Promo code", "text", "LOCAL10"], ["Discount type", "select", "Percentage|Fixed amount"], ["Amount", "number", "10"], ["Expiry date", "date", ""]]],
  blacklist: ["Restrict a customer account?", [["Customer", "select", "Sample Customer|Ahmed Salem|Sara Mostafa"], ["Reason", "textarea", "Explain the reason for this restriction"]]],
  suspend: ["Suspend this business?", [["Suspension reason", "textarea", "Explain why this business is being suspended"]]],
  product: ["Something good for your menu.", [["Product name", "text", "Your next local favorite"], ["Category", "text", "Egyptian"], ["Price (EGP)", "number", "65"], ["Availability", "select", "Available|Unavailable"], ["Description", "textarea", "What makes it special?"]]],
  promotion: ["A little offer to love.", [["Fixed discount (EGP)", "number", "Maximum 50% of the product price"]]],
  "register-business": ["Bring your business to Dashly.", [["Business name", "text", "Your business name"], ["Business type", "select", "Restaurant|Pharmacy"], ["Zone", "select", "Maadi|Zamalek|New Cairo"], ["Description", "textarea", "Tell the neighborhood about your business"]]],
};

function openModal(type) {
  const [title, fields] = modalTypes[type] || modalTypes.address;
  $("#modal-title").textContent = title;
  const description = $("#modal-description");
  description.textContent = type === "blacklist" ? "Blacklisting can cancel eligible orders and remove unused vouchers. This preview will not restrict an actual account." : type === "suspend" ? "Suspension hides the business and can cancel eligible suborders with refunds. This preview makes no database changes." : type === "reorder" ? "Eligible products would be copied into a new cart. This is a form preview only." : "Try the form below. This design preview does not save changes to SQL Server.";
  const container = $("#modal-fields");
  container.replaceChildren();
  for (const [label, type, placeholder] of fields) {
    const wrapper = document.createElement("label");
    wrapper.append(document.createTextNode(label));
    const input = document.createElement(type === "select" ? "select" : type === "textarea" ? "textarea" : "input");
    input.required = true;
    input.name = label.toLowerCase().replace(/[^a-z]+/g, "-");
    if (type === "select") {
      for (const value of placeholder.split("|")) { const option = document.createElement("option"); option.value = value; option.textContent = value; input.append(option); }
    } else if (type === "textarea") { input.rows = 3; input.placeholder = placeholder; wrapper.style.gridColumn = "1 / -1"; }
    else { input.type = ["card", "phone"].includes(type) ? "text" : type; input.placeholder = placeholder; if (type === "number") { input.min = "0"; input.step = "0.01"; } if (["card", "phone"].includes(type)) { input.inputMode = "numeric"; input.pattern = type === "card" ? "[0-9]{16}" : "[0-9]{11}"; input.maxLength = type === "card" ? 16 : 11; input.autocomplete = "off"; } }
    wrapper.append(input); container.append(wrapper);
  }
  $("#modal-form").reset();
  $("#action-modal").showModal();
}

document.addEventListener("click", event => {
  const target = event.target.closest("button, a, [data-menu-close]");
  if (!target) return;
  if (target.hasAttribute("data-menu-open")) document.body.classList.add("nav-open");
  if (target.hasAttribute("data-menu-close")) document.body.classList.remove("nav-open");
  if (target.dataset.toast) toast(target.dataset.toast);
  if (target.dataset.modal) openModal(target.dataset.modal);
  if (target.hasAttribute("data-close-modal")) $("#action-modal").close();
  if (target.hasAttribute("data-favorite")) { event.preventDefault(); const saved = target.getAttribute("aria-pressed") !== "true"; target.setAttribute("aria-pressed", String(saved)); target.classList.toggle("saved", saved); toast(saved ? "Saved to your preview favorites. A little love goes far." : "Removed from preview favorites."); }
  if (target.hasAttribute("data-add")) { const current = Number(sessionStorage.getItem("dashly-preview-cart-count") || 3); sessionStorage.setItem("dashly-preview-cart-count", String(current + 1)); $$("[data-cart-count]").forEach(el => el.textContent = current + 1); toast("Added to the preview bag. SQL cart integration comes next."); }
  if (target.hasAttribute("data-toggle-password")) { const input = $("input", target.parentElement); input.type = input.type === "password" ? "text" : "password"; target.textContent = input.type === "password" ? "Show" : "Hide"; target.setAttribute("aria-label", input.type === "password" ? "Show password" : "Hide password"); }
  if (target.dataset.confirm) { openConfirmation(target.dataset.confirm, !target.hasAttribute("data-blocked-confirm")); }
  if (target.hasAttribute("data-set-address")) { $$(".address-card").forEach(card => { card.classList.remove("selected"); $(".address-status", card).className = "address-status badge badge-neutral"; $(".address-status", card).textContent = "Saved address"; $("[data-set-address]", card).textContent = "Deliver here"; }); const card = target.closest(".address-card"); card.classList.add("selected"); $(".address-status", card).className = "address-status badge badge-purple"; $(".address-status", card).textContent = "Active address"; target.textContent = "Currently delivering here"; toast("Active address changed in this preview only."); }
  if (target.dataset.statusAction) { const row = target.closest("tr"); const badge = $("[data-status]", row); const next = target.dataset.statusAction; openConfirmation(`${next === "Rejected" ? "Reject this application?" : next === "Active" && badge.textContent.trim() === "Blacklisted" ? "Lift this account restriction?" : "Update this record?"} This changes only the design preview.`, true, () => { badge.textContent = next; badge.className = `badge ${next === "Active" ? "badge-green" : "badge-red"}`; row.dataset.category = next; target.disabled = true; toast("Record updated in this page preview only."); }); }
  if (target.hasAttribute("data-toggle-product")) { const badge = $("[data-availability]", target.closest(".product-card")); const available = badge.textContent !== "Available"; badge.textContent = available ? "Available" : "Unavailable"; badge.className = `badge ${available ? "badge-green" : "badge-neutral"}`; toast("Product availability updated in the preview only."); }
  if (target.hasAttribute("data-copy")) { if (navigator.clipboard) navigator.clipboard.writeText(target.dataset.copy).then(() => toast("Voucher code copied.")).catch(() => toast(`Voucher: ${target.dataset.copy}`)); else toast(`Voucher: ${target.dataset.copy}`); }
  if (target.hasAttribute("data-delivery-next")) { const badge = $("[data-delivery-status]", target.closest("[data-delivery]")); if (badge.textContent.trim() === "Assigned") { badge.textContent = "Picked Up"; target.textContent = "Mark as delivered"; toast("Pickup marked in this preview. No SQL delivery was changed."); } else { badge.textContent = "Delivered"; badge.className = "badge badge-green"; target.textContent = "Delivery completed"; target.disabled = true; toast("A little happiness delivered—in the preview only."); } }
  if (target.dataset.quantity) { const row = target.closest("[data-cart-line]"); const value = $("[data-quantity-value]", row); const next = Number(value.textContent) + Number(target.dataset.quantity); if (next > 10) return toast("A maximum of 10 per product. Lower the quantity to continue."); if (next < 1) return toast("Use the remove button to take this item out of the preview cart."); value.textContent = next; updateTotals(); }
  if (target.hasAttribute("data-remove-cart")) { target.closest("[data-cart-line]").remove(); updateTotals(); toast("Item removed from this preview cart."); }
  if (target.hasAttribute("data-voucher")) { const code = $("#voucher-code").value.trim().toUpperCase(); if (code !== "LOCAL10") return toast("For this preview, use LOCAL10 to see a 10% item discount."); document.body.dataset.discount = "0.1"; updateTotals(); toast("LOCAL10 applied to the preview subtotal."); }
  if (target.hasAttribute("data-checkout-confirm")) openConfirmation("Preview this order? This will not place an order, charge a payment, deduct wallet funds, or use a real voucher.", true, () => { toast("Order confirmation preview complete. No order or payment was created."); });
  if (target.hasAttribute("data-report-filter")) toast("Date selection captured. These illustrative figures will update when SQL reports are connected.");
  if (target.hasAttribute("data-export")) exportTable();
  if (target.hasAttribute('data-export-table') && target.tagName === 'BUTTON') {
    const table = target.closest('.live-section')?.querySelector('table');
    if (table) {
      const safe = value => /^[=+@\-\t\r]/.test(value) ? `'${value}` : value;
      const csv = [...table.rows].map(row => [...row.cells].map(cell => `"${safe(cell.textContent.trim()).replaceAll('"','""')}"`).join(',')).join('\r\n');
      const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
      const link = document.createElement('a'); link.href=url; link.download='dashly-report.csv'; link.click(); URL.revokeObjectURL(url);
    }
  }
  if (target.hasAttribute("data-sort")) { const grid = $(".filter-grid"); if (grid) [...grid.children].sort((a,b) => (a.dataset.search || "").localeCompare(b.dataset.search || "")).forEach(el => grid.append(el)); toast("Preview results sorted by name."); }
  if (target.hasAttribute("data-filter")) { $$("[data-filter]").forEach(button => { button.classList.toggle("active", button === target); button.setAttribute("aria-pressed", String(button === target)); }); applyFilters(); }
});

function openConfirmation(message, allowed, callback) {
  $("#modal-title").textContent = allowed ? "One little confirmation." : "This action isn’t available.";
  $("#modal-description").textContent = message;
  $("#modal-fields").replaceChildren();
  const form = $("#modal-form");
  form.dataset.confirmOnly = "true";
  const button = $("button[type=submit]", form);
  button.textContent = allowed ? "Confirm preview" : "Got it";
  form.confirmCallback = callback || (() => toast(allowed ? "Confirmed in preview only. No database changes were made." : "Order cancellation would be rejected after pickup."));
  $("#action-modal").showModal();
}

document.addEventListener("submit", event => {
  const form = event.target;
  if (form.hasAttribute("data-access-form")) { event.preventDefault(); window.location.href = `/preview/${form.dataset.role}`; }
  if (form.hasAttribute("data-preview-form")) {
    event.preventDefault();
    if (form.confirmCallback) { form.confirmCallback(); form.confirmCallback = null; }
    else toast("Preview checked. No records were saved or sent to SQL Server.");
    if (form.closest("dialog")) { form.closest("dialog").close(); form.reset(); }
  }
});

$("#action-modal")?.addEventListener("close", () => { const form = $("#modal-form"); form.confirmCallback = null; delete form.dataset.confirmOnly; $("button[type=submit]", form).textContent = "Try in preview"; form.reset(); });
document.addEventListener("input", event => { if (event.target.hasAttribute("data-search-input")) applyFilters(); });
document.addEventListener("change", event => { if (event.target.hasAttribute("data-rider-availability")) { const text = $("[data-availability-text]", event.target.closest("label")); text.textContent = event.target.checked ? "Available for deliveries" : "Taking a little break"; toast("Availability changed in preview only. Current deliveries stay assigned."); } });

function applyFilters() {
  const category = $("[data-filter].active")?.dataset.filter || "All";
  const search = $("[data-search-input]")?.value.toLowerCase().trim() || "";
  const items = $$("[data-category], [data-search]").filter(el => !el.closest(".role-switch"));
  let shown = 0;
  for (const item of items) { const visible = (category === "All" || item.dataset.category === category) && (!search || (item.dataset.search || item.textContent).toLowerCase().includes(search)); item.hidden = !visible; if (visible) shown++; }
  const empty = $(".filter-empty"); if (empty) empty.hidden = shown > 0;
}

function updateTotals() {
  const rows = $$("[data-cart-line]");
  let subtotal = 250, delivery = 40;
  if ($(".cart-line") || window.location.pathname.endsWith("/cart")) {
    subtotal = rows.reduce((sum, row) => sum + Number(row.dataset.price) * Number($("[data-quantity-value]", row).textContent), 0);
    delivery = rows.length * 20;
    $("[data-bowl-total]").textContent = `EGP ${(rows.find(row => row.dataset.price === "65") ? Number($("[data-quantity-value]", rows.find(row => row.dataset.price === "65")).textContent) * 65 : 0).toFixed(2)}`;
    $("[data-pizza-total]").textContent = `EGP ${(rows.find(row => row.dataset.price === "120") ? Number($("[data-quantity-value]", rows.find(row => row.dataset.price === "120")).textContent) * 120 : 0).toFixed(2)}`;
    $$(".summary-business").forEach((section, i) => section.hidden = !rows.some(row => row.dataset.price === (i === 0 ? "65" : "120")));
  }
  const discount = subtotal * Number(document.body.dataset.discount || 0);
  const total = $("[data-cart-total]"); if (total) total.textContent = `EGP ${(subtotal + delivery - discount).toFixed(2)}`;
  const discountRow = $(".summary-discount"); if (discountRow) { discountRow.hidden = discount === 0; $("[data-discount-value]").textContent = `− EGP ${discount.toFixed(2)}`; }
}

function exportTable() {
  const table = $("[data-export-table]");
  if (!table) return;
  const csv = $$('tr', table).map(row => $$('th,td', row).map(cell => `"${cell.textContent.trim().replaceAll('"', '""')}"`).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
  const link = document.createElement("a"); link.href = url; link.download = "dashly-sample-report.csv"; link.click(); URL.revokeObjectURL(url); toast("Sample report exported. These are illustrative figures.");
}

try { const count = sessionStorage.getItem("dashly-preview-cart-count"); if (count) $$("[data-cart-count]").forEach(el => el.textContent = count); } catch { /* Storage can be unavailable in private contexts. */ }
const category = new URLSearchParams(window.location.search).get("category");
if (category) $$("[data-filter]").find(button => button.dataset.filter === category)?.click();
