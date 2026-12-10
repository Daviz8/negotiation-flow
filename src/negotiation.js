

export const MAX_NEGOTIATION_ROUNDS = 5;

export const ERROR_CODES = Object.freeze({
  INVALID_PRICE: "INVALID_PRICE",
  INVALID_NEGOTIATION_COUNT: "INVALID_NEGOTIATION_COUNT",
  NEGOTIATION_CLOSED: "NEGOTIATION_CLOSED",
  MAX_ROUNDS_EXCEEDED: "MAX_ROUNDS_EXCEEDED",
  NO_PENDING_OFFER: "NO_PENDING_OFFER",
  ALREADY_RESPONDED: "ALREADY_RESPONDED",
  INVALID_RESPONSE: "INVALID_RESPONSE",
  INVALID_COUNTER_PRICE: "INVALID_COUNTER_PRICE",
  COUNTER_PRICE_NOT_ALLOWED: "COUNTER_PRICE_NOT_ALLOWED",
});

export class NegotiationError extends Error {
  constructor(message, code, details = {}) {
    super(message);
    this.name = "NegotiationError";
    this.code = code;
    this.details = details;
  }
}

export const SALE_STATUS = Object.freeze({
  SUBMITTED: "submitted",
  NEGOTIATING: "negotiating",
  COUNTER_PRICE_SENT: "counter_price_sent",
  OFFER_ACCEPTED: "offer_accepted",
  APPOINTMENT_SCHEDULED: "appointment_scheduled",
  BOUGHT: "bought",
  REJECTED: "rejected",
});

// Checks if the money is valid and greater than zero.
function positiveMoney(value, fieldName) {
  const amount = Number(value);

  if (!Number.isFinite(amount) || amount <= 0) {
    throw new TypeError(
     ` ${fieldName} must be a number greater than zero.`
    );
  }

  return amount;
}

 // Initialize a new copy of the sale.
function copySale(sale) {
  if (!sale || typeof sale !== "object") {
    throw new TypeError("sale must be an object.");
  }

  const copiedSale = { ...sale };

  // Copy the negotiations array without changing the original array .
  if (Array.isArray(sale.negotiations)) {
    copiedSale.negotiations = sale.negotiations.map((round) => {
      return { ...round };
    });
  } else {
    copiedSale.negotiations = [];
  }

  // Validate and set the negotiation count
  const rawCount = sale.negotiationCount;
  if (rawCount !== undefined && rawCount !== null && rawCount !== "") {
    const count = Number(rawCount);
    if (!Number.isInteger(count) || count < 0) {
      throw new NegotiationError(
        "negotiationCount must be a non-negative integer.",
        ERROR_CODES.INVALID_NEGOTIATION_COUNT,
        { provided: rawCount }
      );
    }
    copiedSale.negotiationCount = count;
  } else {
    copiedSale.negotiationCount = 0;
  }

  return copiedSale;
}

/**
 * Create the next admin offer.
 * The negotiation-flow workflow allows at most 4 rounds.
 * Returns { saleRequest } or throws an Error if no more rounds are allowed.
 */
export function createOffer(saleInput,{ offerPrice, message = "",
   now = new Date() } = {}) {

  const sale = copySale(saleInput);
  const price = positiveMoney(offerPrice, "offerPrice");

  // Prevent new offers on closed negotiations
  const closedStatuses = [
    SALE_STATUS.OFFER_ACCEPTED,
    SALE_STATUS.REJECTED,
    SALE_STATUS.BOUGHT,
  ];
  if (closedStatuses.includes(sale.status)) {
    throw new NegotiationError(
      `Cannot create offer: negotiation is already ${sale.status}.`,
      ERROR_CODES.NEGOTIATION_CLOSED,
      { currentStatus: sale.status }
    );
  }

  if (sale.negotiationCount >= MAX_NEGOTIATION_ROUNDS) {
    throw new NegotiationError(
      "Negotiation limit reached. This request is rejected.",
      ERROR_CODES.MAX_ROUNDS_EXCEEDED,
      { maxRounds: MAX_NEGOTIATION_ROUNDS, currentRound: sale.negotiationCount }
    );
  }

  // Close an older unanswered offer before adding a new one (i.e if ).
  sale.negotiations = sale.negotiations.map((round) => {
    if (round.sellerResponse === "pending") {
      return {
        ...round,
        sellerResponse: "rejected",
        respondedAt: now,
      };
    } else {
      return round;
    }
  });

  // Increase the negotiation count by one.
  sale.negotiationCount += 1;

  // Update the sale status.
  sale.status = SALE_STATUS.NEGOTIATING;

  // Add the new offer to the negotiations array.
  sale.negotiations.push({
    trialNumber: sale.negotiationCount,
    adminOfferPrice: price,
    message: String(message || "").trim(),
    sellerResponse: "pending",
    counterPrice: 0,
    counterMessage: "",
    createdAt: now,
  });

  return { saleRequest: sale };
}

/**
 * Record the seller's response to the latest pending offer.
 * response must be "accepted" or "rejected".
 * A positive counterPrice on rejection moves the request to counter_price_sent.
 */
export function respondToOffer(
  saleInput,
  {
    response,
    counterPrice = 0,
    counterMessage = "",
    now = new Date(),
  } = {}
) {
  const sale = copySale(saleInput);

  if (!["accepted", "rejected"].includes(response)) {
    throw new NegotiationError(
      'response must be "accepted" or "rejected".',
      ERROR_CODES.INVALID_RESPONSE,
      { provided: response }
    );
  }

  // Get the latest negotiation round.
  const latest = sale.negotiations.at(-1);

  if (!latest) {
    throw new NegotiationError(
      "No admin offer found to respond to.",
      ERROR_CODES.NO_PENDING_OFFER
    );
  }

  // Make sure this offer has not already been answered.
  if (latest.sellerResponse !== "pending") {
    throw new NegotiationError(
      "This offer has already been responded to.",
      ERROR_CODES.ALREADY_RESPONDED,
      { trialNumber: latest.trialNumber }
    );
  }

  // Prevent responding on closed negotiations (after the offer-specific check)
  const closedStatuses = [
    SALE_STATUS.OFFER_ACCEPTED,
    SALE_STATUS.REJECTED,
    SALE_STATUS.BOUGHT,
  ];
  if (closedStatuses.includes(sale.status)) {
    throw new NegotiationError(
      `Cannot respond: negotiation is already ${sale.status}.`,
      ERROR_CODES.NEGOTIATION_CLOSED,
      { currentStatus: sale.status }
    );
  }

  // Convert the counter-price to a number.
  // Convert the counter-price to a number.
// Convert the counter-price to a number.
  let counter;

  if (
    counterPrice === undefined ||
    counterPrice === null ||
    counterPrice === ""
  ) {
    counter = 0;
  } else {
    counter = Number(counterPrice);
  }

  // Validate counter-price
  if (!Number.isFinite(counter) || counter < 0) {
    throw new NegotiationError(
      "counterPrice must be zero or a positive number.",
      ERROR_CODES.INVALID_COUNTER_PRICE,
      { provided: counterPrice }
    );
  }

  // On acceptance, counterPrice must be 0
  if (response === "accepted" && counter !== 0) {
    throw new NegotiationError(
      "counterPrice must be 0 when response is 'accepted'.",
      ERROR_CODES.COUNTER_PRICE_NOT_ALLOWED,
      { provided: counter }
    );
  }

  // Record the seller's response and response time.
  latest.sellerResponse = response;
  latest.respondedAt = now;

  // Handle an accepted offer.
  if (response === "accepted") {
    latest.counterPrice = 0;
    latest.counterMessage = "";

    sale.status = SALE_STATUS.OFFER_ACCEPTED;
    sale.acceptedPrice = Number(latest.adminOfferPrice);

    return {
      saleRequest: sale,
      finalRejected: false,
    };
  } else {
    // Handle a rejected offer.
    latest.counterPrice = counter;
    latest.counterMessage = String(counterMessage || "").trim();
  }

  // Check whether the maximum negotiation rounds have been reached.
  if (sale.negotiationCount >= MAX_NEGOTIATION_ROUNDS) {
    sale.status = SALE_STATUS.REJECTED;

    return {
      saleRequest: sale,
      finalRejected: true,
    };
  }

  // Set the appropriate status based on the counter-price.
  if (counter > 0) {
    sale.status = SALE_STATUS.COUNTER_PRICE_SENT;
  } else {
    sale.status = SALE_STATUS.NEGOTIATING;
  }

  return {
    saleRequest: sale,
    finalRejected: false,
  };
}
