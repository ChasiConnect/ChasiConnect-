import { BadRequestException, ConflictException, Injectable, Logger, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { createHash, randomBytes } from 'node:crypto';
import { ConfigService } from '@nestjs/config';
import { Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { User } from '../users/entities/user.entity.js';
import { Role } from '../roles/entities/roles.entity.js';
import { RegisterDto } from './dto/register.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { SmtpEmailService } from '../email/smtp-email.service.js';
import { EmailDto, ResetPasswordDto, VerifyEmailDto } from './dto/email.dto.js';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private readonly frontendUrl: string;
  private readonly emailVerificationRequired: boolean;
  constructor(
    @InjectRepository(User) private readonly userRepository: Repository<User>,
    @InjectRepository(Role) private readonly roleRepository: Repository<Role>,
    private readonly jwtService: JwtService,
    private readonly emailService: SmtpEmailService,
    config: ConfigService,
  ) {
    this.frontendUrl = config.get<string>('FRONTEND_URL', 'http://localhost:3001').replace(/\/+$/, '');
    this.emailVerificationRequired = config.get<string>('EMAIL_VERIFICATION_REQUIRED', 'true') === 'true';
  }

  async register(dto: RegisterDto) {
    const existing = await this.userRepository.findOne({ where: [{ email: dto.email }, { phone: dto.phone }] });
    if (existing) throw new ConflictException('Email or phone already exists');
    const role = await this.roleRepository.findOneBy({ name: dto.role });
    if (!role || role.name === 'Admin') throw new BadRequestException('Invalid role');
    const rawToken = randomBytes(32).toString('hex');
    const user = this.userRepository.create({
      full_name: dto.full_name, email: dto.email, password: await bcrypt.hash(dto.password, 10),
      phone: dto.phone, role, status: 'active', email_verified: !this.emailVerificationRequired,
      email_verification_token_hash: this.emailVerificationRequired ? this.hashToken(rawToken) : null,
      email_verification_expires_at: this.emailVerificationRequired ? this.expiry() : null,
    });
    const saved = await this.userRepository.save(user);
    if (!this.emailVerificationRequired) {
      let welcomeEmailSent = false;
      try {
        await this.emailService.send(
          saved.email,
          'Welcome to CashiConnect',
          `<p>Hello ${this.escapeHtml(saved.full_name)},</p><p>Your CashiConnect account has been created successfully. You can now log in.</p>`,
          `Hello ${saved.full_name}, your CashiConnect account has been created successfully. You can now log in.`,
        );
        welcomeEmailSent = true;
      } catch (error) {
        this.logger.warn(`Welcome email could not be sent for user ${saved.id}: ${error instanceof Error ? error.message : 'email provider error'}`);
      }
      return {
        message: 'Registration successful. You can now log in.',
        welcome_email_sent: welcomeEmailSent,
        user: { id: saved.id, full_name: saved.full_name, email: saved.email, role: role.name, email_verified: true },
      };
    }
    let verificationEmailSent = false;
    try {
      await this.sendVerificationEmail(saved.email, saved.full_name, rawToken);
      verificationEmailSent = true;
    } catch (error) {
      this.logger.warn(`Verification email could not be sent for user ${saved.id}: ${error instanceof Error ? error.message : 'email provider error'}`);
    }
    return {
      message: verificationEmailSent
        ? 'Registration successful. Check your email to verify your account.'
        : 'Account created, but the verification email could not be sent yet. Configure email and request a new verification email.',
      verification_email_sent: verificationEmailSent,
      user: { id: saved.id, full_name: saved.full_name, email: saved.email, role: role.name, email_verified: false },
    };
  }

  async verifyEmail(dto: VerifyEmailDto) {
    if (!this.emailVerificationRequired) return { message: 'Email verification is disabled.' };
    const user = await this.userRepository.findOne({
      where: { email_verification_token_hash: this.hashToken(dto.token) },
      select: { id: true, email_verified: true, email_verification_token_hash: true, email_verification_expires_at: true },
    });
    if (!user || user.email_verified || !user.email_verification_expires_at || user.email_verification_expires_at < new Date()) {
      throw new BadRequestException('Verification link is invalid or expired');
    }
    user.email_verified = true;
    user.email_verification_token_hash = null;
    user.email_verification_expires_at = null;
    await this.userRepository.save(user);
    return { message: 'Email verified. You can now log in.' };
  }

  async resendVerification(dto: EmailDto) {
    if (!this.emailVerificationRequired) return { message: 'Email verification is disabled.' };
    const user = await this.userRepository.findOneBy({ email: dto.email });
    if (user && !user.email_verified) {
      const token = randomBytes(32).toString('hex');
      user.email_verification_token_hash = this.hashToken(token);
      user.email_verification_expires_at = this.expiry();
      await this.userRepository.save(user);
      await this.sendVerificationEmail(user.email, user.full_name, token);
    }
    return { message: 'If the account needs verification, a new email has been sent.' };
  }

  async forgotPassword(dto: EmailDto) {
    const user = await this.userRepository.findOneBy({ email: dto.email });
    if (user) {
      const token = randomBytes(32).toString('hex');
      user.reset_password_token_hash = this.hashToken(token);
      user.reset_password_expires_at = this.expiry();
      await this.userRepository.save(user);
      const link = `${this.frontendUrl}/reset-password?token=${encodeURIComponent(token)}`;
      await this.emailService.send(user.email, 'Reset your CashiConnect password',
        `<p>Hello ${this.escapeHtml(user.full_name)},</p><p>Use this link within 30 minutes to reset your password:</p><p><a href="${link}">Reset password</a></p><p>If you did not request this, ignore this email.</p>`,
        `Reset your CashiConnect password within 30 minutes: ${link}`);
    }
    return { message: 'If an account exists for that email, password reset instructions have been sent.' };
  }

  async resetPassword(dto: ResetPasswordDto) {
    const user = await this.userRepository.findOne({
      where: { reset_password_token_hash: this.hashToken(dto.token) },
      select: { id: true, reset_password_token_hash: true, reset_password_expires_at: true },
    });
    if (!user || !user.reset_password_expires_at || user.reset_password_expires_at < new Date()) {
      throw new BadRequestException('Password reset link is invalid or expired');
    }
    user.password = await bcrypt.hash(dto.password, 10);
    user.reset_password_token_hash = null;
    user.reset_password_expires_at = null;
    await this.userRepository.save(user);
    return { message: 'Password reset successful. You can now log in.' };
  }

  async login(dto: LoginDto) {
    const user = await this.userRepository.findOne({ where: { email: dto.email }, relations: { role: true } });
    if (!user || !(await bcrypt.compare(dto.password, user.password))) throw new UnauthorizedException('Invalid email or password');
    if (user.status !== 'active') throw new UnauthorizedException('Your account is not active');
    if (this.emailVerificationRequired && !user.email_verified) throw new UnauthorizedException('Verify your email before logging in');
    const accessToken = await this.jwtService.signAsync({ sub: user.id, email: user.email, role: user.role.name });
    return { message: 'Login successful', access_token: accessToken, user: { id: user.id, full_name: user.full_name, email: user.email, role: user.role.name, email_verified: user.email_verified } };
  }

  async getMe(userId: number) {
    const user = await this.userRepository.findOne({ where: { id: userId }, relations: { role: true } });
    if (!user) throw new NotFoundException('User not found');
    return { id: user.id, full_name: user.full_name, email: user.email, phone: user.phone, status: user.status, email_verified: user.email_verified, role: user.role.name, created_at: user.created_at };
  }

  private async sendVerificationEmail(email: string, name: string, token: string) {
    const link = `${this.frontendUrl}/verify-email?token=${encodeURIComponent(token)}`;
    await this.emailService.send(email, 'Verify your CashiConnect email',
      `<p>Hello ${this.escapeHtml(name)},</p><p>Verify your email address to activate your CashiConnect login:</p><p><a href="${link}">Verify email</a></p><p>This link expires in 30 minutes.</p>`,
      `Verify your CashiConnect email within 30 minutes: ${link}`);
  }
  private hashToken(token: string) { return createHash('sha256').update(token).digest('hex'); }
  private expiry() { return new Date(Date.now() + 30 * 60 * 1000); }
  private escapeHtml(value: string) { return value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!); }
}
