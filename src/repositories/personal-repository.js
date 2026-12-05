const pool = require('../db');

const personColumns = 'id, nombres, apellidos, fecha_nacimiento, ciudad, estado';

async function listPeople() {
  const { rows } = await pool.query(
    `SELECT ${personColumns} FROM personal_management.usuario
     WHERE estado = TRUE ORDER BY id`
  );
  return rows;
}

async function findPerson(id) {
  const { rows } = await pool.query(
    `SELECT ${personColumns} FROM personal_management.usuario WHERE id = $1 AND estado = TRUE`,
    [id]
  );
  return rows[0] || null;
}

async function createPerson(person) {
  const { rows } = await pool.query(
    `INSERT INTO personal_management.usuario (nombres, apellidos, fecha_nacimiento, ciudad)
     VALUES ($1, $2, $3, $4) RETURNING ${personColumns}`,
    [person.nombres, person.apellidos, person.fechaNacimiento, person.ciudad]
  );
  return rows[0];
}

async function updatePerson(id, person) {
  const { rows } = await pool.query(
    `UPDATE personal_management.usuario
     SET nombres = $2, apellidos = $3, fecha_nacimiento = $4, ciudad = $5
     WHERE id = $1 AND estado = TRUE RETURNING ${personColumns}`,
    [id, person.nombres, person.apellidos, person.fechaNacimiento, person.ciudad]
  );
  return rows[0] || null;
}

async function deletePerson(id) {
  const { rows } = await pool.query(
    `UPDATE personal_management.usuario SET estado = FALSE
     WHERE id = $1 AND estado = TRUE RETURNING id`,
    [id]
  );
  return Boolean(rows[0]);
}

async function personDetails(id) {
  const person = await findPerson(id);
  if (!person) return null;
  const [phones, profiles] = await Promise.all([
    pool.query(
      `SELECT id, numero, tipo, activo FROM personal_management.telefono
       WHERE usuario_id = $1 ORDER BY id`,
      [id]
    ),
    pool.query(
      `SELECT r.id AS red_social_id, r.nombre AS red_social, p.url_perfil
       FROM personal_management.perfil_social p
       JOIN personal_management.red_social r ON r.id = p.red_social_id
       WHERE p.usuario_id = $1 ORDER BY r.nombre`,
      [id]
    )
  ]);
  return { ...person, telefonos: phones.rows, perfilesSociales: profiles.rows };
}

async function reportPeople() {
  const { rows } = await pool.query(
    `SELECT u.id, u.nombres, u.apellidos, u.fecha_nacimiento, u.ciudad, u.estado,
      COALESCE(t.items, '[]'::json) AS telefonos,
      COALESCE(p.items, '[]'::json) AS perfiles_sociales
     FROM personal_management.usuario u
     LEFT JOIN LATERAL (
       SELECT json_agg(json_build_object(
         'numero', x.numero, 'tipo', x.tipo, 'activo', x.activo
       ) ORDER BY x.id) AS items
       FROM personal_management.telefono x WHERE x.usuario_id = u.id
     ) t ON TRUE
     LEFT JOIN LATERAL (
       SELECT json_agg(json_build_object(
         'red_social', r.nombre, 'url_perfil', ps.url_perfil
       ) ORDER BY r.nombre) AS items
       FROM personal_management.perfil_social ps
       JOIN personal_management.red_social r ON r.id = ps.red_social_id
       WHERE ps.usuario_id = u.id
     ) p ON TRUE
     WHERE u.estado = TRUE ORDER BY u.id`
  );
  return rows;
}

async function listPhones() {
  const { rows } = await pool.query(
    'SELECT id, usuario_id, numero, tipo, activo FROM personal_management.telefono ORDER BY id'
  );
  return rows;
}

async function listPhonesByPerson(personId) {
  const { rows } = await pool.query(
    'SELECT id, usuario_id, numero, tipo, activo FROM personal_management.telefono WHERE usuario_id = $1 ORDER BY id',
    [personId]
  );
  return rows;
}

async function createPhone(phone) {
  const { rows } = await pool.query(
    `INSERT INTO personal_management.telefono (usuario_id, numero, tipo, activo)
     VALUES ($1, $2, $3, $4)
     RETURNING id, usuario_id, numero, tipo, activo`,
    [phone.usuarioId, phone.numero, phone.tipo, phone.activo]
  );
  return rows[0];
}

async function updatePhone(id, phone) {
  const { rows } = await pool.query(
    `UPDATE personal_management.telefono
     SET usuario_id = $2, numero = $3, tipo = $4, activo = $5
     WHERE id = $1 RETURNING id, usuario_id, numero, tipo, activo`,
    [id, phone.usuarioId, phone.numero, phone.tipo, phone.activo]
  );
  return rows[0] || null;
}

async function deletePhone(id) {
  const { rowCount } = await pool.query(
    'DELETE FROM personal_management.telefono WHERE id = $1',
    [id]
  );
  return rowCount > 0;
}

async function listSocialNetworks() {
  const { rows } = await pool.query(
    'SELECT id, nombre FROM personal_management.red_social ORDER BY nombre'
  );
  return rows;
}

async function createSocialNetwork(name) {
  const { rows } = await pool.query(
    'INSERT INTO personal_management.red_social (nombre) VALUES ($1) RETURNING id, nombre',
    [name]
  );
  return rows[0];
}

async function updateSocialNetwork(id, name) {
  const { rows } = await pool.query(
    'UPDATE personal_management.red_social SET nombre = $2 WHERE id = $1 RETURNING id, nombre',
    [id, name]
  );
  return rows[0] || null;
}

async function deleteSocialNetwork(id) {
  const { rowCount } = await pool.query(
    'DELETE FROM personal_management.red_social WHERE id = $1',
    [id]
  );
  return rowCount > 0;
}

async function listProfiles() {
  const { rows } = await pool.query(
    `SELECT p.red_social_id, p.usuario_id, p.url_perfil, r.nombre AS red_social
     FROM personal_management.perfil_social p
     JOIN personal_management.red_social r ON r.id = p.red_social_id
     ORDER BY p.usuario_id, r.nombre`
  );
  return rows;
}

async function listProfilesByPerson(personId) {
  const { rows } = await pool.query(
    `SELECT p.red_social_id, p.usuario_id, p.url_perfil, r.nombre AS red_social
     FROM personal_management.perfil_social p
     JOIN personal_management.red_social r ON r.id = p.red_social_id
     WHERE p.usuario_id = $1 ORDER BY r.nombre`,
    [personId]
  );
  return rows;
}

async function createProfile(profile) {
  const { rows } = await pool.query(
    `INSERT INTO personal_management.perfil_social (red_social_id, usuario_id, url_perfil)
     VALUES ($1, $2, $3)
     RETURNING red_social_id, usuario_id, url_perfil`,
    [profile.redSocialId, profile.usuarioId, profile.url]
  );
  return rows[0];
}

async function updateProfile(redSocialId, personId, url) {
  const { rows } = await pool.query(
    `UPDATE personal_management.perfil_social SET url_perfil = $3
     WHERE red_social_id = $1 AND usuario_id = $2
     RETURNING red_social_id, usuario_id, url_perfil`,
    [redSocialId, personId, url]
  );
  return rows[0] || null;
}

async function deleteProfile(redSocialId, personId) {
  const { rowCount } = await pool.query(
    'DELETE FROM personal_management.perfil_social WHERE red_social_id = $1 AND usuario_id = $2',
    [redSocialId, personId]
  );
  return rowCount > 0;
}

module.exports = {
  listPeople, findPerson, createPerson, updatePerson, deletePerson, personDetails, reportPeople,
  listPhones, listPhonesByPerson, createPhone, updatePhone, deletePhone,
  listSocialNetworks, createSocialNetwork, updateSocialNetwork, deleteSocialNetwork,
  listProfiles, listProfilesByPerson, createProfile, updateProfile, deleteProfile
};
