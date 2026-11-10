import { timestampMilliseconds } from '@nihon/api-client';
export function dateLabel(value: string) {
  const milliseconds = timestampMilliseconds(value);
  const date = new Date(milliseconds);
  return milliseconds > 0 && Number.isFinite(date.getTime())
    ? date.toLocaleDateString()
    : 'Unknown date';
}
