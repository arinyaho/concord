'use strict';

const fs = require('node:fs');
const path = require('node:path');
const selections = require('./selections.json');

function loadArtifact(selection) {
  if (!selection?.artifact || !selection.version) {
    throw new Error('An exact fixture SDK and server are required.');
  }
  const artifact = JSON.parse(fs.readFileSync(path.join(__dirname, 'artifacts', selection.artifact), 'utf8'));
  if (artifact.id !== selection.version) {
    throw new Error(`Observed artifact ${artifact.id} differs from selected version ${selection.version}.`);
  }
  return artifact;
}

function observe(combination) {
  const selection = Object.hasOwn(selections, combination) ? selections[combination] : undefined;
  const sdk = loadArtifact(selection?.consumer);
  const server = loadArtifact(selection.provider);
  const request = `${sdk.method} ${sdk.route}`;
  const status = server.routes.includes(request) ? 200 : 404;
  return { sdk: sdk.id, server: server.id, request, status };
}

if (require.main === module) {
  console.log(JSON.stringify(observe(process.argv[2])));
}

module.exports = { observe };
