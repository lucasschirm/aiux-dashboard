import {navLayoutContext} from '@servicenow/aiux/aiux-components-nav';
import {i18n} from '@servicenow/aiux/aiux-services';
import {AppTheme} from './theme.js';
import {NAV_ITEMS, redirectFor, withActive} from './navigation.js';

export default {
  appTheme: AppTheme,
  applicationLayout: 'aiux-nav-layout',

  setup(ctx) {
    const items = navItems();
    const activeRoute = ctx.app?.routes?.find(r => r.active);
    const current = navLayoutContext.get();
    navLayoutContext.set({
      ...current,
      appTitle: i18n.getMessage('Dashboard Boilerplate'),
      features: {
        unifiedExperience: true
      },
      items: withActive(items, ctx.pagePath ?? activeRoute?.route),
      defaultLogoFull: 'servicenow',
      defaultLogoIcon: 'servicenow'
    });
  },

  // Runs before every client navigation: keeps the current sidebar item in step
  // with the route and redirects old paths (see redirectFor).
  navigate(navCtx) {
    const redirect = redirectFor(navCtx.toAppPath);
    navLayoutContext.set({
      ...navLayoutContext.get(),
      items: withActive(navItems(), redirect ?? navCtx.toAppPath)
    });
    return redirect;
  },

  teardown() {}
};

function navItems() {
  return NAV_ITEMS({
      overview: i18n.getMessage('Overview'),
      analytics: i18n.getMessage('Analytics'),
      leaderboard: i18n.getMessage('Leaderboard'),
      feed: i18n.getMessage('Feed'),
      records: i18n.getMessage('Records'),
      incidents: i18n.getMessage('Incidents'),
      manage: i18n.getMessage('Manage'),
      logs: i18n.getMessage('Logs')
  });
}
