const express = require("express");
const repository = require("./customer.repository");
const requireLogin = require("../../middleware/authentication");
const requireRole = require("../../middleware/authorization");
const renderCustomer = require("../../ui/render-customer");
const router = express.Router();

router.use(requireLogin, requireRole("customer"));
router.use((req, res, next) => {
  if (req.method === 'POST' && (!req.body._csrf || req.body._csrf !== req.session.csrf)) {
    return res.status(403).send('Your form expired. Refresh this page and try again.');
  }
  next();
});

function positiveInteger(value) {
  const number = Number(value);
  return Number.isInteger(number) && number > 0 ? number : null;
}

function message(code) {
  const messages = {
    0: "Saved successfully.",
    "-1": "Invalid details. Check your input.",
    "-2": "This record already exists.",
    "-3": "You do not have permission for this record.",
    "-4": "This address is being used and cannot be changed or deleted."
  };

  return messages[code] || "The action could not be completed.";
}

function validAddress(body) {
  return (
    typeof body.description === "string" &&
    body.description.trim().length > 0 &&
    body.description.length <= 150 &&
    positiveInteger(body.zone_id)
  );
}
async function renderAddresses(req, res, notice = "") {
  const addresses = await repository.getAddresses(
    req.session.user.id
  );

  const zones = await repository.getZones();

  return renderCustomer(req, res, "addresses", {
    addresses,
    zones,
    notice
  });
}

async function renderCards(req, res, notice = "") {
  const cards = await repository.getCards(
    req.session.user.id
  );

  return renderCustomer(req, res, "cards", {
    cards,
    notice
  });
}
router.get("/addresses", async (req, res, next) => {
  try {
    await renderAddresses(req, res);
  } catch (error) {
    next(error);
  }
});

router.post("/addresses", async (req, res, next) => {
  try {
    if (!validAddress(req.body)) {
      return await renderAddresses(req, res.status(400), "Check the address and zone.This is not a vailid one");
    }

    const code = await repository.addAddress(
      req.session.user.id,
      req.body.description.trim(),
      positiveInteger(req.body.zone_id)
    );

    await renderAddresses(req, res, message(code));
  } catch (error) {
    next(error);
  }
});

router.post("/addresses/:id/update", async (req, res, next) => {
  try {
    const id = positiveInteger(req.params.id);

    if (!id || !validAddress(req.body)) {
      return await renderAddresses(req, res.status(400), "Check the address details.");
    }

    const code = await repository.changeAddress(
      req.session.user.id,
      id,
      req.body.description.trim(),
      positiveInteger(req.body.zone_id),
      "Update"
    );

    await renderAddresses(req, res, message(code));
  } catch (error) {
    next(error);
  }
});

router.post("/addresses/:id/delete", async (req, res, next) => {
  try {
    const id = positiveInteger(req.params.id);
    if (!id) return res.status(400).send("Invalid address ID.");

    const code = await repository.changeAddress(
      req.session.user.id, id, null, null, "Delete"
    );

    await renderAddresses(req, res, message(code));
  } catch (error) {
    next(error);
  }
});

router.post("/addresses/:id/active", async (req, res, next) => {
  try {
    const id = positiveInteger(req.params.id);
    if (!id) return res.status(400).send("Invalid address ID.");

    const code = await repository.activateAddress(req.session.user.id, id);
    await renderAddresses(req, res, message(code));
  } catch (error) {
    next(error);
  }
});

router.get("/cards", async (req, res, next) => {
  try {
    await renderCards(req, res);
  } catch (error) {
    next(error);
  }
});

router.post("/cards", async (req, res, next) => {
  try {
    const { card_no, card_holder_name, expiration_date } = req.body;

    if (
      typeof card_no !== "string" ||
      !/^[0-9]{16}$/.test(card_no) ||
      typeof card_holder_name !== "string" ||
      !card_holder_name.trim() ||
      card_holder_name.length > 100 ||
      !/^\d{4}-\d{2}-\d{2}$/.test(expiration_date || "") ||
      Number.isNaN(Date.parse(expiration_date))
    ) {
      return await renderCards(req, res.status(400), "Check the card details.");
    }

    const code = await repository.addCard(req.session.user.id, req.body);
    await renderCards(req, res, message(code));
  } catch (error) {
    next(error);
  }
});

module.exports = router;
