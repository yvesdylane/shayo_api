import { Module } from '@nestjs/common';
import { ReviewController } from '../controllers/reviewController';
import { RatingService } from '../services/ratingService';
import { ReviewService } from '../services/reviewService';
import { AuthModule } from './authModule';

@Module({
  imports: [AuthModule],
  controllers: [ReviewController],
  providers: [ReviewService, RatingService],
  exports: [ReviewService, RatingService],
})
export class ReviewModule {}
