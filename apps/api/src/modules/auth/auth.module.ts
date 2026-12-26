import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { minutes, ThrottlerModule } from '@nestjs/throttler';
import * as fs from 'fs';

import { MailModule } from '@/modules/mail';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { PasswordResetService } from './password-reset.service';
import { RegistrationService } from './registration.service';
import { JwtStrategy } from './strategies/jwt.strategy';
import { JwtAuthGuard } from './guards/jwt-auth.guard';

@Module({
  imports: [
    MailModule,
    // Counters live in this process. Move them to Redis before running more
    // than one API instance. Applied per route with ThrottlerGuard.
    ThrottlerModule.forRoot({
      throttlers: [{ ttl: minutes(15), limit: 20 }],
      errorMessage: 'Prea multe încercări. Așteaptă puțin și încearcă din nou.',
    }),
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const privateKeyPath = configService.getOrThrow<string>('JWT_PRIVATE_KEY_PATH');
        const publicKeyPath = configService.getOrThrow<string>('JWT_PUBLIC_KEY_PATH');

        return {
          privateKey: fs.readFileSync(privateKeyPath, 'utf8'),
          publicKey: fs.readFileSync(publicKeyPath, 'utf8'),
          signOptions: {
            algorithm: 'RS256',
            expiresIn: configService.get<string>('JWT_ACCESS_EXPIRY', '15m'),
          },
          verifyOptions: {
            algorithms: ['RS256'],
          },
        };
      },
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, RegistrationService, PasswordResetService, JwtStrategy, JwtAuthGuard],
  exports: [AuthService, JwtAuthGuard],
})
export class AuthModule {}
