import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { TotpService } from './totp.service';

@Module({
  imports: [
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret: configService.get<string>('JWT_SECRET'),
        signOptions: { expiresIn: '1d' },
      }),
    }),
    ThrottlerModule.forRoot([
      {
        name: 'loginTotp',
        ttl: 15 * 60 * 1000, // 15 minutes
        limit: 5,
      },
      {
        name: 'totpConfirm',
        ttl: 60 * 60 * 1000, // 1 hour
        limit: 10,
      },
    ]),
  ],
  controllers: [AuthController],
  providers: [AuthService, TotpService],
  exports: [AuthService, TotpService, JwtModule],
})
export class AuthModule {}
