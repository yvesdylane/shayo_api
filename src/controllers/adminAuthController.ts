import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { LoginDto } from '../dto/loginDto';
import { VerifyCodeDto } from '../dto/verifyCodeDto';
import { AuthService } from '../services/authService';

/** Kept apart from AdminController, whose guards need a token. */
@Controller('admin')
export class AdminAuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  @HttpCode(200)
  @Throttle({ global: { limit: 5, ttl: 60_000 } })
  login(@Body() dto: LoginDto) {
    return this.authService.adminLogin(dto);
  }

  @Post('login/verify')
  @HttpCode(200)
  @Throttle({ global: { limit: 5, ttl: 60_000 } })
  verify(@Body() dto: VerifyCodeDto) {
    return this.authService.verifyAdminLogin(dto);
  }
}
