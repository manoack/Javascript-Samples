const express = require('express');
const session = require('express-session');
const passport = require('passport');
const OpenIDConnectStrategy = require('passport-openidconnect').Strategy;

const port = process.env.PORT ? Number(process.env.PORT) : 3003;
const issuer = process.env.ISSUER || 'http://localhost:3002';
const authEndpoint = process.env.ISSUER || 'http://localhost:3001/abc/2.0';
const clientID = process.env.CLIENT_ID || 'app3-client';
const clientSecret = process.env.CLIENT_SECRET || 'app3-secret';
const redirectUri = process.env.REDIRECT_URI || `http://localhost:${port}/callback`;

passport.use(
  'oidc',
  new OpenIDConnectStrategy(
    {
      issuer,
      authorizationURL: `${authEndpoint}/auth`,
      tokenURL: `${authEndpoint}/token`,
      userInfoURL: `${authEndpoint}/me`,
      clientID,
      clientSecret,
      callbackURL: redirectUri,
      scope: 'openid profile',
    },
    (issuerValue, profile, done) => {
      const user = { issuer: issuerValue, profile };
      return done(null, user);
    }
  )
);

passport.serializeUser((user, done) => done(null, user));
passport.deserializeUser((user, done) => done(null, user));

const app = express();
app.use(
  session({
    secret: process.env.SESSION_SECRET || 'dev-secret',
    resave: false,
    saveUninitialized: false,
  })
);
app.use(passport.initialize());
app.use(passport.session());

app.use((req, _res, next) => {
  console.log('--- Incoming Request ---');
  console.log('Time:', new Date().toISOString());
  console.log('Method:', req.method);
  console.log('URL:', req.url);
  console.log('Headers:', req.headers);
  console.log('------------------------');
  next();
});

function ensureAuth(req, res, next) {
  if (req.isAuthenticated && req.isAuthenticated()) {
    return next();
  }
  return res.redirect('/login');
}

app.get('/', (req, res) => {
  if (req.isAuthenticated && req.isAuthenticated()) {
    res.send(
      `<h1>Logged in</h1><pre>${JSON.stringify(req.user, null, 2)}</pre><a href="/logout">Logout</a>`
    );
    return;
  }
  res.send('<h1>Welcome</h1><a href="/login">Login with OpenID</a>');
});

app.get('/login', passport.authenticate('oidc'));

app.get(
  '/callback',
  passport.authenticate('oidc', { failureRedirect: '/' }),
  (req, res) => {
    res.redirect('/');
  }
);

app.get('/profile', ensureAuth, (req, res) => {
  res.json(req.user);
});

app.get('/logout', (req, res) => {
  req.logout(() => {
    req.session.destroy(() => {
      res.redirect('/');
    });
  });
});

app.listen(port, () => {
  console.log(`App4 listening on http://localhost:${port}`);
  console.log('OIDC config:', { issuer, clientID, redirectUri });
});
