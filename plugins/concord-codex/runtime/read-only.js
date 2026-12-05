'use strict';
const fs = require('node:fs');
const path = require('node:path');

module.exports = require(['core', 'engine'].map((d) => path.join(__dirname, '..', d, 'read-only.js')).find((p) => fs.existsSync(p)));
