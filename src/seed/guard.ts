/**
 * Why the starter data must not be written here, or null when it may. Production refuses; a
 * production build (NODE_ENV=production) is allowed only when it says it is staging.
 */
export function seedRefusal(env: { APP_ENV?: string; NODE_ENV?: string }): string | null {
  if (env.APP_ENV === 'production') return 'APP_ENV is production'
  if (env.NODE_ENV === 'production' && env.APP_ENV !== 'staging') {
    return 'NODE_ENV is production and APP_ENV is not staging'
  }
  return null
}
