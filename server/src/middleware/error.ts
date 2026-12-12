/**
 * Error handling. The only place that writes an error body.
 *
 * Two rules, both from docs/API_SPEC.md §1.4 and docs/SECURITY.md §12:
 *   1. The client receives a code, a message, and a request id — never a stack,
 *      a query, a connection string, or a submitted value.
 *   2. The server log receives the detail, tagged with the same request id.
 */

import { StorageRequestError } from '../lib/storage/supabase.js';
import type { NextFunction, Request, Response } from 'express';
import { AppError, errorBody, type ErrorCode } from '../errors.js';
import { redactPath, type Logger } from '../logger.js';

/** Unmatched route. Uses the same envelope so clients parse one shape. */
export function notFoundHandler(req: Request, res: Response): void {
  res
    .status(404)
    .json(errorBody('NOT_FOUND', 'The requested resource does not exist.', req.requestId));
}

interface BodyParserError extends Error {
  type?: string;
  status?: number;
  statusCode?: number;
}

export function errorHandler(logger: Logger) {
  return function errorHandlerMiddleware(
    err: unknown,
    req: Request,
    res: Response,
    next: NextFunction,
  ): void {
    if (res.headersSent) {
      // The response is already on its way; let Express close the connection.
      next(err);
      return;
    }

    if (err instanceof AppError) {
      res.status(err.status).json(errorBody(err.code, err.message, req.requestId, err.fields));
      return;
    }

    // File storage was unreachable or timed out (e.g. Supabase waking a quiet
    // free-tier project, HTTP 544). Say so plainly and invite a retry, rather
    // than a generic failure; the details stay in the log.
    if (err instanceof StorageRequestError) {
      logger.warn('storage_unavailable', { requestId: req.requestId, status: err.status });
      res
        .status(503)
        .json(
          errorBody(
            'SERVICE_UNAVAILABLE',
            'Photo storage is temporarily unavailable. Please wait a moment and try again.',
            req.requestId,
          ),
        );
      return;
    }

    const parserError = err as BodyParserError;

    // body-parser signals an oversized body and malformed JSON with a `type`.
    if (parserError?.type === 'entity.too.large') {
      res
        .status(413)
        .json(errorBody('PAYLOAD_TOO_LARGE', 'The request body is too large.', req.requestId));
      return;
    }

    if (parserError?.type === 'entity.parse.failed') {
      res
        .status(422)
        .json(errorBody('VALIDATION_ERROR', 'The request body is not valid JSON.', req.requestId));
      return;
    }

    const status = parserError?.status ?? parserError?.statusCode;
    if (status === 400) {
      res
        .status(422)
        .json(errorBody('VALIDATION_ERROR', 'The request could not be understood.', req.requestId));
      return;
    }

    // Anything unhandled: log the detail, tell the client nothing.
    logger.error('unhandled_error', {
      requestId: req.requestId,
      method: req.method,
      // Redacted like the request log: a record id in the path says whose
      // record was open (DEP-05; found in S20).
      path: redactPath(req.path),
      error: err instanceof Error ? err.message : String(err),
      stack: err instanceof Error ? err.stack : undefined,
    });

    const code: ErrorCode = 'INTERNAL_ERROR';
    res.status(500).json(errorBody(code, 'Something went wrong. Please try again.', req.requestId));
  };
}
