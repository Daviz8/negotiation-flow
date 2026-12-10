// Type definitions for negotiation-flow

export type SaleStatus =
  | "submitted"
  | "negotiating"
  | "counter_price_sent"
  | "offer_accepted"
  | "appointment_scheduled"
  | "bought"
  | "rejected";

export interface NegotiationRound {
  trialNumber: number;
  adminOfferPrice: number;
  message: string;
  sellerResponse: "pending" | "accepted" | "rejected";
  counterPrice: number;
  counterMessage: string;
  createdAt: Date | string;
  respondedAt?: Date | string;
}

export interface SaleState {
  status: SaleStatus;
  negotiationCount: number;
  negotiations: NegotiationRound[];
  acceptedPrice?: number;
  [key: string]: unknown;
}

export interface CreateOfferOptions {
  offerPrice: number;
  message?: string;
  now?: Date | string;
}

export interface RespondToOfferOptions {
  response: "accepted" | "rejected";
  counterPrice?: number;
  counterMessage?: string;
  now?: Date | string;
}

export interface CreateOfferResult {
  saleRequest: SaleState;
}

export interface RespondToOfferResult {
  saleRequest: SaleState;
  finalRejected: boolean;
}

export interface NegotiationErrorDetails {
  [key: string]: unknown;
}

export class NegotiationError extends Error {
  constructor(message: string, code: string, details?: NegotiationErrorDetails);
  code: string;
  details: NegotiationErrorDetails;
  name: "NegotiationError";
}

export const ERROR_CODES: {
  readonly INVALID_PRICE: "INVALID_PRICE";
  readonly INVALID_NEGOTIATION_COUNT: "INVALID_NEGOTIATION_COUNT";
  readonly NEGOTIATION_CLOSED: "NEGOTIATION_CLOSED";
  readonly MAX_ROUNDS_EXCEEDED: "MAX_ROUNDS_EXCEEDED";
  readonly NO_PENDING_OFFER: "NO_PENDING_OFFER";
  readonly ALREADY_RESPONDED: "ALREADY_RESPONDED";
  readonly INVALID_RESPONSE: "INVALID_RESPONSE";
  readonly INVALID_COUNTER_PRICE: "INVALID_COUNTER_PRICE";
  readonly COUNTER_PRICE_NOT_ALLOWED: "COUNTER_PRICE_NOT_ALLOWED";
};

export const SALE_STATUS: {
  readonly SUBMITTED: "submitted";
  readonly NEGOTIATING: "negotiating";
  readonly COUNTER_PRICE_SENT: "counter_price_sent";
  readonly OFFER_ACCEPTED: "offer_accepted";
  readonly APPOINTMENT_SCHEDULED: "appointment_scheduled";
  readonly BOUGHT: "bought";
  readonly REJECTED: "rejected";
};

export const MAX_NEGOTIATION_ROUNDS: number;

export function createOffer(
  saleInput: SaleState,
  options?: CreateOfferOptions
): CreateOfferResult;

export function respondToOffer(
  saleInput: SaleState,
  options?: RespondToOfferOptions
): RespondToOfferResult;