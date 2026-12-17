const { buildInfo, withBattleUi } = require('../next-config');

describe('buildInfo', () => {
  it('uses the pushed tag as the version on a release build', () => {
    const info = buildInfo({
      GITHUB_REF_TYPE: 'tag',
      GITHUB_REF_NAME: 'v2.3.4',
      GITHUB_SHA: '0123456789abcdef0123456789abcdef01234567',
    });
    expect(info.version).toBe('v2.3.4');
    expect(info.commit).toBe('0123456');
    expect(info.built).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('does not treat a branch name as a version', () => {
    const info = buildInfo({
      GITHUB_REF_TYPE: 'branch',
      GITHUB_REF_NAME: 'master',
      GITHUB_SHA: 'abcdef0123456789abcdef0123456789abcdef01',
    });
    expect(info.version).not.toBe('master');
    expect(info.version.length).toBeGreaterThan(0);
  });
});

describe('withBattleUi', () => {
  it('stamps the build and keeps the app config', () => {
    const config = withBattleUi({
      output: 'export',
      env: { EXISTING: '1' },
      transpilePackages: ['other'],
    });
    expect(config.output).toBe('export');
    expect(config.env.EXISTING).toBe('1');
    expect(config.env.NEXT_PUBLIC_BWB_VERSION).toBeTruthy();
    expect(config.env.NEXT_PUBLIC_BWB_COMMIT).toBeTruthy();
    expect(config.transpilePackages).toEqual(['other', '@battlewithbytes/ui']);
  });

  it('does not list the package twice', () => {
    const config = withBattleUi(withBattleUi({}));
    expect(config.transpilePackages).toEqual(['@battlewithbytes/ui']);
  });
});
