import semver from 'semver';

/** Invoice files we know how to read. */
export const canRead = (version) => semver.satisfies(version, '>=2.1.0 <4.0.0');
