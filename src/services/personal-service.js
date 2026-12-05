const repository = require('../repositories/personal-repository');
const Person = require('../models/person');
const Phone = require('../models/phone');
const SocialNetwork = require('../models/social-network');
const SocialProfile = require('../models/social-profile');
const { HttpError } = require('../errors');
const { text, id, age } = require('../utils/validation');

function personInput(body) {
  const person = new Person({
    nombres: body.nombres,
    apellidos: body.apellidos,
    fecha_nacimiento: body.fechaNacimiento,
    ciudad: body.ciudad
  });
  return {
    nombres: person.nombres,
    apellidos: person.apellidos,
    fechaNacimiento: person.fechaNacimiento,
    ciudad: person.ciudad
  };
}

function personOutput(row) {
  const person = new Person(row).toJSON();
  return {
    id: person.id,
    nombres: person.nombres,
    apellidos: person.apellidos,
    fechaNacimiento: person.fechaNacimiento,
    edad: age(person.fechaNacimiento),
    ciudad: person.ciudad,
    estado: person.estado
  };
}

function phoneOutput(row) {
  return {
    id: row.id,
    usuarioId: row.usuario_id,
    numero: row.numero,
    tipo: row.tipo,
    activo: row.activo
  };
}

function networkOutput(row) {
  return { id: row.id, nombre: row.nombre };
}

function profileOutput(row) {
  return {
    redSocialId: row.red_social_id,
    usuarioId: row.usuario_id,
    urlPerfil: row.url_perfil,
    ...(row.red_social ? { redSocial: row.red_social } : {})
  };
}

function phoneInput(body) {
  if (typeof body.activo !== 'boolean') throw new HttpError(400, 'Datos inválidos', ['activo: debe ser booleano']);
  const phoneEntity = new Phone({
    usuarioId: id(body.usuarioId, 'usuarioId'),
    numero: body.numero,
    tipo: body.tipo,
    activo: body.activo
  });
  return {
    usuarioId: phoneEntity.usuarioId,
    numero: phoneEntity.numero,
    tipo: phoneEntity.tipo,
    activo: phoneEntity.activo
  };
}

async function assertActivePerson(personId) {
  if (!(await repository.findPerson(personId))) throw new HttpError(400, 'La persona indicada no existe o está inactiva');
}

async function people() {
  return (await repository.listPeople()).map(personOutput);
}

async function person(idValue) {
  const idNumber = id(idValue);
  const row = await repository.personDetails(idNumber);
  if (!row) throw new HttpError(404, 'Persona no encontrada');
  return {
    ...personOutput(row),
    telefonos: row.telefonos,
    perfilesSociales: row.perfilesSociales.map((profile) => ({
      redSocialId: profile.red_social_id,
      redSocial: profile.red_social,
      urlPerfil: profile.url_perfil
    }))
  };
}

async function createPerson(body) {
  return personOutput(await repository.createPerson(personInput(body)));
}

async function updatePerson(idValue, body) {
  const row = await repository.updatePerson(id(idValue), personInput(body));
  if (!row) throw new HttpError(404, 'Persona no encontrada');
  return personOutput(row);
}

async function deletePerson(idValue) {
  if (!(await repository.deletePerson(id(idValue)))) throw new HttpError(404, 'Persona no encontrada');
  return { mensaje: 'Persona desactivada' };
}

async function reportPeople() {
  return (await repository.reportPeople()).map((row) => ({
    ...personOutput(row),
    telefonos: row.telefonos,
    perfilesSociales: row.perfiles_sociales.map((profile) => ({
      redSocial: profile.red_social,
      urlPerfil: profile.url_perfil
    }))
  }));
}

async function phones(personId) {
  if (personId !== undefined) {
    const parsed = id(personId, 'usuarioId');
    await assertActivePerson(parsed);
    return (await repository.listPhonesByPerson(parsed)).map(phoneOutput);
  }
  return (await repository.listPhones()).map(phoneOutput);
}

async function createPhone(body) {
  const input = phoneInput(body);
  await assertActivePerson(input.usuarioId);
  return phoneOutput(await repository.createPhone(input));
}

async function updatePhone(idValue, body) {
  const phoneId = id(idValue);
  const input = phoneInput(body);
  await assertActivePerson(input.usuarioId);
  const result = await repository.updatePhone(phoneId, input);
  if (!result) throw new HttpError(404, 'Teléfono no encontrado');
  return phoneOutput(result);
}

async function deletePhone(idValue) {
  if (!(await repository.deletePhone(id(idValue)))) throw new HttpError(404, 'Teléfono no encontrado');
  return { mensaje: 'Teléfono eliminado' };
}

async function socialNetworks() {
  return (await repository.listSocialNetworks()).map(networkOutput);
}

async function createSocialNetwork(body) {
  const socialNetwork = new SocialNetwork({ nombre: body.nombre });
  return networkOutput(await repository.createSocialNetwork(socialNetwork.nombre));
}

async function updateSocialNetwork(idValue, body) {
  const socialNetwork = new SocialNetwork({ nombre: body.nombre });
  const result = await repository.updateSocialNetwork(id(idValue), socialNetwork.nombre);
  if (!result) throw new HttpError(404, 'Red social no encontrada');
  return networkOutput(result);
}

async function deleteSocialNetwork(idValue) {
  const deleted = await repository.deleteSocialNetwork(id(idValue));
  if (!deleted) throw new HttpError(404, 'Red social no encontrada');
  return { mensaje: 'Red social eliminada' };
}

async function profiles(personId) {
  if (personId !== undefined) {
    const parsed = id(personId, 'usuarioId');
    await assertActivePerson(parsed);
    return (await repository.listProfilesByPerson(parsed)).map(profileOutput);
  }
  return (await repository.listProfiles()).map(profileOutput);
}

async function createProfile(body) {
  const profile = new SocialProfile({
    redSocialId: id(body.redSocialId, 'redSocialId'),
    usuarioId: id(body.usuarioId, 'usuarioId'),
    urlPerfil: body.urlPerfil
  });
  await assertActivePerson(profile.usuarioId);
  return profileOutput(await repository.createProfile({
    redSocialId: profile.redSocialId,
    usuarioId: profile.usuarioId,
    url: profile.urlPerfil
  }));
}

async function updateProfile(redSocialId, personId, body) {
  const profile = new SocialProfile({
    redSocialId,
    usuarioId: personId,
    urlPerfil: body.urlPerfil
  });
  await assertActivePerson(profile.usuarioId);
  const updated = await repository.updateProfile(
    profile.redSocialId,
    profile.usuarioId,
    profile.urlPerfil
  );
  if (!updated) throw new HttpError(404, 'Perfil social no encontrado');
  return profileOutput(updated);
}

async function deleteProfile(redSocialId, personId) {
  if (!(await repository.deleteProfile(id(redSocialId, 'redSocialId'), id(personId, 'usuarioId')))) {
    throw new HttpError(404, 'Perfil social no encontrado');
  }
  return { mensaje: 'Perfil social eliminado' };
}

module.exports = {
  people, person, createPerson, updatePerson, deletePerson, reportPeople,
  phones, createPhone, updatePhone, deletePhone,
  socialNetworks, createSocialNetwork, updateSocialNetwork, deleteSocialNetwork,
  profiles, createProfile, updateProfile, deleteProfile
};
