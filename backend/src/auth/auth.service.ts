import {
  Injectable,
  ConflictException,
  UnauthorizedException,
  BadRequestException,
  Inject,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { Cron, CronExpression } from '@nestjs/schedule';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { eq, and, lt } from 'drizzle-orm';
import * as bcrypt from 'bcryptjs';
import { DRIZZLE } from '../database/database.module';
import * as schema from '../database/schema';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { TotpService } from './totp.service';
import { encrypt, decrypt } from '../common/utils/encrypt';

@Injectable()
export class AuthService {
  constructor(
    @Inject(DRIZZLE) private readonly db: NodePgDatabase<typeof schema>,
    private readonly jwtService: JwtService,
    private readonly totpService: TotpService,
    private readonly configService: ConfigService,
  ) {}

  async register(registerDto: RegisterDto) {
    const { email, password, firstName, lastName } = registerDto;

    // Check if user already exists
    const existingUsers = await this.db
      .select()
      .from(schema.users)
      .where(eq(schema.users.email, email.toLowerCase()))
      .limit(1);

    if (existingUsers.length > 0) {
      throw new ConflictException('Email is already registered');
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // Insert user
    const [newUser] = await this.db
      .insert(schema.users)
      .values({
        email: email.toLowerCase(),
        passwordHash,
        firstName,
        lastName,
      })
      .returning();

    return {
      message: 'User registered successfully',
      userId: newUser.id,
    };
  }

  async login(loginDto: LoginDto) {
    const { email, password } = loginDto;

    // Find user by email
    const users = await this.db
      .select()
      .from(schema.users)
      .where(eq(schema.users.email, email.toLowerCase()))
      .limit(1);

    const user = users[0];

    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    // Compare passwords
    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);

    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    // Stage 1 MFA check: if MFA is enabled, return pending token
    if (user.totpEnabled) {
      const pendingToken = await this.jwtService.signAsync(
        { sub: user.id, mfaPending: true },
        { expiresIn: '5m' },
      );
      return {
        mfaPending: true,
        pendingToken,
      };
    }

    // Generate regular JWT
    const payload = { sub: user.id, email: user.email };
    const accessToken = await this.jwtService.signAsync(payload);

    return {
      access_token: accessToken,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
      },
    };
  }

  async loginStep2(userId: string, totpCode: string) {
    const users = await this.db
      .select()
      .from(schema.users)
      .where(eq(schema.users.id, userId))
      .limit(1);

    const user = users[0];
    if (!user || !user.totpSecret || !user.totpEnabled) {
      throw new UnauthorizedException(
        'Multi-factor authentication is not active',
      );
    }

    // Replay prevention: check if this code has already been used by the user
    const recentCodes = await this.db
      .select()
      .from(schema.usedTotpCodes)
      .where(
        and(
          eq(schema.usedTotpCodes.userId, userId),
          eq(schema.usedTotpCodes.code, totpCode),
        ),
      )
      .limit(1);

    if (recentCodes.length > 0) {
      throw new UnauthorizedException(
        'This verification code has already been used',
      );
    }

    // Decrypt the TOTP secret
    const key = this.configService.get<string>('TOTP_ENCRYPTION_KEY', '');
    const secret = decrypt(user.totpSecret, key);

    // Verify token
    const isValid = await this.totpService.verifyToken(totpCode, secret);
    if (!isValid) {
      throw new UnauthorizedException('Invalid verification code');
    }

    // Insert to UsedTotpCode table for replay prevention
    await this.db.insert(schema.usedTotpCodes).values({
      userId,
      code: totpCode,
    });

    // Generate full access token
    const payload = { sub: user.id, email: user.email };
    const accessToken = await this.jwtService.signAsync(payload);

    return {
      access_token: accessToken,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
      },
    };
  }

  async setupTotp(userId: string) {
    const users = await this.db
      .select()
      .from(schema.users)
      .where(eq(schema.users.id, userId))
      .limit(1);

    const user = users[0];
    if (!user) {
      throw new BadRequestException('User not found');
    }

    // Generate secret and encrypt it
    const secret = this.totpService.generateSecret();
    const key = this.configService.get<string>('TOTP_ENCRYPTION_KEY', '');
    const encryptedSecret = encrypt(secret, key);

    // Save temporary secret to user (keeps totpEnabled = false)
    await this.db
      .update(schema.users)
      .set({ totpSecret: encryptedSecret })
      .where(eq(schema.users.id, userId));

    const qrDataUrl = await this.totpService.generateQrDataUrl(
      user.email,
      secret,
    );

    return {
      qrDataUrl,
      secret, // Provide plaintext fallback for manual entry
    };
  }

  async confirmTotp(userId: string, totpCode: string) {
    const users = await this.db
      .select()
      .from(schema.users)
      .where(eq(schema.users.id, userId))
      .limit(1);

    const user = users[0];
    if (!user || !user.totpSecret) {
      throw new BadRequestException('MFA setup has not been initialized');
    }

    // Decrypt and verify
    const key = this.configService.get<string>('TOTP_ENCRYPTION_KEY', '');
    const secret = decrypt(user.totpSecret, key);

    const isValid = await this.totpService.verifyToken(totpCode, secret);
    if (!isValid) {
      throw new UnauthorizedException('Invalid verification code');
    }

    // Enable TOTP for user
    await this.db
      .update(schema.users)
      .set({
        totpEnabled: true,
        totpVerifiedAt: new Date(),
      })
      .where(eq(schema.users.id, userId));

    // Clear any existing backup codes for clean state
    await this.db
      .delete(schema.backupCodes)
      .where(eq(schema.backupCodes.userId, userId));

    // Generate 10 backup codes
    const plainBackupCodes = this.totpService.generateBackupCodes(10);

    // Hash and store backup codes
    const backupCodesToInsert = plainBackupCodes.map((code) => {
      const salt = bcrypt.genSaltSync(10);
      const codeHash = bcrypt.hashSync(code, salt);
      return {
        userId,
        codeHash,
        used: false,
      };
    });

    await this.db.insert(schema.backupCodes).values(backupCodesToInsert);

    return {
      backupCodes: plainBackupCodes, // Return plaintext codes EXACTLY ONCE
    };
  }

  async disableTotp(userId: string, totpCode: string) {
    const users = await this.db
      .select()
      .from(schema.users)
      .where(eq(schema.users.id, userId))
      .limit(1);

    const user = users[0];
    if (!user || !user.totpSecret || !user.totpEnabled) {
      throw new BadRequestException('MFA is not enabled for this user');
    }

    // Decrypt and verify
    const key = this.configService.get<string>('TOTP_ENCRYPTION_KEY', '');
    const secret = decrypt(user.totpSecret, key);

    const isValid = await this.totpService.verifyToken(totpCode, secret);
    if (!isValid) {
      throw new UnauthorizedException('Invalid verification code');
    }

    // Disable TOTP
    await this.db
      .update(schema.users)
      .set({
        totpEnabled: false,
        totpSecret: null,
        totpVerifiedAt: null,
      })
      .where(eq(schema.users.id, userId));

    // Delete all backup codes
    await this.db
      .delete(schema.backupCodes)
      .where(eq(schema.backupCodes.userId, userId));

    return {
      success: true,
      message: 'MFA has been successfully disabled',
    };
  }

  async verifyBackupCode(userId: string, code: string) {
    const users = await this.db
      .select()
      .from(schema.users)
      .where(eq(schema.users.id, userId))
      .limit(1);

    const user = users[0];
    if (!user || !user.totpEnabled) {
      throw new BadRequestException('MFA is not enabled for this user');
    }

    // Retrieve unused backup codes
    const activeBackupCodes = await this.db
      .select()
      .from(schema.backupCodes)
      .where(
        and(
          eq(schema.backupCodes.userId, userId),
          eq(schema.backupCodes.used, false),
        ),
      );

    let matchedCodeId: string | null = null;

    for (const backupCode of activeBackupCodes) {
      const match = await bcrypt.compare(code, backupCode.codeHash);
      if (match) {
        matchedCodeId = backupCode.id;
        break;
      }
    }

    if (!matchedCodeId) {
      throw new UnauthorizedException('Invalid backup code');
    }

    // Mark the backup code as used
    await this.db
      .update(schema.backupCodes)
      .set({ used: true })
      .where(eq(schema.backupCodes.id, matchedCodeId));

    // Generate full access token
    const payload = { sub: user.id, email: user.email };
    const accessToken = await this.jwtService.signAsync(payload);

    return {
      access_token: accessToken,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
      },
    };
  }

  async getTotpStatus(userId: string) {
    const users = await this.db
      .select()
      .from(schema.users)
      .where(eq(schema.users.id, userId))
      .limit(1);

    const user = users[0];
    if (!user) {
      throw new BadRequestException('User not found');
    }

    return {
      enabled: user.totpEnabled,
    };
  }

  @Cron(CronExpression.EVERY_MINUTE)
  async cleanUsedTotpCodes() {
    const ninetySecondsAgo = new Date(Date.now() - 90 * 1000);
    await this.db
      .delete(schema.usedTotpCodes)
      .where(lt(schema.usedTotpCodes.usedAt, ninetySecondsAgo));
  }
}
