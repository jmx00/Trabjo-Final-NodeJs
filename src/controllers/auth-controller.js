const authService = require('../services/auth-service');

module.exports = {
  register: async (req, res) => {
    res.status(201).json(await authService.register(req.body));
  },
  verifyEmail: async (req, res) => {
    res.json(await authService.verifyEmail(req.body));
  },
  resendVerification: async (req, res) => {
    res.json(await authService.resendVerification(req.body));
  },
  login: async (req, res) => {
    res.json(await authService.login(req.body));
  },
  beginOAuth: async (req, res) => {
    res.redirect(await authService.beginOAuth(req.params.provider, req.query));
  },
  completeOAuth: async (req, res) => {
    res.redirect(await authService.completeOAuth(req.params.provider, req.query));
  },
  exchangeOAuthCode: async (req, res) => {
    res.json(await authService.exchangeOAuthCode(req.body));
  },
  profile: async (req, res) => {
    res.json({ cuenta: await authService.profile(req.account.sub) });
  }
};
