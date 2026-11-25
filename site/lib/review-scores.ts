// Retain existing imports while both review presentations share the same aggregation.
import {ratingAxes,type RatingAxis} from './scoring';

export const reviewRatingAxes=Object.keys(ratingAxes) as RatingAxis[];
export {aggregateScores as aggregateReviewScores} from './scoring';
export type {
  RatingAxis as ReviewRatingAxis,
  Ratings as ReviewRatings,
  ScoreAxis as ReviewAxisScore,
  ScoreInputReview as ReviewScoreRow,
  Scores as ReviewScores,
} from './scoring';
export type ReviewScoreEvidence=import('./scoring').Scores['evidence'][number];
