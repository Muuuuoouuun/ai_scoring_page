import readings from '@/data/comparison-review-reading.json';

export type ExternalReading = typeof readings[number];

export function readingForTool(toolId:string) {
  return readings.find(reading=>reading.toolId===toolId);
}

export function readingLabel(reading?:ExternalReading) {
  if(reading?.readingType==='field-test')return '외부 실측 리포트';
  if(reading?.readingType==='case-study')return '외부 도입 사례';
  return '외부 사용기';
}
