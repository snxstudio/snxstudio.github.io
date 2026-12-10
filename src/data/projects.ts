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
  schooldesk: 'https://schooldesk.wearesnx.studio/',
  specwise: 'https://specwise.wearesnx.studio/',
};
