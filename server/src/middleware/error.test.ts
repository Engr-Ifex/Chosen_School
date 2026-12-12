import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import type { Logger, LogFields } from '../logger.js';
import { errorHandler } from './error.js';

/**
 * DEP-05: an unhandled error is logged with the path redacted, as the request
 * log already is — a record id in the path says whose record was open — and
 * the client is told nothing about it (DEP-04).
 */

function recordingLogger(entries: Array<{ message: string; fields?: LogFields }>): Logger {
  const at = () => (message: string, fields?: LogFields) => {
    entries.push({ message, fields });
  };
  const logger: Logger = { info: at(), warn: at(), error: at(), debug: at(), child: () => logger };
  return logger;
}

describe('errorHandler', () => {
  it('redacts record ids from the logged path and leaks nothing to the client', async () => {
    const entries: Array<{ message: string; fields?: LogFields }> = [];
    const app = express();
    app.get('/api/v1/admin/applications/:id', () => {
      throw new Error('boom: internal detail');
    });
    app.use(errorHandler(recordingLogger(entries)));

    const response = await request(app).get('/api/v1/admin/applications/0123456789abcdef01234567');

    expect(response.status).toBe(500);
    expect(JSON.stringify(response.body)).not.toMatch(/boom|internal detail|0123456789abcdef01234567|stack/);
    const logged = entries.find((entry) => entry.message === 'unhandled_error');
    expect(logged?.fields?.path).toBe('/api/v1/admin/applications/:id');
  });
});
