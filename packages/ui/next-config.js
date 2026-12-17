/**
 * Next.js config helper shared by every Battle With Bytes app.
 *
 *   const { withBattleUi } = require("@battlewithbytes/ui/next-config");
 *   module.exports = withBattleUi({ output: "export", ... });
 *
 * It stamps the build with the release version so the shared footer can show
 * it, and tells the app where the main site lives (same origin in production,
 * the web dev server otherwise).
 */
const { execSync } = require("node:child_process");

function git(args) {
  try {
    return execSync(`git ${args}`, { stdio: ["ignore", "pipe", "ignore"] })
      .toString()
      .trim();
  } catch {
    return "";
  }
}

/**
 * Release builds run from a pushed `v*` tag, so the tag is the version. Any
 * other build is described relative to the last tag (`v1.0.0-3-gabc1234`), or
 * by its commit when no tag is reachable.
 */
function buildInfo(env = process.env) {
  const commit = (env.GITHUB_SHA || git("rev-parse HEAD")).slice(0, 7);
  const tag = env.GITHUB_REF_TYPE === "tag" ? env.GITHUB_REF_NAME : "";
  const described = git('describe --tags --match "v*" --always --dirty');
  return {
    version: tag || described || commit || "dev",
    commit: commit || "unknown",
    built: new Date().toISOString().slice(0, 10),
  };
}

const DEV_SITE_ORIGIN = "http://localhost:5555";

function withBattleUi(nextConfig = {}) {
  const info = buildInfo();
  const production = process.env.NODE_ENV === "production";
  return {
    ...nextConfig,
    transpilePackages: [
      ...new Set([...(nextConfig.transpilePackages || []), "@battlewithbytes/ui"]),
    ],
    env: {
      ...nextConfig.env,
      NEXT_PUBLIC_BWB_VERSION: info.version,
      NEXT_PUBLIC_BWB_COMMIT: info.commit,
      NEXT_PUBLIC_BWB_BUILT: info.built,
      // Read by withBasePath() in @battlewithbytes/utils.
      NEXT_PUBLIC_BWB_BASE_PATH: nextConfig.basePath || "",
      NEXT_PUBLIC_BWB_SITE_ORIGIN:
        process.env.NEXT_PUBLIC_BWB_SITE_ORIGIN ??
        (production ? "" : DEV_SITE_ORIGIN),
    },
  };
}

module.exports = { withBattleUi, buildInfo };
