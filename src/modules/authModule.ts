import { Module, OnModuleDestroy } from '@nestjs/common';
import { JwtModule, JwtSignOptions } from '@nestjs/jwt';
import { prisma } from '../auth/prismaClient';
import { isProduction } from '../config/env';
import { AuthController } from '../controllers/authController';
import { AuthTestController } from '../controllers/authTestController';
import { JwtAuthGuard } from '../guards/jwtAuthGuard';
import { AuthService } from '../services/authService';
import { CodeDeliveryService } from '../services/codeDeliveryService';
import { CodeService } from '../services/codeService';
import { LoginLimitService } from '../services/loginLimitService';
import { TokenService } from '../services/tokenService';
import { UserService } from '../services/userService';

@Module({
  imports: [
    JwtModule.registerAsync({
      useFactory: () => ({
        secret: process.env.JWT_SECRET,
        signOptions: {
          algorithm: 'HS256',
          expiresIn: (process.env.JWT_EXPIRES_IN ??
            '7d') as JwtSignOptions['expiresIn'],
        },
        verifyOptions: { algorithms: ['HS256'] },
      }),
    }),
  ],
  // The Google test page is a development tool
  controllers: isProduction()
    ? [AuthController]
    : [AuthController, AuthTestController],
  providers: [
    AuthService,
    UserService,
    CodeService,
    CodeDeliveryService,
    LoginLimitService,
    TokenService,
    JwtAuthGuard,
  ],
  exports: [AuthService, TokenService, JwtAuthGuard],
})
export class AuthModule implements OnModuleDestroy {
  /** Better Auth has its own database client, which Nest does not know. */
  async onModuleDestroy() {
    await prisma.$disconnect();
  }
}
