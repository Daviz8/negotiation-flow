# negotiation-flow

A lightweight, framework-independent JavaScript package for managing price negotiations between parties. It provides a pure logic engine for creating offers, recording responses, tracking negotiation rounds, and managing negotiation statuses — with no dependency on any database or web framework.

## Features

- Create price offers.
- Accept or reject offers.
- Submit counter-prices.
- Track negotiation rounds.
- Automatically close previous unanswered offers.
- Prevent responses to offers that have already been answered.
- Enforce a configurable maximum negotiation-round limit through `MAX_NEGOTIATION_ROUNDS`.
- Avoid directly modifying the original sale object when updating negotiation data.
- Validate `negotiationCount` to prevent invalid state.
- Prevent new offers/responses after a negotiation is closed (accepted, rejected, or bought).
- Throw typed `NegotiationError` instances with specific error codes for predictable error handling.
- Full TypeScript support via included type definitions.
- Works with JavaScript applications without requiring a specific framework.

## Installation

Install the package using npm:

```bash
npm install negotiation-flow
```

## TypeScript Support

Type definitions are included. No additional `@types` package is needed.

```ts
import { createOffer, respondToOffer, SALE_STATUS, NegotiationError, ERROR_CODES } from "negotiation-flow";

const sale = {
  status: SALE_STATUS.SUBMITTED,
  negotiationCount: 0,
  negotiations: [],
  acceptedPrice: 0,
};

try {
  const result = createOffer(sale, { offerPrice: 50000 });
  console.log(result.saleRequest.status); // "negotiating"
} catch (e) {
  if (e instanceof NegotiationError) {
    console.error(e.code); // e.g. "MAX_ROUNDS_EXCEEDED"
    console.error(e.details); // { maxRounds, currentRound }
  }
}
```

## Quick Start

```js
import { createOffer, respondToOffer, SALE_STATUS } from "negotiation-flow";

const sale = {
  status: SALE_STATUS.SUBMITTED,
  negotiationCount: 0,
  negotiations: [],
  acceptedPrice: 0,
};

// Administrator creates an offer.
const offerResult = createOffer(sale, {
  offerPrice: 50000,
  message: "My offer for this item",
});

const saleWithOffer = offerResult.saleRequest;

console.log(saleWithOffer.status);
// "negotiating"

// Seller accepts the offer.
const responseResult = respondToOffer(saleWithOffer, {
  response: "accepted",
});

console.log(responseResult.saleRequest.status);
// "offer_accepted"

console.log(responseResult.saleRequest.acceptedPrice);
// 50000
```

## API Reference

### `createOffer(sale, options)`

Creates a new offer.

**Parameters**

- `sale`: The sale object to update.
- `options.offerPrice`: The offered price. Must be a finite number greater than zero.
- `options.message`: Optional message explaining the offer. Defaults to an empty string.
- `options.now`: Optional date or timestamp value used for the creation time. Defaults to `new Date()`.

**Returns**

An object containing the updated sale:

```js
{
  saleRequest: updatedSale;
}
```

**Throws**

- `NegotiationError` with `ERROR_CODES.INVALID_PRICE` — if `offerPrice` is not a finite number greater than zero.
- `NegotiationError` with `ERROR_CODES.INVALID_NEGOTIATION_COUNT` — if `sale.negotiationCount` is negative, a decimal, or non-numeric.
- `NegotiationError` with `ERROR_CODES.NEGOTIATION_CLOSED` — if the negotiation is already accepted, rejected, or bought.
- `NegotiationError` with `ERROR_CODES.MAX_ROUNDS_EXCEEDED` — if the maximum number of negotiation rounds has been reached.
- `TypeError` — if `sale` is not a valid object.

### `respondToOffer(sale, options)`

Records the seller's response to the latest pending offer.

**Parameters**

- `sale`: The sale object containing the negotiation history.
- `options.response`: Required. Must be `"accepted"` or `"rejected"`.
- `options.counterPrice`: Optional counter-price. Defaults to `0`. Must be zero or a positive number.
- `options.counterMessage`: Optional explanation for the counter-price. Defaults to an empty string.
- `options.now`: Optional date or timestamp value used for the response time. Defaults to `new Date()`.

**Returns**

An object containing:

```js
{
  saleRequest: updatedSale,
  finalRejected: false
}
```

`finalRejected` becomes `true` when the seller rejects the final allowed offer. The updated sale status then becomes `"rejected"`.

**Throws**

- `NegotiationError` with `ERROR_CODES.INVALID_RESPONSE` — if `response` is not `"accepted"` or `"rejected"`.
- `NegotiationError` with `ERROR_CODES.NO_PENDING_OFFER` — if there is no offer to respond to.
- `NegotiationError` with `ERROR_CODES.ALREADY_RESPONDED` — if the latest offer has already been answered.
- `NegotiationError` with `ERROR_CODES.NEGOTIATION_CLOSED` — if the negotiation is already accepted, rejected, or bought.
- `NegotiationError` with `ERROR_CODES.INVALID_COUNTER_PRICE` — if `counterPrice` is negative, non-numeric, or `NaN`.
- `NegotiationError` with `ERROR_CODES.COUNTER_PRICE_NOT_ALLOWED` — if a non-zero `counterPrice` is provided when `response` is `"accepted"`.
- `TypeError` — if `sale` is not a valid object.

### `MAX_NEGOTIATION_ROUNDS`

The maximum number of negotiation rounds allowed (default: `5`).

```js
import { MAX_NEGOTIATION_ROUNDS } from "negotiation-flow";

console.log(MAX_NEGOTIATION_ROUNDS);
// 5
```

### `SALE_STATUS`

An object containing the supported sale statuses:

- `SUBMITTED`: `"submitted"`
- `NEGOTIATING`: `"negotiating"`
- `COUNTER_PRICE_SENT`: `"counter_price_sent"`
- `OFFER_ACCEPTED`: `"offer_accepted"`
- `APPOINTMENT_SCHEDULED`: `"appointment_scheduled"`
- `BOUGHT`: `"bought"`
- `REJECTED`: `"rejected"`

Example:

```js
import { SALE_STATUS } from "negotiation-flow";

const status = SALE_STATUS.SUBMITTED;
```

### `ERROR_CODES`

An object containing all error codes thrown by the package:

| Code | Description |
|------|-------------|
| `INVALID_PRICE` | Offer price is not a finite number greater than zero |
| `INVALID_NEGOTIATION_COUNT` | `negotiationCount` is negative, decimal, or non-numeric |
| `NEGOTIATION_CLOSED` | Attempted action on a closed negotiation |
| `MAX_ROUNDS_EXCEEDED` | Maximum negotiation rounds reached |
| `NO_PENDING_OFFER` | No offer exists to respond to |
| `ALREADY_RESPONDED` | Offer has already been answered |
| `INVALID_RESPONSE` | Response is not `"accepted"` or `"rejected"` |
| `INVALID_COUNTER_PRICE` | Counter price is invalid |
| `COUNTER_PRICE_NOT_ALLOWED` | Counter price provided on acceptance |

### `NegotiationError`

A custom error class with `code` and `details` properties for structured error handling.

```js
import { NegotiationError, ERROR_CODES } from "negotiation-flow";

try {
  createOffer(sale, { offerPrice: 0 });
} catch (e) {
  if (e instanceof NegotiationError) {
    console.log(e.code);     // "INVALID_PRICE"
    console.log(e.details);  // { provided: 0 }
    console.log(e.message);  // " offerPrice must be a number greater than zero."
  }
}
```

## Database Integration

This package is **pure logic** — it does not persist data. Your application is responsible for saving the returned `saleRequest` to your database.

```js
// Example with any database/ORM
const sale = await db.sales.findById(req.params.id);

const { saleRequest } = createOffer(sale, { offerPrice: 50000 });

await db.sales.update(saleRequest.id, saleRequest); // your persistence layer
```

### Concurrency

Since the package works on in-memory objects, simultaneous requests could both pass validation before either saves. Handle this in your application using:

- **Optimistic locking** — add a `version` field and check it on update.
- **Database transactions** — wrap read + write in a transaction.
- **Row-level locks** — use `SELECT ... FOR UPDATE` (SQL) or equivalent.

## Important Notes

- This package manages negotiation logic; it does not save data to a database.
- Your application is responsible for persisting the returned `saleRequest`.
- Your application should authenticate and authorize users before allowing them to create offers or respond to them.
- The package does not provide a user interface, API server, or payment processing.
- The maximum negotiation-round limit is currently `5`.
- Validate and test the package against your application's requirements before using it in production.

## License

This project is licensed under the MIT License. See the `LICENSE` file for details.