const icons = require("./icons");

function renderCustomer(req, res, page, details = {}) {
  const user = req.session.user;

  const navigation = [...require('./data').nav.customer, ['Account', [['password', 'Change password', 'shield']]]];

  const headings = {
    addresses: {
      title: "Where’s home today?",
      eyebrow: "YOUR DELIVERY ADDRESSES",
      subtitle: "Keep your addresses together and choose where your next order goes."
    },
    cards: {
      title: "A smoother checkout.",
      eyebrow: "YOUR SAVED CARDS",
      subtitle: "Your payment details, neatly in one place."
    }
  };

  const heading = headings[page];
  const name = user.name || "Customer";

  return res.render("workspace", {
    ...heading,

    role: "customer",
    page,
    kind: "customer-account",
    base: "/customer",

    icons,
    navigation,

    person: {
      name,
      initials: name.slice(0, 2).toUpperCase(),
      role: "Customer",
      caption: "A little local goes a long way."
    },

    // The existing workspace expects this variable.
    data: { people: {} },

    live: true,
    csrf: req.session.csrf,
    notice: "",
    addresses: [],
    zones: [],
    cards: [],

    ...details
  });
}

module.exports = renderCustomer;
