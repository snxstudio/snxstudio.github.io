const npm = await fetch('https://api.npmjs.org/downloads/point/last-month/searoute-ts').then((res) => res.json());

export const searouteDownloadsK = Math.round(npm.downloads / 1000);

export const links = {
  searoute: 'https://github.com/mayurrawte/searoute-ts',
  teamsly: 'https://teamsly.app/',
  litPigeonDemo: 'https://lit-pigeon.wearesnx.studio/',
  litPigeonRepo: 'https://github.com/snxstudio/lit-pigeon',
  mcpElements: 'https://github.com/mcp-elements/ui',
  promptbucket: 'https://github.com/promptbucket/cli',
  fitdash: 'https://play.google.com/store/apps/details?id=app.fitdash',
  schoolkitab: 'https://schoolkitab.wearesnx.studio/',
  specwise: 'https://specwise.wearesnx.studio/',
};

export const products = [
  {
    name: 'SiteKitab',
    kind: 'Android · Hindi & English',
    status: 'Early access',
    summary: 'Site management for house-building contractors: work progress, attendance, payments, material and a khata for every person on site.',
    link: '/products/sitekitab',
    size: 'large',
    shots: ['/sitekitab/home-420.webp', '/sitekitab/site-420.webp'],
  },
  {
    name: 'Krishi Kitab',
    kind: 'Android · Hindi & English',
    status: 'In testing',
    summary: 'Farmer udhaar, stock by batch and expiry, and bills for fertiliser, seed and pesticide shops. Works offline.',
    link: '/products/krishikitab',
  },
  {
    name: 'TiffinKit',
    kind: 'Web app',
    status: 'Pilot',
    summary: 'Plans, payments, skips and the daily delivery sheet for tiffin and mess owners.',
    link: '/products/tiffinkit',
  },
  {
    name: 'SchoolKitab',
    kind: 'Web & Android',
    status: 'Pilot',
    summary: 'Fees, receipts, attendance, exams and notices for small private schools, with an app for parents.',
    link: links.schoolkitab,
    external: true,
  },
  {
    name: 'Specwise',
    kind: 'Web app',
    status: 'Free plan',
    summary: 'Turns a requirements document into a Playwright test suite and a traceability matrix for regulated QA teams.',
    link: links.specwise,
    external: true,
  },
  {
    name: 'Teamsly',
    kind: 'Desktop & web · MCP',
    status: 'Open source',
    summary: 'A keyboard-first Microsoft Teams client with AI thread summaries and an MCP server for Claude and Cursor.',
    link: links.teamsly,
    external: true,
    size: 'wide',
  },
  {
    name: 'fitdash',
    kind: 'Android',
    status: 'On Google Play',
    summary: 'A calm Health Connect dashboard. No account, no cloud.',
    link: links.fitdash,
    external: true,
  },
  {
    name: 'Lit Pigeon',
    kind: 'Web components',
    status: 'MIT',
    summary: 'Drag-and-drop email editor. MJML in and out.',
    link: links.litPigeonDemo,
    external: true,
  },
  {
    name: 'HealthVault',
    kind: 'Web app',
    status: 'In development',
    summary: 'A family health-records vault: snap a prescription or lab report, check what was read, and follow results over time.',
    link: 'mailto:hello@wearesnx.studio?subject=HealthVault',
    size: 'wide',
  },
  {
    name: 'GrowTrack',
    kind: 'Android',
    status: 'In development',
    summary: 'Plant care for a shared home garden: watering and repotting reminders for everyone who looks after the plants.',
    link: 'mailto:hello@wearesnx.studio?subject=GrowTrack',
    size: 'wide',
  },
];

