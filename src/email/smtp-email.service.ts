import { Injectable, InternalServerErrorException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createTransport, type Transporter } from 'nodemailer';

@Injectable()
export class SmtpEmailService {
  private readonly logger = new Logger(SmtpEmailService.name);
  private readonly transporter?: Transporter;
  private readonly sender: string;

  constructor(config: ConfigService) {
    const host = config.get<string>('MAIL_HOST');
    const user = config.get<string>('MAIL_USER');
    const password = config.get<string>('MAIL_PASSWORD');
    this.sender = config.get<string>('MAIL_FROM', user ?? '');
    if (host && user && password) {
      this.transporter = createTransport({
        host,
        port: Number(config.get<string>('MAIL_PORT', '587')),
        secure: config.get<string>('MAIL_SECURE', 'false') === 'true',
        auth: { user, pass: password.replace(/\s/g, '') },
      });
    }
  }

  async send(to: string, subject: string, html: string, text: string) {
    if (!this.transporter || !this.sender) {
      throw new InternalServerErrorException('SMTP email settings are incomplete');
    }
    try {
      return await this.transporter.sendMail({ from: this.sender, to, subject, html, text });
    } catch (error) {
      this.logger.error('SMTP could not deliver an email', error instanceof Error ? error.message : String(error));
      throw new InternalServerErrorException('Email could not be sent');
    }
  }
}
