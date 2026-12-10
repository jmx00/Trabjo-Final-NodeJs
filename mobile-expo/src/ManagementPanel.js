import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from 'react-native';
import { requestApi, sharePeopleReport } from './api';
import DateField from './DateField';

const COLORS = {
  primary: '#176B5B',
  primaryDark: '#105246',
  background: '#F3F7F6',
  ink: '#152A32',
  muted: '#647780',
  border: '#DCE7E5',
  white: '#FFFFFF',
  danger: '#A43636'
};

const CATEGORIES = [
  { id: 'usuarios', label: 'Personas', singular: 'persona' },
  { id: 'telefonos', label: 'Teléfonos', singular: 'teléfono' },
  { id: 'redesSociales', label: 'Redes', singular: 'red social' },
  { id: 'perfilesSociales', label: 'Perfiles', singular: 'perfil social' }
];

const PHONE_TYPES = ['Celular', 'Fijo', 'Trabajo', 'Otro'];
const EMPTY_DATA = {
  usuarios: [],
  telefonos: [],
  redesSociales: [],
  perfilesSociales: []
};

function Field({ label, value, onChangeText, placeholder, keyboardType, maxLength, error, autoCapitalize }) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#8b9bb1"
        keyboardType={keyboardType}
        maxLength={maxLength}
        autoCapitalize={autoCapitalize || 'sentences'}
        autoCorrect={false}
        style={[styles.input, error && styles.inputError]}
      />
      {error ? <Text style={styles.fieldError}>{error}</Text> : null}
    </View>
  );
}

function DateInputField({ value, onChangeText, error }) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>Fecha de nacimiento</Text>
      <DateField
        value={value}
        onChangeText={onChangeText}
        style={styles.input}
        error={error}
      />
      <Text style={styles.dateHint}>Formato AAAA-MM-DD · No puede ser una fecha futura.</Text>
      {error ? <Text style={styles.fieldError}>{error}</Text> : null}
    </View>
  );
}

function ActionButton({ title, onPress, variant = 'primary', disabled = false }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={[
        styles.button,
        variant === 'secondary' && styles.buttonSecondary,
        variant === 'danger' && styles.buttonDanger,
        disabled && styles.buttonDisabled
      ]}
    >
      <Text style={[styles.buttonText, variant !== 'primary' && styles.buttonSecondaryText]}>
        {title}
      </Text>
    </Pressable>
  );
}

function SelectChips({ label, options, value, onChange, getValue, getLabel, error, emptyMessage }) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      {options.length ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          {options.map((option) => {
            const optionValue = String(getValue(option));
            const selected = String(value) === optionValue;
            return (
              <Pressable
                key={optionValue}
                onPress={() => onChange(optionValue)}
                style={[styles.choiceChip, selected && styles.choiceChipSelected]}
              >
                <Text style={[styles.choiceText, selected && styles.choiceTextSelected]}>{getLabel(option)}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : (
        <Text style={styles.mutedText}>{emptyMessage}</Text>
      )}
      {error ? <Text style={styles.fieldError}>{error}</Text> : null}
    </View>
  );
}

function personName(person) {
  return `${person.nombres} ${person.apellidos}`.trim();
}

function sameId(left, right) {
  return left !== null && left !== undefined &&
    right !== null && right !== undefined &&
    String(left) === String(right);
}

function initialValues(entity, item) {
  if (entity === 'usuarios') {
    return {
      nombres: item?.nombres || '',
      apellidos: item?.apellidos || '',
      fechaNacimiento: item?.fechaNacimiento || '',
      ciudad: item?.ciudad || ''
    };
  }
  if (entity === 'telefonos') {
    return {
      usuarioId: item ? String(item.usuarioId) : '',
      numero: item?.numero || '',
      tipo: item?.tipo || PHONE_TYPES[0],
      activo: item?.activo ?? true
    };
  }
  if (entity === 'redesSociales') return { nombre: item?.nombre || '' };
  return {
    redSocialId: item ? String(item.redSocialId) : '',
    usuarioId: item ? String(item.usuarioId) : '',
    urlPerfil: item?.urlPerfil || ''
  };
}

function validateForm(entity, form, data, editing) {
  const errors = {};
  const requiredText = (key, label) => {
    const value = typeof form[key] === 'string' ? form[key].trim() : '';
    if (!value) errors[key] = `${label} es obligatorio.`;
    else if (value.length > 120) errors[key] = `${label} admite máximo 120 caracteres.`;
  };

  if (entity === 'usuarios') {
    requiredText('nombres', 'Nombres');
    requiredText('apellidos', 'Apellidos');
    requiredText('ciudad', 'Ciudad');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(form.fechaNacimiento || '')) {
      errors.fechaNacimiento = 'Usa el formato AAAA-MM-DD.';
    } else {
      const date = new Date(`${form.fechaNacimiento}T00:00:00.000Z`);
      if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== form.fechaNacimiento) {
        errors.fechaNacimiento = 'Ingresa una fecha real.';
      } else if (form.fechaNacimiento > new Date().toISOString().slice(0, 10)) {
        errors.fechaNacimiento = 'La fecha no puede ser futura.';
      }
    }
  } else if (entity === 'telefonos') {
    const userId = Number(form.usuarioId);
    if (!Number.isSafeInteger(userId) || userId <= 0 ||
        !data.usuarios.some((person) => sameId(person.id, userId))) {
      errors.usuarioId = 'Selecciona una persona activa.';
    }
    if (!/^\+?\d{7,15}$/.test((form.numero || '').trim())) {
      errors.numero = 'Usa entre 7 y 15 dígitos; + inicial opcional.';
    }
    if (!PHONE_TYPES.includes(form.tipo)) errors.tipo = 'Selecciona un tipo permitido.';
    if (typeof form.activo !== 'boolean') errors.activo = 'Selecciona el estado del teléfono.';
  } else if (entity === 'redesSociales') {
    requiredText('nombre', 'Nombre');
  } else {
    const networkId = Number(form.redSocialId);
    const userId = Number(form.usuarioId);
    const personExists = data.usuarios.some((person) => sameId(person.id, userId));
    const networkExists = data.redesSociales.some((network) => sameId(network.id, networkId));
    if (!Number.isSafeInteger(userId) || userId <= 0 || !personExists) {
      errors.usuarioId = 'Selecciona una persona activa.';
    }
    if (!Number.isSafeInteger(networkId) || networkId <= 0 || !networkExists) {
      errors.redSocialId = 'Selecciona una red social.';
    }
    const url = (form.urlPerfil || '').trim();
    try {
      const parsed = new URL(url);
      if (!['http:', 'https:'].includes(parsed.protocol) || url.length > 2048) {
        errors.urlPerfil = 'Usa una URL http(s) de máximo 2048 caracteres.';
      }
    } catch {
      errors.urlPerfil = 'Ingresa una URL válida que comience con http:// o https://.';
    }
    if (!editing && !errors.usuarioId && !errors.redSocialId &&
        data.perfilesSociales.some((profile) =>
          sameId(profile.usuarioId, userId) && sameId(profile.redSocialId, networkId))) {
      errors.relacion = 'Esa persona ya tiene un perfil para esa red social.';
    }
  }
  return errors;
}

function requestPath(entity, item) {
  if (entity === 'usuarios') return `/api/usuarios/${item.id}`;
  if (entity === 'telefonos') return `/api/telefonos/${item.id}`;
  if (entity === 'redesSociales') return `/api/redes-sociales/${item.id}`;
  return `/api/perfiles-sociales/${item.redSocialId}/${item.usuarioId}`;
}

function requestBody(entity, form) {
  if (entity === 'usuarios') {
    return {
      nombres: form.nombres.trim(),
      apellidos: form.apellidos.trim(),
      fechaNacimiento: form.fechaNacimiento,
      ciudad: form.ciudad.trim()
    };
  }
  if (entity === 'telefonos') {
    return {
      usuarioId: Number(form.usuarioId),
      numero: form.numero.trim(),
      tipo: form.tipo,
      activo: form.activo
    };
  }
  if (entity === 'redesSociales') return { nombre: form.nombre.trim() };
  return {
    redSocialId: Number(form.redSocialId),
    usuarioId: Number(form.usuarioId),
    urlPerfil: form.urlPerfil.trim()
  };
}

function recordTitle(entity, item, data) {
  if (entity === 'usuarios') return personName(item);
  if (entity === 'telefonos') {
    const owner = data.usuarios.find((person) => person.id === item.usuarioId);
    return `${item.numero} · ${owner ? personName(owner) : `Persona ${item.usuarioId}`}`;
  }
  if (entity === 'redesSociales') return item.nombre;
  const owner = data.usuarios.find((person) => person.id === item.usuarioId);
  const network = data.redesSociales.find((value) => value.id === item.redSocialId);
  return `${network?.nombre || item.redSocial || 'Red social'} · ${owner ? personName(owner) : `Persona ${item.usuarioId}`}`;
}

export default function ManagementPanel({ token, baseUrl, reportBaseUrl }) {
  const [category, setCategory] = useState('usuarios');
  const [data, setData] = useState(EMPTY_DATA);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [editor, setEditor] = useState(null);
  const [form, setForm] = useState({});
  const [formErrors, setFormErrors] = useState({});
  const [pendingDelete, setPendingDelete] = useState(null);
  const [details, setDetails] = useState(null);

  async function loadAll(silent = false) {
    if (!token) return;
    if (!silent) setLoading(true);
    setError('');
    try {
      const [people, phones, networks, profiles] = await Promise.all([
        requestApi({ baseUrl, path: '/api/usuarios', method: 'GET', token }),
        requestApi({ baseUrl, path: '/api/telefonos', method: 'GET', token }),
        requestApi({ baseUrl, path: '/api/redes-sociales', method: 'GET', token }),
        requestApi({ baseUrl, path: '/api/perfiles-sociales', method: 'GET', token })
      ]);
      setData({
        usuarios: people.data.usuarios,
        telefonos: phones.data.telefonos,
        redesSociales: networks.data.redesSociales,
        perfilesSociales: profiles.data.perfilesSociales
      });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      if (!silent) setLoading(false);
    }
  }

  useEffect(() => {
    if (token) loadAll();
    else setData(EMPTY_DATA);
  }, [token, baseUrl]);

  const activeCategory = CATEGORIES.find((item) => item.id === category);
  const records = data[category];
  const canCreateProfile = data.usuarios.length > 0 && data.redesSociales.length > 0;
  const counts = useMemo(() => ({
    usuarios: data.usuarios.length,
    telefonos: data.telefonos.length,
    redesSociales: data.redesSociales.length,
    perfilesSociales: data.perfilesSociales.length
  }), [data]);

  function openEditor(entity, mode, item = null) {
    setEditor({ entity, mode, item });
    setForm(initialValues(entity, item));
    setFormErrors({});
    setError('');
  }

  async function saveRecord() {
    const errors = validateForm(editor.entity, form, data, editor.mode === 'edit');
    setFormErrors(errors);
    if (Object.keys(errors).length) return;

    const creating = editor.mode === 'create';
    const path = creating ? `/api/${editor.entity === 'redesSociales' ? 'redes-sociales' : editor.entity === 'perfilesSociales' ? 'perfiles-sociales' : editor.entity}` : requestPath(editor.entity, editor.item);
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await requestApi({
        baseUrl,
        path,
        method: creating ? 'POST' : 'PUT',
        body: JSON.stringify(requestBody(editor.entity, form)),
        token
      });
      setNotice(`${activeCategory.singular[0].toUpperCase()}${activeCategory.singular.slice(1)} ${creating ? 'creado' : 'actualizado'} correctamente.`);
      setEditor(null);
      await loadAll(true);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function deleteRecord() {
    const target = pendingDelete;
    if (!target) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await requestApi({
        baseUrl,
        path: requestPath(target.entity, target.item),
        method: 'DELETE',
        token
      });
      const itemCategory = CATEGORIES.find((item) => item.id === target.entity);
      setNotice(`${itemCategory.singular[0].toUpperCase()}${itemCategory.singular.slice(1)} eliminado correctamente.`);
      setPendingDelete(null);
      await loadAll(true);
    } catch (requestError) {
      setError(requestError.message);
      setPendingDelete(null);
    } finally {
      setBusy(false);
    }
  }

  async function loadDetails(person) {
    setBusy(true);
    setError('');
    try {
      const response = await requestApi({
        baseUrl,
        path: `/api/usuarios/${person.id}`,
        method: 'GET',
        token
      });
      setDetails(response.data.usuario);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function downloadReport() {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const result = await sharePeopleReport({ baseUrl: reportBaseUrl, token });
      setNotice(typeof result === 'string' && result.startsWith('Descarga')
        ? result
        : 'Reporte PDF listo para guardar o compartir.');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  function changeCategory(value) {
    setCategory(value);
    setError('');
    setNotice('');
  }

  function updateForm(key, value) {
    setForm((previous) => ({ ...previous, [key]: value }));
    setFormErrors((previous) => ({ ...previous, [key]: '', relacion: '' }));
  }

  function renderFormFields() {
    if (editor.entity === 'usuarios') {
      return (
        <>
          <Field label="Nombres" value={form.nombres} maxLength={120} onChangeText={(value) => updateForm('nombres', value)} error={formErrors.nombres} />
          <Field label="Apellidos" value={form.apellidos} maxLength={120} onChangeText={(value) => updateForm('apellidos', value)} error={formErrors.apellidos} />
          <DateInputField value={form.fechaNacimiento} onChangeText={(value) => updateForm('fechaNacimiento', value)} error={formErrors.fechaNacimiento} />
          <Field label="Ciudad" value={form.ciudad} maxLength={120} onChangeText={(value) => updateForm('ciudad', value)} error={formErrors.ciudad} />
        </>
      );
    }
    if (editor.entity === 'telefonos') {
      return (
        <>
          <SelectChips
            label="Persona"
            options={data.usuarios}
            value={form.usuarioId}
            onChange={(value) => updateForm('usuarioId', value)}
            getValue={(person) => person.id}
            getLabel={(person) => `${person.id} · ${personName(person)}`}
            error={formErrors.usuarioId}
            emptyMessage="Crea primero una persona para asignar el teléfono."
          />
          <Field label="Número (7–15 dígitos)" value={form.numero} maxLength={16} placeholder="3001234567" keyboardType="phone-pad" onChangeText={(value) => updateForm('numero', value)} error={formErrors.numero} autoCapitalize="none" />
          <SelectChips
            label="Tipo de teléfono"
            options={PHONE_TYPES}
            value={form.tipo}
            onChange={(value) => updateForm('tipo', value)}
            getValue={(type) => type}
            getLabel={(type) => type}
            error={formErrors.tipo}
            emptyMessage="Elige un tipo."
          />
          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Estado del teléfono</Text>
            <Pressable onPress={() => updateForm('activo', !form.activo)} style={[styles.stateChoice, form.activo && styles.stateChoiceActive]}>
              <Text style={[styles.stateChoiceText, form.activo && styles.stateChoiceTextActive]}>
                {form.activo ? 'Activo — pulsa para desactivar' : 'Inactivo — pulsa para activar'}
              </Text>
            </Pressable>
          </View>
        </>
      );
    }
    if (editor.entity === 'redesSociales') {
      return (
        <Field label="Nombre de la red social" value={form.nombre} maxLength={120} placeholder="Ej. LinkedIn" onChangeText={(value) => updateForm('nombre', value)} error={formErrors.nombre} />
      );
    }
    return (
      <>
        <SelectChips
          label="Red social"
          options={data.redesSociales}
          value={form.redSocialId}
          onChange={(value) => updateForm('redSocialId', value)}
          getValue={(network) => network.id}
          getLabel={(network) => network.nombre}
          error={formErrors.redSocialId}
          emptyMessage="Crea primero una red social."
        />
        <SelectChips
          label="Persona"
          options={data.usuarios}
          value={form.usuarioId}
          onChange={(value) => updateForm('usuarioId', value)}
          getValue={(person) => person.id}
          getLabel={(person) => `${person.id} · ${personName(person)}`}
          error={formErrors.usuarioId}
          emptyMessage="Crea primero una persona."
        />
        <Field label="URL del perfil" value={form.urlPerfil} maxLength={2048} placeholder="https://..." onChangeText={(value) => updateForm('urlPerfil', value)} error={formErrors.urlPerfil} autoCapitalize="none" />
        {formErrors.relacion ? <Text style={styles.fieldError}>{formErrors.relacion}</Text> : null}
      </>
    );
  }

  function renderRecord(item) {
    const detailLines = category === 'usuarios'
      ? [`${item.ciudad} · Nacimiento: ${item.fechaNacimiento}`, `Edad: ${item.edad} · ID: ${item.id}`]
      : category === 'telefonos'
        ? [`${item.tipo} · ${item.activo ? 'Activo' : 'Inactivo'} · ID: ${item.id}`]
        : category === 'redesSociales'
          ? [`ID: ${item.id}`]
          : [item.urlPerfil, `ID red: ${item.redSocialId} · ID persona: ${item.usuarioId}`];
    return (
      <View key={category === 'perfilesSociales' ? `${item.redSocialId}-${item.usuarioId}` : item.id} style={styles.recordCard}>
        <View style={styles.recordInfo}>
          <Text style={styles.recordTitle}>{recordTitle(category, item, data)}</Text>
          {detailLines.map((line) => <Text key={line} style={styles.recordDetail}>{line}</Text>)}
        </View>
        <View style={styles.recordActions}>
          {category === 'usuarios' ? (
            <ActionButton title="Ver" variant="secondary" onPress={() => loadDetails(item)} disabled={busy} />
          ) : null}
          <ActionButton title="Editar" variant="secondary" onPress={() => openEditor(category, 'edit', item)} disabled={busy} />
          <ActionButton title="Eliminar" variant="danger" onPress={() => setPendingDelete({ entity: category, item })} disabled={busy} />
        </View>
      </View>
    );
  }

  if (!token) {
    return (
      <View style={styles.container}>
        <View style={styles.card}>
          <Text style={styles.title}>Gestión protegida</Text>
          <Text style={styles.mutedText}>Inicia sesión con Google o con una cuenta verificada en la pestaña Cuenta. Esta API requiere un JWT.</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.headingRow}>
        <View style={styles.headingText}>
          <Text style={styles.title}>Gestión de personal</Text>
          <Text style={styles.mutedText}>CRUD de personas, teléfonos y perfiles sociales.</Text>
        </View>
        <ActionButton title={loading ? 'Actualizando…' : 'Actualizar'} variant="secondary" onPress={() => loadAll()} disabled={loading || busy} />
      </View>

      <View style={styles.summaryRow}>
        {CATEGORIES.map((item) => (
          <View key={item.id} style={styles.summaryCard}>
            <Text style={styles.summaryValue}>{counts[item.id]}</Text>
            <Text style={styles.summaryLabel}>{item.label}</Text>
          </View>
        ))}
      </View>

      <View style={styles.toolbar}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryRow}>
          {CATEGORIES.map((item) => (
            <Pressable
              key={item.id}
              onPress={() => changeCategory(item.id)}
              style={[styles.categoryChip, category === item.id && styles.categoryChipActive]}
            >
              <Text style={[styles.categoryText, category === item.id && styles.categoryTextActive]}>
                {item.label} ({counts[item.id]})
              </Text>
            </Pressable>
          ))}
        </ScrollView>
        <ActionButton
          title={`+ Agregar ${activeCategory.singular}`}
          onPress={() => openEditor(category, 'create')}
          disabled={loading || busy || (category === 'perfilesSociales' && !canCreateProfile)}
        />
      </View>

      <View style={styles.reportRow}>
        <Text style={styles.mutedText}>Los cambios se aplican a los datos del servidor.</Text>
        <ActionButton title="Descargar reporte PDF" variant="secondary" onPress={downloadReport} disabled={busy || loading} />
      </View>

      {error ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorTitle}>No se completó la operación</Text>
          <Text selectable style={styles.errorMessage}>{error}</Text>
        </View>
      ) : null}
      {notice ? (
        <Pressable onPress={() => setNotice('')} style={styles.noticeBox}>
          <Text style={styles.noticeText}>{notice}</Text>
          <Text style={styles.dismiss}>×</Text>
        </Pressable>
      ) : null}
      {loading ? <ActivityIndicator color={COLORS.primary} style={styles.loader} /> : null}

      {!loading && records.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyTitle}>Todavía no hay {activeCategory.label.toLowerCase()}.</Text>
          <Text style={styles.mutedText}>Usa “Agregar” para crear el primer registro.</Text>
        </View>
      ) : null}
      <View style={styles.list}>{records.map(renderRecord)}</View>

      <Modal visible={Boolean(editor)} transparent animationType="fade" onRequestClose={() => setEditor(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.modalContent}>
              <Text style={styles.modalTitle}>
                {editor?.mode === 'create' ? 'Agregar' : 'Editar'} {CATEGORIES.find((item) => item.id === editor?.entity)?.singular}
              </Text>
              <Text style={styles.mutedText}>Completa los campos. La validación se realiza antes de enviar.</Text>
              {editor ? renderFormFields() : null}
              {error ? <Text style={styles.fieldError}>{error}</Text> : null}
              <View style={styles.modalActions}>
                <ActionButton title="Cancelar" variant="secondary" onPress={() => setEditor(null)} disabled={busy} />
                <ActionButton title={busy ? 'Guardando…' : 'Guardar'} onPress={saveRecord} disabled={busy} />
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal visible={Boolean(pendingDelete)} transparent animationType="fade" onRequestClose={() => setPendingDelete(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.confirmCard}>
            <Text style={styles.modalTitle}>¿Eliminar este registro?</Text>
            <Text style={styles.mutedText}>
              {pendingDelete
                ? recordTitle(pendingDelete.entity, pendingDelete.item, data)
                : ''}
              {pendingDelete?.entity === 'usuarios' ? '. La persona se desactivará.' : '. Esta acción no se puede deshacer.'}
            </Text>
            {error ? <Text style={styles.fieldError}>{error}</Text> : null}
            <View style={styles.modalActions}>
              <ActionButton title="Cancelar" variant="secondary" onPress={() => setPendingDelete(null)} disabled={busy} />
              <ActionButton title={busy ? 'Eliminando…' : 'Confirmar eliminación'} variant="danger" onPress={deleteRecord} disabled={busy} />
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={Boolean(details)} transparent animationType="fade" onRequestClose={() => setDetails(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <ScrollView contentContainerStyle={styles.modalContent}>
              <Text style={styles.modalTitle}>{details ? personName(details) : 'Detalle de persona'}</Text>
              {details ? (
                <>
                  <Text style={styles.recordDetail}>ID: {details.id} · {details.edad} años</Text>
                  <Text style={styles.recordDetail}>Nacimiento: {details.fechaNacimiento} · Ciudad: {details.ciudad}</Text>
                  <Text style={styles.subheading}>Teléfonos</Text>
                  {details.telefonos.length
                    ? details.telefonos.map((phone) => <Text key={phone.id} style={styles.recordDetail}>{phone.numero} · {phone.tipo} · {phone.activo ? 'Activo' : 'Inactivo'}</Text>)
                    : <Text style={styles.recordDetail}>Sin teléfonos registrados.</Text>}
                  <Text style={styles.subheading}>Perfiles sociales</Text>
                  {details.perfilesSociales.length
                    ? details.perfilesSociales.map((profile) => <Text key={`${profile.red_social_id}-${profile.url_perfil}`} style={styles.recordDetail}>{profile.red_social}: {profile.url_perfil}</Text>)
                    : <Text style={styles.recordDetail}>Sin perfiles registrados.</Text>}
                </>
              ) : null}
              <ActionButton title="Cerrar" variant="secondary" onPress={() => setDetails(null)} />
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 12 },
  headingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  headingText: { flex: 1 },
  title: { color: COLORS.ink, fontSize: 20, fontWeight: '800' },
  mutedText: { color: COLORS.muted, fontSize: 12, lineHeight: 18, marginTop: 4 },
  summaryRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  summaryCard: { flexGrow: 1, flexBasis: 105, backgroundColor: COLORS.white, borderRadius: 12, borderWidth: 1, borderColor: COLORS.border, padding: 12 },
  summaryValue: { color: COLORS.primary, fontWeight: '900', fontSize: 20 },
  summaryLabel: { color: COLORS.muted, fontSize: 11, marginTop: 3 },
  toolbar: { gap: 10 },
  categoryRow: { gap: 7, paddingVertical: 2 },
  categoryChip: { borderWidth: 1, borderColor: COLORS.border, backgroundColor: COLORS.white, borderRadius: 18, paddingHorizontal: 12, paddingVertical: 8 },
  categoryChipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  categoryText: { color: COLORS.muted, fontSize: 11, fontWeight: '700' },
  categoryTextActive: { color: COLORS.white },
  reportRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 },
  card: { backgroundColor: COLORS.white, borderRadius: 14, padding: 16, borderWidth: 1, borderColor: COLORS.border },
  button: { minHeight: 40, flexGrow: 1, flexBasis: 100, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.primary, borderRadius: 9, paddingHorizontal: 12, paddingVertical: 9 },
  buttonSecondary: { backgroundColor: '#E8F3F0', borderWidth: 1, borderColor: '#CDE4DD' },
  buttonDanger: { backgroundColor: '#F9EAEA', borderWidth: 1, borderColor: '#F0D0D0' },
  buttonDisabled: { opacity: 0.5 },
  buttonText: { color: COLORS.white, fontWeight: '800', fontSize: 12, textAlign: 'center' },
  buttonSecondaryText: { color: COLORS.primaryDark },
  errorBox: { borderRadius: 10, padding: 12, backgroundColor: '#FFF2F0', borderWidth: 1, borderColor: '#F0D2CB' },
  errorTitle: { color: COLORS.danger, fontWeight: '800', fontSize: 13 },
  errorMessage: { color: COLORS.ink, fontSize: 12, lineHeight: 18, marginTop: 5 },
  noticeBox: { flexDirection: 'row', padding: 12, borderRadius: 10, backgroundColor: '#EDF8F2', borderWidth: 1, borderColor: '#C6E8D4' },
  noticeText: { flex: 1, color: COLORS.primaryDark, fontSize: 12, lineHeight: 18 },
  dismiss: { marginLeft: 8, color: COLORS.primaryDark, fontSize: 18, lineHeight: 18 },
  loader: { marginVertical: 10 },
  emptyState: { alignItems: 'center', padding: 25, borderWidth: 1, borderColor: COLORS.border, borderRadius: 12, borderStyle: 'dashed', backgroundColor: COLORS.white },
  emptyTitle: { color: COLORS.ink, fontWeight: '800', fontSize: 14 },
  list: { gap: 9 },
  recordCard: { backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.border, borderRadius: 12, padding: 13, gap: 10 },
  recordInfo: { gap: 3 },
  recordTitle: { color: COLORS.ink, fontWeight: '800', fontSize: 14 },
  recordDetail: { color: COLORS.muted, fontSize: 11, lineHeight: 17 },
  recordActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  field: { marginTop: 13 },
  fieldLabel: { color: COLORS.ink, fontSize: 12, fontWeight: '700', marginBottom: 6 },
  input: { minHeight: 44, borderWidth: 1, borderColor: COLORS.border, borderRadius: 9, paddingHorizontal: 11, paddingVertical: 9, color: COLORS.ink, backgroundColor: '#FBFDFC', fontSize: 14 },
  inputError: { borderColor: COLORS.danger },
  fieldError: { color: COLORS.danger, fontSize: 11, lineHeight: 16, marginTop: 4 },
  dateHint: { color: COLORS.muted, fontSize: 10, lineHeight: 15, marginTop: 4 },
  chipRow: { flexDirection: 'row', gap: 7, paddingVertical: 3 },
  choiceChip: { borderWidth: 1, borderColor: COLORS.border, backgroundColor: COLORS.white, borderRadius: 18, paddingHorizontal: 11, paddingVertical: 8 },
  choiceChipSelected: { borderColor: COLORS.primary, backgroundColor: '#E8F3F0' },
  choiceText: { color: COLORS.muted, fontWeight: '700', fontSize: 11 },
  choiceTextSelected: { color: COLORS.primaryDark },
  stateChoice: { borderRadius: 9, borderWidth: 1, borderColor: COLORS.border, padding: 12, backgroundColor: '#F3F5F6' },
  stateChoiceActive: { borderColor: '#CDE4DD', backgroundColor: '#E8F3F0' },
  stateChoiceText: { color: COLORS.muted, fontWeight: '700', fontSize: 12 },
  stateChoiceTextActive: { color: COLORS.primaryDark },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(10, 25, 30, 0.5)', justifyContent: 'center', alignItems: 'center', padding: 16 },
  modalCard: { width: '100%', maxWidth: 560, maxHeight: '90%', backgroundColor: COLORS.white, borderRadius: 16, overflow: 'hidden' },
  confirmCard: { width: '100%', maxWidth: 440, backgroundColor: COLORS.white, borderRadius: 16, padding: 18 },
  modalContent: { padding: 18, paddingBottom: 22 },
  modalTitle: { color: COLORS.ink, fontWeight: '900', fontSize: 18 },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', flexWrap: 'wrap', gap: 9, marginTop: 20 },
  subheading: { color: COLORS.ink, fontSize: 13, fontWeight: '800', marginTop: 15, marginBottom: 4 }
});
