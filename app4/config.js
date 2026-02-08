const port = process.env.PORT ? Number(process.env.PORT) : 3003;
const issuer = process.env.ISSUER || 'http://localhost:3002';
const authEndpoint = process.env.ISSUER || 'http://localhost:3001/abc/2.0';
const clientID = process.env.CLIENT_ID || 'app3-client';
const clientSecret = process.env.CLIENT_SECRET || 'app3-secret';
const redirectUri = process.env.REDIRECT_URI || `http://localhost:${port}/callback`;

module.exports = {
  port,
  issuer,
  authEndpoint,
  clientID,
  clientSecret,
  redirectUri,
};
