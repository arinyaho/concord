'use strict';

function retryLimit(reason) {
  return reason === 'timeout' || reason === 403 ? 1 : 0;
}

module.exports = { retryLimit };
