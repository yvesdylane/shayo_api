import { ValidationPipe } from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { toNodeHandler } from 'better-auth/node';
import type { NextFunction, Request, Response } from 'express';
import helmet from 'helmet';
import { auth } from '../auth/betterAuth';
import { PrismaExceptionFilter } from '../filters/prismaExceptionFilter';
import { SanitizePipe } from '../pipes/sanitizePipe';
import { isProduction } from './env';

/** Only what the Google sign-in needs. The rest of Better Auth stays private. */
const BETTER_AUTH_PATHS = [
  '/sign-in/social',
  '/callback/google',
  '/sign-out',
  '/get-session',
  '/error',
];

/** Shared by the server and the e2e tests, so both behave the same. */
export function configureApp(app: NestExpressApplication): void {
  // Number of proxies in front of the API, needed to see real client addresses
  app.set('trust proxy', Number(process.env.TRUST_PROXY ?? 0));
  app.enableShutdownHooks();

  app.enableCors({
    origin: process.env.FRONTEND_URL ?? 'http://localhost:5173',
    credentials: true,
  });

  app.use(
    helmet(
      isProduction()
        ? undefined
        : {
            // The Google test page uses an inline script
            contentSecurityPolicy: {
              directives: { scriptSrc: ["'self'", "'unsafe-inline'"] },
            },
          },
    ),
  );

  const authHandler = toNodeHandler(auth);
  app.use((req: Request, res: Response, next: NextFunction) => {
    if (!BETTER_AUTH_PATHS.includes(req.path)) return next();
    authHandler(req, res).catch(next);
  });

  app.useGlobalPipes(
    new SanitizePipe(),
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.useGlobalFilters(
    new PrismaExceptionFilter(app.get(HttpAdapterHost).httpAdapter),
  );
}
