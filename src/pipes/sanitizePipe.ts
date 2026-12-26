import { ArgumentMetadata, Injectable, PipeTransform } from '@nestjs/common';

/** Changing these would silently change what the user typed as a secret. */
const SECRET_FIELDS = new Set(['password', 'newPassword', 'token']);
const UNSAFE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const HTML_TAG = /<[^>]*>/g;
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

  private sanitize(value: unknown): unknown {
    if (typeof value === 'string') return this.sanitizeText(value);
    if (Array.isArray(value)) return value.map((item) => this.sanitize(item));
    if (value && typeof value === 'object') {
      const sanitized: Record<string, unknown> = {};
      for (const [key, item] of Object.entries(value)) {
        if (UNSAFE_KEYS.has(key)) continue;
        sanitized[key] = SECRET_FIELDS.has(key) ? item : this.sanitize(item);
      }
      return sanitized;
    }
    return value;
  }

  private sanitizeText(text: string): string {
    let previous: string;
    let current = text.replace(CONTROL_CHARACTERS, '');
    // Repeat, so that removing one tag cannot assemble another one
    do {
      previous = current;
      current = current.replace(HTML_TAG, '');
    } while (current !== previous);
    return current.trim();
  }
}
