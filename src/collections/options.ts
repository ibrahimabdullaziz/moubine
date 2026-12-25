/** Fixed values shared by collections, blocks and (later) the site's filters. */
export const AUDIENCES = ['kids', 'teens', 'adults', 'women'] as const
export const LEVELS = ['beginner', 'intermediate', 'advanced'] as const
export const FORMATS = ['individual', 'pair', 'group'] as const
export const GENDERS = ['male', 'female'] as const
export const CURRENCIES = ['EUR'] as const
export const RESOURCE_TYPES = ['pdf', 'cards', 'tracker'] as const
export const RESOURCE_ACCESS = ['public', 'registered', 'subscribers'] as const
export const POST_CATEGORIES = ['quran', 'arabic', 'kids', 'method'] as const
export const FAQ_TOPICS = ['general', 'booking', 'payment', 'lessons', 'kids'] as const
export const TESTIMONIAL_RELATIONS = ['student', 'parent'] as const
export const TESTIMONIAL_SOURCES = ['whatsapp', 'email', 'form', 'other'] as const
export const SUBJECT_ICONS = ['book', 'chat', 'person', 'globe'] as const
export const WEEKDAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const
export const SESSION_KINDS = ['individual', 'pair', 'group', 'trial'] as const
export const BOOKING_SOURCES = ['web', 'whatsapp', 'admin'] as const
export const ATTENDANCE = ['present', 'late', 'absent'] as const
export const ORDER_PROVIDERS = ['manual'] as const
export const LOT_STATUSES = ['active', 'expired', 'refunded'] as const
export const LEDGER_REASONS = [
  'purchase',
  'booking',
  'cancel_refund',
  'expiry',
  'adjustment',
  'order_refund',
] as const
export const LETTER_PROGRESS = ['learning', 'mastered'] as const
export const EXCEPTION_TYPES = ['off', 'extra'] as const
export const COHORT_STATUSES = ['planned', 'open', 'full', 'finished', 'cancelled'] as const
export const GENDER_PREFERENCES = ['none', 'male', 'female'] as const
export const MESSAGE_CHANNELS = ['whatsapp', 'email'] as const
export const MESSAGE_STATUSES = ['due', 'opened', 'sent', 'failed'] as const
