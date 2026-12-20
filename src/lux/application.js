import {navLayoutContext} from '@servicenow/aiux/aiux-components-nav';
import {i18n} from '@servicenow/aiux/aiux-services';
import {AppTheme} from './theme.js';
import {NAV_ITEMS, withActive} from './navigation.js';

export default {
  appTheme: AppTheme,
  applicationLayout: 'aiux-nav-layout',

  setup(ctx) {
    const items = NAV_ITEMS({
      overview: i18n.getMessage('Overview'),
      analytics: i18n.getMessage('Analytics'),
      leaderboard: i18n.getMessage('Leaderboard'),
      feed: i18n.getMessage('Feed'),
      records: i18n.getMessage('Records'),
      manage: i18n.getMessage('Manage'),
      logs: i18n.getMessage('Logs')
    });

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

  teardown() {}
};
