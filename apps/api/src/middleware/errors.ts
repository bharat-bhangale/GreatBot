import { randomUUID } from "node:crypto";
import type { ApiError } from "@greatbot/shared";
import type { ErrorRequestHandler, RequestHandler } from "express";
import { Error as MongooseError, mongo } from "mongoose";
import { ZodError } from "zod";
import { LimitExceeded, serviceDisabled } from "../modules/usage/allowance.ts";
import { ModelError } from "../modules/ai/model.ts";

export const requestId: RequestHandler = (_request, response, next) => {
  response.locals.requestId = randomUUID();
  response.set("X-Request-Id", response.locals.requestId);
  next();
};

export const routeNotFound = Symbol("routeNotFound");
export const authRequired = Symbol("authRequired");
export const authForbidden = Symbol("authForbidden");
export const authUnavailable = Symbol("authUnavailable");
export const agentDisabled = Symbol("agentDisabled");
export const versionConflict = Symbol("versionConflict");
export const reportNotReady = Symbol("reportNotReady");
export const memoryFull = Symbol("memoryFull");
export const chatBusy = Symbol("chatBusy");

// Only send fixed public messages. Driver and parser errors can contain entire inputs.
function describeError(error: unknown) {
  if (error === chatBusy) return [409, "CHAT_BUSY", "This request is already in use.", true] as const;
  if (error instanceof ModelError) {
    return [error.code === "QUOTA" ? 429 : 503, error.code, "Chat is temporarily unavailable.", true] as const;
  }
  if (error === memoryFull) return [409, "MEMORY_FULL", "Remove a preference before saving another.", false] as const;
  if (error === serviceDisabled) return [503, "SERVICE_DISABLED", "This service is disabled.", false] as const;
  if (error === reportNotReady) return [409, "REPORT_NOT_READY", "No saved report is available.", false] as const;
  if (error instanceof LimitExceeded) return [429, "RATE_LIMITED", "Request limit reached. Try again later.", true] as const;
  if (error === agentDisabled) return [409, "AGENT_DISABLED", "This agent is disabled.", false] as const;
  if (error === versionConflict) return [409, "VERSION_CONFLICT", "Reload the latest task before editing.", false] as const;
  if (error === authRequired) return [401, "AUTH_REQUIRED", "Sign in to continue.", false] as const;
  if (error === authForbidden) return [403, "FORBIDDEN", "Request denied.", false] as const;
  if (error === authUnavailable) return [503, "AUTH_UNAVAILABLE", "Sign-in is unavailable.", false] as const;
  if (error === routeNotFound) {
    return [404, "NOT_FOUND", "Resource not found.", false] as const;
  }
  if (error instanceof Error && "type" in error) {
    switch (error.type) {
      case "entity.too.large":
        return [413, "PAYLOAD_TOO_LARGE", "Request body is too large.", false] as const;
      case "charset.unsupported":
      case "encoding.unsupported":
        return [415, "UNSUPPORTED_ENCODING", "Unsupported request encoding.", false] as const;
      case "entity.parse.failed":
      case "request.size.invalid":
        return [400, "INVALID_REQUEST", "Invalid request body.", false] as const;
    }
  }
  if (error instanceof ZodError || error instanceof MongooseError.CastError ||
      error instanceof MongooseError.ValidationError) {
    return [400, "VALIDATION_ERROR", "Check the submitted fields.", false] as const;
  }
  if (error instanceof mongo.MongoServerError && error.code === 11000) {
    return [409, "CONFLICT", "A matching record already exists.", false] as const;
  }
  if (error instanceof mongo.MongoNetworkError || error instanceof mongo.MongoServerSelectionError ||
      error instanceof MongooseError.MongooseServerSelectionError) {
    return [503, "STORAGE_UNAVAILABLE", "Storage is temporarily unavailable.", true] as const;
  }
  return [500, "INTERNAL_ERROR", "The request could not be completed.", false] as const;
}

export const apiErrorHandler: ErrorRequestHandler = (error: unknown, _request, response, next) => {
  if (response.headersSent) return next(error);
  if (error instanceof LimitExceeded && error.retryAfter) response.set("Retry-After", String(error.retryAfter));
  const [status, code, message, retryable] = describeError(error);
  const body: ApiError = { error: { code, message, retryable, requestId: response.locals.requestId } };
  response.status(status).json(body);
};
