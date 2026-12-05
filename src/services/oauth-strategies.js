const config = require('../config');
const { HttpError } = require('../errors');

async function readJson(response, message) {
  if (!response.ok) throw new HttpError(502, message);
  return response.json();
}

const strategies = {
  google: {
    scopes: ['openid', 'email', 'profile'],
    settings: config.google,
    authorizationUrl(state) {
      const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
      url.search = new URLSearchParams({
        client_id: this.settings.clientId,
        redirect_uri: this.settings.callbackUrl,
        response_type: 'code',
        scope: this.scopes.join(' '),
        state,
        prompt: 'select_account'
      }).toString();
      return url.toString();
    },
    async profile(code) {
      const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code,
          client_id: this.settings.clientId,
          client_secret: this.settings.clientSecret,
          redirect_uri: this.settings.callbackUrl,
          grant_type: 'authorization_code'
        })
      });
      const token = await readJson(tokenResponse, 'Google no pudo completar el inicio de sesión');
      const profileResponse = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
        headers: { authorization: `Bearer ${token.access_token}` }
      });
      const user = await readJson(profileResponse, 'No se pudo obtener el perfil de Google');
      if (!user.email || user.email_verified !== true) {
        throw new HttpError(400, 'Google no entregó un correo verificado');
      }
      return { id: user.sub, email: user.email, name: user.name || user.email };
    }
  },
  facebook: {
    scopes: ['email', 'public_profile'],
    settings: config.facebook,
    authorizationUrl(state) {
      const url = new URL('https://www.facebook.com/v21.0/dialog/oauth');
      url.search = new URLSearchParams({
        client_id: this.settings.clientId,
        redirect_uri: this.settings.callbackUrl,
        response_type: 'code',
        scope: this.scopes.join(','),
        state
      }).toString();
      return url.toString();
    },
    async profile(code) {
      const tokenUrl = new URL('https://graph.facebook.com/v21.0/oauth/access_token');
      tokenUrl.search = new URLSearchParams({
        code,
        client_id: this.settings.clientId,
        client_secret: this.settings.clientSecret,
        redirect_uri: this.settings.callbackUrl
      }).toString();
      const tokenResponse = await fetch(tokenUrl);
      const token = await readJson(tokenResponse, 'Facebook no pudo completar el inicio de sesión');
      const profileUrl = new URL('https://graph.facebook.com/me');
      profileUrl.search = new URLSearchParams({
        fields: 'id,name,email',
        access_token: token.access_token
      }).toString();
      const profileResponse = await fetch(profileUrl);
      const user = await readJson(profileResponse, 'No se pudo obtener el perfil de Facebook');
      if (!user.email) throw new HttpError(400, 'Facebook no entregó un correo electrónico');
      return { id: user.id, email: user.email, name: user.name || user.email };
    }
  }
};

function getStrategy(provider) {
  const strategy = strategies[provider];
  if (!strategy) throw new HttpError(404, 'Proveedor OAuth no soportado');
  if (!strategy.settings.clientId || !strategy.settings.clientSecret || !strategy.settings.callbackUrl) {
    throw new HttpError(503, `El inicio de sesión con ${provider} no está configurado`);
  }
  return strategy;
}

module.exports = { getStrategy };
