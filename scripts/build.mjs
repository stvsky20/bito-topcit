import { open, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { build } from 'vite';

const packageFile = new URL('../package.json', import.meta.url);
const lockfile = new URL('../package-lock.json', import.meta.url);
const claimFile = new URL('../node_modules/.bito-build.lock', import.meta.url);
const stagedPackage = new URL('../node_modules/.bito-package-next.json', import.meta.url);
const stagedLockfile = new URL('../node_modules/.bito-lockfile-next.json', import.meta.url);

const claim = await open(claimFile, 'wx').catch((error) => {
  if (error.code === 'EEXIST') throw new Error('A versioned Bito build is already running.');
  throw error;
});

try {
  const [packageSource, lockSource] = await Promise.all([
    readFile(packageFile, 'utf8'),
    readFile(lockfile, 'utf8'),
  ]);
  const manifest = JSON.parse(packageSource);
  const lock = JSON.parse(lockSource);
  const match = /^(\d+\.\d+\.)(\d+)$/.exec(manifest.version);

  if (!match || lock.version !== manifest.version || lock.packages?.['']?.version !== manifest.version) {
    throw new Error('The package and lockfile must share the same numeric version before building.');
  }

  const nextVersion = match[1] + (Number(match[2]) + 1);
  manifest.version = nextVersion;
  lock.version = nextVersion;
  lock.packages[''].version = nextVersion;

  await Promise.all([
    writeFile(stagedPackage, JSON.stringify(manifest, null, 2) + '\n'),
    writeFile(stagedLockfile, JSON.stringify(lock, null, 2) + '\n'),
  ]);

  await build({ define: { __BITO_VERSION__: JSON.stringify(nextVersion) } });

  await rename(stagedPackage, packageFile);
  try {
    await rename(stagedLockfile, lockfile);
  } catch (error) {
    await writeFile(packageFile, packageSource);
    throw error;
  }

  console.log('Bito v' + nextVersion + ' built successfully.');
} finally {
  await claim.close();
  await Promise.all([
    rm(stagedPackage, { force: true }),
    rm(stagedLockfile, { force: true }),
  ]);
  await rm(claimFile, { force: true });
}
