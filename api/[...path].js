// Vercel serverless entry point: sends every /api/* request to the Express app.
const app = require('../lib/app');

module.exports = (req, res) => {
  let url = req.url || '/';
  if (url.charAt(0) !== '/') url = '/' + url;
  if (url.indexOf('/api') !== 0) url = '/api' + url;
  req.url = url;
  return app(req, res);
};
