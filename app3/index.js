const { Provider } = require('oidc-provider');
const Router = require('koa-router');

const port = process.env.PORT ? Number(process.env.PORT) : 3002;
const issuer = process.env.ISSUER || `http://localhost:${port}`;
const redirectUri = process.env.REDIRECT_URI || 'http://localhost:3003/callback';

const configuration = {
  clients: [
    {
      client_id: 'app3-client',
      client_secret: 'app3-secret',
      redirect_uris: [redirectUri],
      response_types: ['code'],
      grant_types: ['authorization_code', 'refresh_token'],
      token_endpoint_auth_method: 'client_secret_basic',
    },
  ],
  features: {
    devInteractions: { enabled: false },
    revocation: { enabled: true },
  },
  interactions: {
    url(ctx, interaction) {
      return `/interaction/${interaction.uid}`;
    },
  },
  async findAccount(_ctx, id) {
    return {
      accountId: id,
      async claims() {
        return { sub: id, name: 'Mock User' };
      },
    };
  },
  claims: {
    openid: ['sub', 'iss', 'aud', 'exp', 'iat'],
    profile: ['name'],
  },
};

const provider = new Provider(issuer, configuration);
const router = new Router();

provider.on('authorization.success', (ctx, client, accountId) => {
  console.log('Authorization success', {
    client_id: client.clientId,
    accountId,
    scope: ctx.oidc.params.scope,
  });
});

provider.on('token.issued', (ctx, token) => {
  console.log('Token issued', { kind: token.kind, client_id: token.clientId });
});

provider.on('server_error', (ctx, err) => {
  console.error('OIDC error', err);
});

provider.use((ctx, next) => {
  console.log('--- Incoming Request ---');
  console.log('Time:', new Date().toISOString());
  console.log('Method:', ctx.method);
  console.log('URL:', ctx.url);
  console.log('Headers:', ctx.headers);
  console.log('------------------------');
  return next();
});

router.get('/interaction/:uid', async (ctx) => {
  try {
    const {
      prompt: { name, details },
      params,
      session,
      grantId,
    } = await provider.interactionDetails(ctx.req, ctx.res);

    const result = { login: undefined, consent: undefined };

    if (name === 'login') {
      result.login = { accountId: 'user-1' };
    }

    if (name === 'consent') {
      let grant;
      if (grantId) {
        grant = await provider.Grant.find(grantId);
      } else {
        grant = new provider.Grant({ accountId: session.accountId, clientId: params.client_id });
      }
      if (details.missingOIDCScope) {
        grant.addOIDCScope(details.missingOIDCScope.join(' '));
      }
      if (details.missingOIDCClaims) {
        grant.addOIDCClaims(details.missingOIDCClaims);
      }
      if (details.missingResourceScopes) {
        for (const [indicator, scopes] of Object.entries(details.missingResourceScopes)) {
          grant.addResourceScope(indicator, scopes.join(' '));
        }
      }
      const savedGrantId = await grant.save();
      result.consent = { grantId: savedGrantId };
    }

    await provider.interactionFinished(ctx.req, ctx.res, result, { mergeWithLastSubmission: false });
  } catch (err) {
    console.error('Interaction error', err);
    ctx.status = 500;
    ctx.body = 'Interaction error';
  }
});

provider.use(router.routes());
provider.listen(port, () => {
  console.log(`OIDC mock listening on ${issuer}`);
  console.log('Client:', {
    client_id: 'app3-client',
    client_secret: 'app3-secret',
    redirect_uri: redirectUri,
  });
});
