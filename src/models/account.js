const { validateEmail, requiredText } = require('../utils/validation');

class Account {
  #id;
  #email;
  #name;
  #verified;

  constructor({ id, email, name, verified }) {
    this.#id = id;
    this.email = email;
    this.name = name;
    this.verified = verified;
  }

  get id() { return this.#id; }
  get email() { return this.#email; }
  set email(value) { this.#email = validateEmail(value); }
  get name() { return this.#name; }
  set name(value) { this.#name = requiredText(value, 'nombre'); }
  get verified() { return this.#verified; }
  set verified(value) {
    if (typeof value !== 'boolean') throw new TypeError('verificada debe ser booleana');
    this.#verified = value;
  }

  toJSON() {
    return { id: this.#id, correo: this.#email, nombre: this.#name, verificada: this.#verified };
  }
}

module.exports = Account;
