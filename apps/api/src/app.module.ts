import { Module } from '@nestjs/common';
import { APP_FILTER, APP_INTERCEPTOR } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { SentryModule } from '@sentry/nestjs/setup';
import { LoggerModule } from 'nestjs-pino';
import * as Joi from 'joi';

import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './modules/auth';
import { UsersModule } from './modules/users';
import { HealthModule } from './modules/health';
import { DobbyPetModule } from './modules/dobby-pet';
import { WebsocketModule } from './websocket';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { CorrelationIdInterceptor } from './common/interceptors/correlation-id.interceptor';

@Module({
  imports: [
    // Sentry NestJS integration (error + performance monitoring).
    // No-op at runtime when SENTRY_DSN is unset (see src/instrument.ts).
    SentryModule.forRoot(),

    // Configuration with validation
    ConfigModule.forRoot({
      isGlobal: true,
      validationSchema: Joi.object({
        NODE_ENV: Joi.string().valid('development', 'production', 'test').default('development'),
        PORT: Joi.number().default(3000),

        // Required infrastructure
        DATABASE_URL: Joi.string().required(),
        REDIS_URL: Joi.string().required(),
        JWT_PRIVATE_KEY_PATH: Joi.string().required(),
        JWT_PUBLIC_KEY_PATH: Joi.string().required(),
        JWT_ACCESS_EXPIRY: Joi.string().default('15m'),
        JWT_REFRESH_EXPIRY: Joi.string().default('7d'),

        CORS_ORIGINS: Joi.string().default('*'),
        FRONTEND_URL: Joi.string().default('http://localhost:3000'),

        // S3-compatible storage — optional.
        S3_ENDPOINT: Joi.string().allow('').optional(),
        S3_BUCKET: Joi.string().allow('').optional(),
        S3_ACCESS_KEY: Joi.string().allow('').optional(),
        S3_SECRET_KEY: Joi.string().allow('').optional(),
        S3_REGION: Joi.string().allow('').optional(),

        // SMTP — optional (blank = no-op email).
        SMTP_HOST: Joi.string().allow('').optional(),
        SMTP_PORT: Joi.number().default(587),
        SMTP_USER: Joi.string().allow('').optional(),
        SMTP_PASS: Joi.string().allow('').optional(),
        SMTP_FROM: Joi.string().allow('').optional(),

        // Bootstrap seed — optional.
        SEED_ADMIN_EMAIL: Joi.string().allow('').optional(),
        SEED_ADMIN_PASSWORD: Joi.string().allow('').optional(),
        SEED_ORG_NAME: Joi.string().allow('').optional(),

        // Observability — all optional so missing values never crash boot.
        SENTRY_DSN: Joi.string().allow('').optional(),
        SENTRY_ENVIRONMENT: Joi.string().allow('').optional(),
        POSTHOG_API_KEY: Joi.string().allow('').optional(),
        POSTHOG_HOST: Joi.string().allow('').optional(),
      }),
      validationOptions: {
        abortEarly: false,
      },
    }),

    // Structured logging
    LoggerModule.forRoot({
      pinoHttp: {
        transport:
          process.env.NODE_ENV !== 'production'
            ? { target: 'pino-pretty', options: { singleLine: true } }
            : undefined,
        autoLogging: true,
        redact: ['req.headers.authorization'],
      },
    }),

    // Database
    PrismaModule,

    // Auth (JWT RS256, refresh rotation, CASL)
    AuthModule,

    // Users (generic CRUD)
    UsersModule,

    // Health & readiness probes
    HealthModule,

    // Dobby Pet domain — pet health records
    DobbyPetModule,

    // WebSocket real-time events
    WebsocketModule,
  ],
  providers: [
    // Global correlation ID interceptor
    {
      provide: APP_INTERCEPTOR,
      useClass: CorrelationIdInterceptor,
    },
    // Global exception filter
    {
      provide: APP_FILTER,
      useClass: HttpExceptionFilter,
    },
  ],
})
export class AppModule {}
