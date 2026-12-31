import {
  Body,
  Controller,
  Get,
  HttpCode,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { Request } from 'express';
import { CurrentUser } from '../decorators/currentUserDecorator';
import { EmailDto } from '../dto/emailDto';
import { GoogleExchangeDto } from '../dto/googleExchangeDto';
import { LoginDto } from '../dto/loginDto';
import { RegisterDto } from '../dto/registerDto';
import { ResetPasswordDto } from '../dto/resetPasswordDto';
import { UpdateProfileDto } from '../dto/updateProfileDto';
import { VerifyCodeDto } from '../dto/verifyCodeDto';
import { JwtAuthGuard } from '../guards/jwtAuthGuard';
import { AuthService } from '../services/authService';
import { UserService } from '../services/userService';
import type { AuthUser } from '../types/authUser';

const HOUR = 3_600_000;
const MINUTE = 60_000;

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly userService: UserService,
  ) {}

  @Post('register')
  @Throttle({ global: { limit: 3, ttl: HOUR } })
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @Post('login')
  @HttpCode(200)
  @Throttle({ global: { limit: 10, ttl: MINUTE } })
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  @Post('logout')
  @HttpCode(204)
  @UseGuards(JwtAuthGuard)
  @Throttle({ global: { limit: 10, ttl: MINUTE } })
  logout(@CurrentUser() user: AuthUser) {
    return this.authService.logout(user.token);
  }

  @Post('verify')
  @HttpCode(200)
  @Throttle({ global: { limit: 10, ttl: MINUTE } })
  verify(@Body() dto: VerifyCodeDto) {
    return this.authService.verify(dto);
  }

  @Post('resend-code')
  @HttpCode(200)
  @Throttle({ global: { limit: 5, ttl: HOUR } })
  resendCode(@Body() dto: EmailDto) {
    return this.authService.resendCode(dto);
  }

  @Post('forgot-password')
  @HttpCode(200)
  @Throttle({ global: { limit: 5, ttl: HOUR } })
  forgotPassword(@Body() dto: EmailDto) {
    return this.authService.forgotPassword(dto);
  }

  @Post('reset-password')
  @HttpCode(200)
  @Throttle({ global: { limit: 10, ttl: MINUTE } })
  resetPassword(@Body() dto: ResetPasswordDto) {
    return this.authService.resetPassword(dto);
  }

  @Post('google')
  @HttpCode(200)
  @Throttle({ global: { limit: 10, ttl: MINUTE } })
  googleExchange(@Body() dto: GoogleExchangeDto) {
    return this.authService.googleExchange(dto.token);
  }

  @Post('exchange')
  @HttpCode(200)
  @Throttle({ global: { limit: 10, ttl: MINUTE } })
  exchange(@Req() req: Request) {
    return this.authService.exchange(req.headers);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  getProfile(@CurrentUser() user: AuthUser) {
    return this.userService.getProfile(user.userId);
  }

  @Get('me/access')
  @UseGuards(JwtAuthGuard)
  getAccess(@CurrentUser() user: AuthUser) {
    return this.userService.getAccess(user.userId);
  }

  @Patch('me')
  @UseGuards(JwtAuthGuard)
  updateProfile(@CurrentUser() user: AuthUser, @Body() dto: UpdateProfileDto) {
    return this.userService.updateProfile(user.userId, dto);
  }
}
