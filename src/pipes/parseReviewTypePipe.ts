import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';
import { REVIEW_TYPES, ReviewType } from '../dto/reviewQueryDto';

/** Reads the kind of review from a path. */
@Injectable()
export class ParseReviewTypePipe implements PipeTransform<string, ReviewType> {
  transform(value: string): ReviewType {
    const type = REVIEW_TYPES.find((known) => known === value);
    if (!type) throw new BadRequestException('Invalid review type');
    return type;
  }
}
