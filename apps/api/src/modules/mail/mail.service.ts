import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createTransport, Transporter } from 'nodemailer';

/**
 * Outgoing email over SMTP. Without SMTP_HOST and SMTP_FROM nothing is sent:
 * development logs the link instead, other environments log only a warning,
 * because a reset link in a server log would let any log reader take the account.
 */
@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly from: string | undefined;
  private readonly transporter: Transporter | null;
  private readonly isDevelopment: boolean;

  constructor(config: ConfigService) {
    const host = config.get<string>('SMTP_HOST');
    const port = Number(config.get('SMTP_PORT', 587));
    const user = config.get<string>('SMTP_USER');
    this.from = config.get<string>('SMTP_FROM');
    this.isDevelopment = config.get<string>('NODE_ENV') === 'development';

    this.transporter =
      host && this.from
        ? createTransport({
            host,
            port,
            secure: port === 465,
            // Never send credentials over an unencrypted connection.
            ...(user
              ? {
                  requireTLS: port !== 465,
                  auth: { user, pass: config.get<string>('SMTP_PASS', '') },
                }
              : {}),
          })
        : null;
  }

  async sendPasswordReset(to: string, link: string): Promise<void> {
    if (!this.transporter) {
      if (this.isDevelopment) {
        this.logger.log(`SMTP not configured. Password reset link for ${to}: ${link}`);
      } else {
        this.logger.warn('SMTP not configured. Password reset email was not sent.');
      }
      return;
    }

    await this.transporter.sendMail({
      from: this.from,
      to,
      subject: 'Resetează-ți parola Dobby Pet',
      text: [
        'Bună,',
        '',
        'Am primit o cerere de resetare a parolei pentru contul tău Dobby Pet.',
        'Deschide linkul de mai jos ca să alegi o parolă nouă. Linkul este valabil o oră și poate fi folosit o singură dată.',
        '',
        link,
        '',
        'Dacă nu ai cerut tu resetarea, ignoră acest mesaj. Parola ta rămâne neschimbată.',
      ].join('\n'),
    });
  }
}
