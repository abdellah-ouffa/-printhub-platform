import * as migration_20261202_104221_initial from './20261202_104221_initial';
import * as migration_20261202_110000_publication_revision from './20261202_110000_publication_revision';
import * as migration_20261203_063030_product_menu from './20261203_063030_product_menu';
import * as migration_20261203_130856_product_descriptions from './20261203_130856_product_descriptions';
import * as migration_20261203_150427_category_icons from './20261203_150427_category_icons';
import * as migration_20261204_041203_special_offers from './20261204_041203_special_offers';
import * as migration_20261207_025511_services_index from './20261207_025511_services_index';
import * as migration_20261207_055927_offer_approval from './20261207_055927_offer_approval';
import * as migration_20261207_134546_customer_accounts from './20261207_134546_customer_accounts';
import * as migration_20261208_003512_anti_abuse from './20261208_003512_anti_abuse';
import * as migration_20261210_100023_enquiry_kinds from './20261210_100023_enquiry_kinds';
import * as migration_20261211_044851_enquiry_revision from './20261211_044851_enquiry_revision';
import * as migration_20261213_125938_quote_specifications from './20261213_125938_quote_specifications';
import * as migration_20261216_053533_enquiry_notifications from './20261216_053533_enquiry_notifications';
import * as migration_20261217_090000_notification_worker_heartbeats from './20261217_090000_notification_worker_heartbeats';

export const migrations = [
  {
    up: migration_20261202_104221_initial.up,
    down: migration_20261202_104221_initial.down,
    name: '20261202_104221_initial',
  },
  {
    up: migration_20261202_110000_publication_revision.up,
    down: migration_20261202_110000_publication_revision.down,
    name: '20261202_110000_publication_revision',
  },
  {
    up: migration_20261203_063030_product_menu.up,
    down: migration_20261203_063030_product_menu.down,
    name: '20261203_063030_product_menu',
  },
  {
    up: migration_20261203_130856_product_descriptions.up,
    down: migration_20261203_130856_product_descriptions.down,
    name: '20261203_130856_product_descriptions',
  },
  {
    up: migration_20261203_150427_category_icons.up,
    down: migration_20261203_150427_category_icons.down,
    name: '20261203_150427_category_icons',
  },
  {
    up: migration_20261204_041203_special_offers.up,
    down: migration_20261204_041203_special_offers.down,
    name: '20261204_041203_special_offers',
  },
  {
    up: migration_20261207_025511_services_index.up,
    down: migration_20261207_025511_services_index.down,
    name: '20261207_025511_services_index',
  },
  {
    up: migration_20261207_055927_offer_approval.up,
    down: migration_20261207_055927_offer_approval.down,
    name: '20261207_055927_offer_approval',
  },
  {
    up: migration_20261207_134546_customer_accounts.up,
    down: migration_20261207_134546_customer_accounts.down,
    name: '20261207_134546_customer_accounts',
  },
  {
    up: migration_20261208_003512_anti_abuse.up,
    down: migration_20261208_003512_anti_abuse.down,
    name: '20261208_003512_anti_abuse',
  },
  {
    up: migration_20261210_100023_enquiry_kinds.up,
    down: migration_20261210_100023_enquiry_kinds.down,
    name: '20261210_100023_enquiry_kinds',
  },
  {
    up: migration_20261211_044851_enquiry_revision.up,
    down: migration_20261211_044851_enquiry_revision.down,
    name: '20261211_044851_enquiry_revision',
  },
  {
    up: migration_20261213_125938_quote_specifications.up,
    down: migration_20261213_125938_quote_specifications.down,
    name: '20261213_125938_quote_specifications',
  },
  {
    up: migration_20261216_053533_enquiry_notifications.up,
    down: migration_20261216_053533_enquiry_notifications.down,
    name: '20261216_053533_enquiry_notifications',
  },
  {
    up: migration_20261217_090000_notification_worker_heartbeats.up,
    down: migration_20261217_090000_notification_worker_heartbeats.down,
    name: '20261217_090000_notification_worker_heartbeats',
  },
];
