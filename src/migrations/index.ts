import * as migration_20261223_184525_initial from './20261223_184525_initial';
import * as migration_20261223_211610_roles_media_settings from './20261223_211610_roles_media_settings';
import * as migration_20261224_220842_content_schema from './20261224_220842_content_schema';
import * as migration_20261224_221500_letters from './20261224_221500_letters';
import * as migration_20261225_174734_booking_schema from './20261225_174734_booking_schema';
import * as migration_20261225_180000_booking_constraints from './20261225_180000_booking_constraints';
import * as migration_20261225_201857_placeholders from './20261225_201857_placeholders';
import * as migration_20261225_213222_home_page from './20261225_213222_home_page';
import * as migration_20261225_221830_courses_pages from './20261225_221830_courses_pages';
import * as migration_20261229_185505_teachers_about from './20261229_185505_teachers_about';
import * as migration_20261229_193150_pricing_coupons from './20261229_193150_pricing_coupons';
import * as migration_20261229_213939_contact_legal from './20261229_213939_contact_legal';
import * as migration_20261229_220659_blog_newsletter from './20261229_220659_blog_newsletter';
import * as migration_20270101_214425_accounts from './20270101_214425_accounts';
import * as migration_20270101_220121_booking_settings from './20270101_220121_booking_settings';
import * as migration_20270101_220825_trial_booking from './20270101_220825_trial_booking';
import * as migration_20270101_223204_credit_jobs from './20270101_223204_credit_jobs';
import * as migration_20270101_225447_orders_payment from './20270101_225447_orders_payment';
import * as migration_20270101_225757_order_jobs from './20270101_225757_order_jobs';

export const migrations = [
  {
    up: migration_20261223_184525_initial.up,
    down: migration_20261223_184525_initial.down,
    name: '20261223_184525_initial',
  },
  {
    up: migration_20261223_211610_roles_media_settings.up,
    down: migration_20261223_211610_roles_media_settings.down,
    name: '20261223_211610_roles_media_settings',
  },
  {
    up: migration_20261224_220842_content_schema.up,
    down: migration_20261224_220842_content_schema.down,
    name: '20261224_220842_content_schema',
  },
  {
    up: migration_20261224_221500_letters.up,
    down: migration_20261224_221500_letters.down,
    name: '20261224_221500_letters',
  },
  {
    up: migration_20261225_174734_booking_schema.up,
    down: migration_20261225_174734_booking_schema.down,
    name: '20261225_174734_booking_schema',
  },
  {
    up: migration_20261225_180000_booking_constraints.up,
    down: migration_20261225_180000_booking_constraints.down,
    name: '20261225_180000_booking_constraints',
  },
  {
    up: migration_20261225_201857_placeholders.up,
    down: migration_20261225_201857_placeholders.down,
    name: '20261225_201857_placeholders',
  },
  {
    up: migration_20261225_213222_home_page.up,
    down: migration_20261225_213222_home_page.down,
    name: '20261225_213222_home_page',
  },
  {
    up: migration_20261225_221830_courses_pages.up,
    down: migration_20261225_221830_courses_pages.down,
    name: '20261225_221830_courses_pages',
  },
  {
    up: migration_20261229_185505_teachers_about.up,
    down: migration_20261229_185505_teachers_about.down,
    name: '20261229_185505_teachers_about',
  },
  {
    up: migration_20261229_193150_pricing_coupons.up,
    down: migration_20261229_193150_pricing_coupons.down,
    name: '20261229_193150_pricing_coupons',
  },
  {
    up: migration_20261229_213939_contact_legal.up,
    down: migration_20261229_213939_contact_legal.down,
    name: '20261229_213939_contact_legal',
  },
  {
    up: migration_20261229_220659_blog_newsletter.up,
    down: migration_20261229_220659_blog_newsletter.down,
    name: '20261229_220659_blog_newsletter',
  },
  {
    up: migration_20270101_214425_accounts.up,
    down: migration_20270101_214425_accounts.down,
    name: '20270101_214425_accounts',
  },
  {
    up: migration_20270101_220121_booking_settings.up,
    down: migration_20270101_220121_booking_settings.down,
    name: '20270101_220121_booking_settings',
  },
  {
    up: migration_20270101_220825_trial_booking.up,
    down: migration_20270101_220825_trial_booking.down,
    name: '20270101_220825_trial_booking',
  },
  {
    up: migration_20270101_223204_credit_jobs.up,
    down: migration_20270101_223204_credit_jobs.down,
    name: '20270101_223204_credit_jobs',
  },
  {
    up: migration_20270101_225447_orders_payment.up,
    down: migration_20270101_225447_orders_payment.down,
    name: '20270101_225447_orders_payment',
  },
  {
    up: migration_20270101_225757_order_jobs.up,
    down: migration_20270101_225757_order_jobs.down,
    name: '20270101_225757_order_jobs'
  },
];
