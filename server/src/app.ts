/**
 * Express application factory.
 *
 * Deliberately does not call `listen`. Tests build an app and drive it directly,
 * so nothing binds a port and nothing depends on a fixed number.
 */

import express, { type Express, type RequestHandler } from 'express';
import { pingDatabase } from './db.js';
import { errorHandler, notFoundHandler } from './middleware/error.js';
import { requestContext } from './middleware/request.js';
import type { Logger } from './logger.js';
import { requireSession } from './middleware/auth.js';
import { checkOriginAndCsrf } from './middleware/csrf.js';
import { bySession, LIMITS, rateLimit } from './middleware/rate-limit.js';
import { adminApplicationsRouter } from './routes/admin/applications.js';
import { adminAnnouncementsRouter } from './routes/admin/announcements.js';
import { adminGalleryRouter } from './routes/admin/gallery.js';
import { adminContentRouter } from './routes/admin/content.js';
import { adminDashboardRouter } from './routes/admin/dashboard.js';
import { adminPagesRouter } from './routes/admin/pages.js';
import { adminInboxRouter } from './routes/admin/inbox.js';
import { authRouter } from './routes/auth.js';
import { healthRouter, type HealthProbe } from './routes/health.js';
import { publicApplicationsRouter } from './routes/public/applications.js';
import { publicAnnouncementsRouter } from './routes/public/announcements.js';
import { publicGalleryRouter } from './routes/public/gallery.js';
import { publicContentRouter } from './routes/public/content.js';
import { publicPagesRouter } from './routes/public/pages.js';
import { publicInboxRouter } from './routes/public/inbox.js';
import { publicPlacementOptionsRouter } from './routes/public/placement-options.js';

export interface AppOptions {
  logger: Logger;
  /** Number of proxies to trust for client IP. Verified in TEST_PLAN T3. */
  trustProxyHops: number;
  isProduction: boolean;
  /**
   * Origin allowed to make state-changing requests. Must be the deployed site
   * origin in production — `index.ts` always passes the validated config value.
   * The default exists only so tests need not restate it.
   */
  appOrigin?: string;
  /** Session cookie name. `__Host-` prefixed in production (ADR-016). */
  sessionCookieName?: string;
  /**
   * Overrides the database probe. Defaults to the real one.
   * Injectable so the endpoint's 200/503 contract can be tested without
   * standing up a database; the real path is covered in db.integration.test.ts.
   */
  healthProbe?: HealthProbe;
}

/**
 * Headers that cost nothing and close obvious holes. The full set required by
 * docs/SECURITY.md §14.2 — including a Content-Security-Policy — belongs with
 * the client deployment, because a CSP has to name the origins actually used.
 */
const securityHeaders: RequestHandler = (req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-Frame-Options', 'DENY');
  next();
};

export function createApp(options: AppOptions): Express {
  const {
    logger,
    trustProxyHops,
    isProduction,
    appOrigin = 'http://localhost:5173',
    sessionCookieName = '__Host-cs_session',
    healthProbe = pingDatabase,
  } = options;
  const app = express();

  // Do not advertise the framework.
  app.disable('x-powered-by');

  // Without this, every request appears to come from the proxy and rate
  // limiting would throttle the whole internet as one client (§5.3).
  app.set('trust proxy', trustProxyHops);

  app.use(securityHeaders);

  if (isProduction) {
    // Only meaningful over HTTPS; set here so it is not forgotten at deploy.
    app.use((_req, res, next) => {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
      next();
    });
  }

  app.use(requestContext(logger));

  // JSON bodies are capped at 100 KB per docs/API_SPEC.md §1.2. Uploads are
  // multipart and handled separately, with their own 5 MB cap.
  app.use(express.json({ limit: '100kb' }));

  app.use('/api/v1', healthRouter(healthProbe));
  app.use('/api/v1/auth', authRouter({ appOrigin, sessionCookieName, isProduction }));

  // Every admin route sits behind the session guard at the mount point, so a
  // route added later cannot forget to authenticate.
  app.use(
    '/api/v1/admin',
    requireSession({ sessionCookieName }),
    // A ceiling per session, mostly to stop a runaway client (API_SPEC §1.8).
    // After the session check, so it is keyed on a real session and an
    // unauthenticated flood never reaches the counter.
    rateLimit({ name: 'admin', ...LIMITS.adminRequests, keyFor: bySession }),
    // Every admin mutation carries a CSRF token and an origin check. Applied at
    // the mount point so a route added later cannot be born unprotected; the
    // middleware ignores safe methods, so reads are unaffected.
    checkOriginAndCsrf({ appOrigin, requireToken: true }),
    adminApplicationsRouter(),
    adminInboxRouter(),
    adminAnnouncementsRouter(),
    adminGalleryRouter(),
    adminContentRouter(),
    adminPagesRouter(),
    adminDashboardRouter(),
  );
  app.use('/api/v1/public', publicPlacementOptionsRouter());
  app.use('/api/v1/public', publicApplicationsRouter({ appOrigin }));
  app.use('/api/v1/public', publicInboxRouter({ appOrigin }));
  app.use('/api/v1/public', publicAnnouncementsRouter());
  app.use('/api/v1/public', publicGalleryRouter());
  app.use('/api/v1/public', publicContentRouter({ appOrigin }));
  app.use('/api/v1/public', publicPagesRouter());

  app.use(notFoundHandler);
  app.use(errorHandler(logger));

  return app;
}
