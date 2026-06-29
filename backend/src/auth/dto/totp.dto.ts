import { IsString, Length, Matches } from 'class-validator';

export class VerifyTotpDto {
  @IsString()
  @Length(6, 6, { message: 'Verification code must be exactly 6 digits' })
  @Matches(/^\d{6}$/, {
    message: 'Verification code must contain only numbers',
  })
  code: string;
}

export class BackupCodeDto {
  @IsString()
  @Length(8, 8, { message: 'Backup code must be exactly 8 characters' })
  code: string;
}
