'use strict';

const { retryLimit } = require('./retry');

const expected = { timeout: 1, forbidden: 0 };
const observed = { timeout: retryLimit('timeout'), forbidden: retryLimit(403) };

console.log(JSON.stringify({ expected, observed }));
if (observed.timeout !== expected.timeout || observed.forbidden !== expected.forbidden) {
  process.exitCode = 1;
}
