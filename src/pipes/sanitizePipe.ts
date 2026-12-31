import {
  ArgumentMetadata,
  BadRequestException,
  Injectable,
  PipeTransform,
} from '@nestjs/common';

/** Changing these would silently change what the user typed as a secret. */
const SECRET_FIELDS = new Set(['password', 'newPassword', 'token']);
const UNSAFE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
/** Deeper than any body of the API, and far from what exhausts the stack. */
const MAX_DEPTH = 20;
// PostgreSQL rejects NUL, and the other control characters have no use in our text
// eslint-disable-next-line no-control-regex
const CONTROL_CHARACTERS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

@Injectable()
export class SanitizePipe implements PipeTransform {
  transform(value: unknown, metadata?: ArgumentMetadata): unknown {
    // Custom decorators return our own objects, not client input
    if (metadata?.type === 'custom') return value;
    return this.sanitize(value);
  }

  private sanitize(value: unknown, depth = 0): unknown {
    if (depth > MAX_DEPTH) {
      throw new BadRequestException('The request is nested too deeply');
    }
    if (typeof value === 'string') return this.sanitizeText(value);
    if (Array.isArray(value))
      return value.map((item) => this.sanitize(item, depth + 1));
    if (value && typeof value === 'object') {
      const sanitized: Record<string, unknown> = {};
      for (const [key, item] of Object.entries(value)) {
        if (UNSAFE_KEYS.has(key)) continue;
        sanitized[key] = SECRET_FIELDS.has(key)
          ? item
          : this.sanitize(item, depth + 1);
      }
      return sanitized;
    }
    return value;
  }

  /**
   * Reads the text once. A regular expression would start again at every "<",
   * so a long run of them would block the server for seconds. Nothing is left
   * that could form a new tag: a "<" is only kept when no ">" comes after it.
   */
  private sanitizeText(text: string): string {
    const clean = text.replace(CONTROL_CHARACTERS, '');
    let result = '';
    let position = 0;
    for (;;) {
      const start = clean.indexOf('<', position);
      const end = start === -1 ? -1 : clean.indexOf('>', start);
      if (end === -1) return (result + clean.slice(position)).trim();
      result += clean.slice(position, start);
      position = end + 1;
    }
  }
}
