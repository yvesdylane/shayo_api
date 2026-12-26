import { Injectable, Logger } from '@nestjs/common';
import { isProduction } from '../config/env';
import type { CodePurpose } from './codeService';

/**
 * The one place that sends codes to users. No email or SMS provider is
 * configured yet, so outside production the code is written to the server log.
 */
@Injectable()
export class CodeDeliveryService {
  private readonly logger = new Logger(CodeDeliveryService.name);

  send(email: string, purpose: CodePurpose, code: string): void {
    if (isProduction()) {
      this.logger.error(`No email provider configured, ${purpose} code lost`);
      return;
    }
    this.logger.log(`${purpose} code for ${email}: ${code}`);
  }
}
