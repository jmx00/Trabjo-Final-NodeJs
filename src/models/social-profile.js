const { id, webUrl } = require('../utils/validation');

class SocialProfile {
  #redSocialId;
  #usuarioId;
  #urlPerfil;

  constructor({ redSocialId, usuarioId, urlPerfil }) {
    this.#redSocialId = id(redSocialId, 'redSocialId');
    this.#usuarioId = id(usuarioId, 'usuarioId');
    this.urlPerfil = urlPerfil;
  }

  get redSocialId() { return this.#redSocialId; }
  get usuarioId() { return this.#usuarioId; }
  get urlPerfil() { return this.#urlPerfil; }
  set urlPerfil(value) { this.#urlPerfil = webUrl(value, 'urlPerfil'); }

  toJSON() {
    return { redSocialId: this.redSocialId, usuarioId: this.usuarioId, urlPerfil: this.urlPerfil };
  }
}

module.exports = SocialProfile;
