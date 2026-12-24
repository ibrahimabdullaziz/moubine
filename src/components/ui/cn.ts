/**
 * Joins class names and drops the empty ones. No merging: components keep their own classes
 * apart from the ones a caller passes, so two values for the same property never meet.
 */
export function cn(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(' ')
}
