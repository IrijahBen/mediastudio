// Startup file for Namecheap cPanel "Setup Node.js App" (Passenger). Starts the built Next.js app.
const { createServer } = require('http');
const next = require('next');

const port = process.env.PORT || 3000;
const app = next({ dev: false, dir: __dirname });
const handle = app.getRequestHandler();

app
  .prepare()
  .then(() => {
    createServer((req, res) => handle(req, res)).listen(port, () => {
      console.log(`[${new Date().toISOString()}] Media Studio is running.`);
    });
  })
  .catch((e) => {
    console.error(`[${new Date().toISOString()}] Media Studio failed to start:`, e);
    process.exit(1);
  });
