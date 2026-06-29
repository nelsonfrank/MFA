import {
  Controller,
  Get,
  Post,
  Body,
  HttpCode,
  HttpStatus,
  UseGuards,
  Req,
} from '@nestjs/common';
import type { Request } from 'express';
import { ThrottlerGuard, Throttle } from '@nestjs/throttler';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { PendingMfaGuard } from './guards/pending-mfa.guard';
import { VerifyTotpDto, BackupCodeDto } from './dto/totp.dto';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  async register(@Body() registerDto: RegisterDto) {
    return this.authService.register(registerDto);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(@Body() loginDto: LoginDto) {
    return this.authService.login(loginDto);
  }

  @Get('totp/status')
  @UseGuards(JwtAuthGuard)
  async getTotpStatus(@Req() req: Request) {
    const requestWithUser = req as unknown as { user: { sub: string } };
    return this.authService.getTotpStatus(requestWithUser.user.sub);
  }

  @Post('login/totp')
  @UseGuards(PendingMfaGuard, ThrottlerGuard)
  @Throttle({ loginTotp: { limit: 5, ttl: 900000 } })
  @HttpCode(HttpStatus.OK)
  async loginTotp(@Req() req: Request, @Body() verifyTotpDto: VerifyTotpDto) {
    const requestWithUser = req as unknown as { user: { sub: string } };
    return this.authService.loginStep2(
      requestWithUser.user.sub,
      verifyTotpDto.code,
    );
  }

  @Post('totp/setup')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  async setupTotp(@Req() req: Request) {
    const requestWithUser = req as unknown as { user: { sub: string } };
    return this.authService.setupTotp(requestWithUser.user.sub);
  }

  @Post('totp/confirm')
  @UseGuards(JwtAuthGuard, ThrottlerGuard)
  @Throttle({ totpConfirm: { limit: 10, ttl: 3600000 } })
  @HttpCode(HttpStatus.OK)
  async confirmTotp(@Req() req: Request, @Body() verifyTotpDto: VerifyTotpDto) {
    const requestWithUser = req as unknown as { user: { sub: string } };
    return this.authService.confirmTotp(
      requestWithUser.user.sub,
      verifyTotpDto.code,
    );
  }

  @Post('totp/disable')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  async disableTotp(@Req() req: Request, @Body() verifyTotpDto: VerifyTotpDto) {
    const requestWithUser = req as unknown as { user: { sub: string } };
    return this.authService.disableTotp(
      requestWithUser.user.sub,
      verifyTotpDto.code,
    );
  }

  @Post('totp/backup')
  @UseGuards(PendingMfaGuard, ThrottlerGuard)
  @Throttle({ loginTotp: { limit: 5, ttl: 900000 } })
  @HttpCode(HttpStatus.OK)
  async verifyBackupCode(
    @Req() req: Request,
    @Body() backupCodeDto: BackupCodeDto,
  ) {
    const requestWithUser = req as unknown as { user: { sub: string } };
    return this.authService.verifyBackupCode(
      requestWithUser.user.sub,
      backupCodeDto.code,
    );
  }
}
