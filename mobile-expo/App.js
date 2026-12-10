import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions
} from 'react-native';
import { endpoints, services } from './src/endpoints';
import { requestApi, sharePeopleReport } from './src/api';
import * as Storage from './src/storage';
import ManagementPanel from './src/ManagementPanel';

const DEFAULT_URLS = Object.fromEntries(services.map(({ id, url }) => [id, url]));
const NATIVE_OAUTH_REDIRECT_URI = 'backendpersonal://oauth';
const ANDROID_DOWNLOAD_URL = 'https://expo.dev/artifacts/eas/7gtnwy0jZx0lQcGCc2uuBS-2n2oGgVq3ToRwVRC1f1s.apk';
const TABS = [
  { id: 'account', label: 'Cuenta', icon: '○' },
  { id: 'management', label: 'Gestión', icon: '▦' },
  { id: 'services', label: 'Servicios', icon: '◇' },
  { id: 'explorer', label: 'Endpoints', icon: '⌘' }
];

function validEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

function registrationPasswordError(value) {
  if (value.length < 8 || !/[a-z]/.test(value) || !/[A-Z]/.test(value) || !/[0-9]/.test(value)) {
    return 'La contraseña debe tener mínimo 8 caracteres, una mayúscula, una minúscula y un número.';
  }
  return '';
}

function Button({ title, onPress, variant = 'primary', disabled = false, compact = false }) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.button,
        variant === 'secondary' && styles.buttonSecondary,
        variant === 'danger' && styles.buttonDanger,
        compact && styles.buttonCompact,
        disabled && styles.buttonDisabled
      ]}
    >
      <Text style={[styles.buttonText, variant !== 'primary' && styles.buttonSecondaryText]}>
        {title}
      </Text>
    </Pressable>
  );
}

function Field({ label, value, onChangeText, placeholder, secureTextEntry, keyboardType, multiline, autoCapitalize }) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#8b9bb1"
        secureTextEntry={secureTextEntry}
        keyboardType={keyboardType}
        multiline={multiline}
        autoCapitalize={autoCapitalize || 'sentences'}
        autoCorrect={false}
        style={[styles.input, multiline && styles.multilineInput]}
      />
    </View>
  );
}

function SectionTitle({ title, subtitle }) {
  return (
    <View style={styles.sectionTitle}>
      <Text style={styles.sectionHeading}>{title}</Text>
      {subtitle ? <Text style={styles.mutedText}>{subtitle}</Text> : null}
    </View>
  );
}

function formatResponse(data) {
  if (Array.isArray(data)) return data.map(formatResponse);
  if (data && typeof data === 'object') {
    return Object.fromEntries(Object.entries(data).map(([key, value]) => [
      key,
      key.toLowerCase().includes('token') ? '[oculto]' : formatResponse(value)
    ]));
  }
  return data;
}

function StatusBox({ result, error }) {
  if (!result && !error) return null;
  return (
    <View style={[styles.resultBox, error ? styles.errorBox : styles.successBox]}>
      <Text style={[styles.resultTitle, error ? styles.errorText : styles.successText]}>
        {error ? 'No se completó la solicitud' : `Respuesta HTTP ${result.status}`}
      </Text>
      <Text selectable style={styles.resultBody}>
        {error || (typeof result.data === 'string' ? result.data : JSON.stringify(formatResponse(result.data), null, 2))}
      </Text>
    </View>
  );
}

export default function App() {
  const { width } = useWindowDimensions();
  const isMobileLayout = width < 680;
  const [tab, setTab] = useState('account');
  const [urls, setUrls] = useState(DEFAULT_URLS);
  const [urlDraft, setUrlDraft] = useState(DEFAULT_URLS);
  const [token, setToken] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [authResult, setAuthResult] = useState(null);
  const [authError, setAuthError] = useState('');
  const [selectedService, setSelectedService] = useState('auth');
  const [selectedEndpoint, setSelectedEndpoint] = useState(endpoints[0]);
  const [path, setPath] = useState(endpoints[0].path);
  const [body, setBody] = useState(endpoints[0].body);
  const [apiResult, setApiResult] = useState(null);
  const [apiError, setApiError] = useState('');
  const [busy, setBusy] = useState('');
  const [notice, setNotice] = useState('');
  const oauthExchangeInProgress = useRef(false);

  useEffect(() => {
    let active = true;
    Promise.all([
      Storage.getItemAsync('backend_personal_token'),
      Storage.getItemAsync('backend_personal_urls')
    ]).then(([savedToken, savedUrls]) => {
      if (!active) return;
      if (savedToken) setToken(savedToken);
      if (savedUrls) {
        const parsed = JSON.parse(savedUrls);
        const nextUrls = { ...DEFAULT_URLS, ...parsed };
        setUrls(nextUrls);
        setUrlDraft(nextUrls);
      }
    }).catch((error) => {
      if (active) setNotice(`No se pudo leer la configuración segura: ${error.message}`);
    });
    return () => { active = false; };
  }, []);

  const visibleEndpoints = useMemo(
    () => endpoints.filter((endpoint) => endpoint.service === selectedService),
    [selectedService]
  );

  function chooseService(serviceId) {
    setSelectedService(serviceId);
    const first = endpoints.find((endpoint) => endpoint.service === serviceId);
    if (first) {
      setSelectedEndpoint(first);
      setPath(first.path);
      setBody(first.body);
      setApiResult(null);
      setApiError('');
    }
  }

  function chooseEndpoint(endpoint) {
    setSelectedEndpoint(endpoint);
    setPath(endpoint.path);
    setBody(endpoint.body);
    setApiResult(null);
    setApiError('');
  }

  async function saveToken(nextToken) {
    await Storage.setItemAsync('backend_personal_token', nextToken);
    setToken(nextToken);
  }

  async function saveUrls() {
    const validated = {};
    for (const service of services) {
      const value = urlDraft[service.id].trim().replace(/\/+$/, '');
      let parsed;
      try {
        parsed = new URL(value);
      } catch {
        throw new Error(`La URL de ${service.name} no es válida.`);
      }
      if (!['https:', 'http:'].includes(parsed.protocol) || parsed.pathname !== '/' ||
          parsed.search || parsed.hash) {
        throw new Error(`La URL de ${service.name} debe ser solo el dominio base HTTP(S), sin ruta.`);
      }
      validated[service.id] = value;
    }
    await Storage.setItemAsync('backend_personal_urls', JSON.stringify(validated));
    setUrls(validated);
    setUrlDraft(validated);
    setNotice('URLs guardadas de forma segura en este dispositivo.');
  }

  async function callAuth(pathSuffix, method, requestBody, { saveLogin = false } = {}) {
    setBusy('auth');
    setAuthError('');
    setAuthResult(null);
    try {
      const response = await requestApi({
        baseUrl: urls.auth,
        path: `/api/auth/${pathSuffix}`,
        method,
        body: requestBody,
        token: pathSuffix === 'perfil' ? token : ''
      });
      if (saveLogin && response.data.token) await saveToken(response.data.token);
      setAuthResult(response);
      return response;
    } catch (error) {
      let message = error.message;
      if (pathSuffix === 'registro' && error.status === 409) {
        message += '\n\nEse correo ya tiene una cuenta. No vuelvas a registrarlo: pulsa “Reenviar código” o inicia sesión si ya fue verificado.';
      } else if (pathSuffix === 'registro' && error.status === 502) {
        message += '\n\nLa cuenta pudo haberse guardado, pero falló el correo. No intentes registrarla otra vez: pulsa “Reenviar código”.';
      }
      setAuthError(message);
      return null;
    } finally {
      setBusy('');
    }
  }

  async function submitLogin() {
    if (!validEmail(email)) {
      setAuthResult(null);
      setAuthError('Escribe un correo válido.');
      return;
    }
    if (!password) {
      setAuthResult(null);
      setAuthError('Escribe tu contraseña.');
      return;
    }
    await callAuth('login', 'POST', JSON.stringify({ correo: email, password }), { saveLogin: true });
  }

  async function submitRegister() {
    if (!name.trim()) {
      setAuthResult(null);
      setAuthError('Escribe tu nombre para crear la cuenta.');
      return;
    }
    if (!validEmail(email)) {
      setAuthResult(null);
      setAuthError('Escribe un correo válido para recibir el código de verificación.');
      return;
    }
    const passwordError = registrationPasswordError(password);
    if (passwordError) {
      setAuthResult(null);
      setAuthError(passwordError);
      return;
    }
    await callAuth('registro', 'POST', JSON.stringify({ correo: email.trim(), password, nombre: name.trim() }));
  }

  async function submitVerify() {
    if (!validEmail(email)) {
      setAuthResult(null);
      setAuthError('Escribe el mismo correo con el que te registraste.');
      return;
    }
    if (!/^\d{6}$/.test(code.trim())) {
      setAuthResult(null);
      setAuthError('El código de verificación debe tener exactamente 6 dígitos.');
      return;
    }
    await callAuth('verificar', 'POST', JSON.stringify({ correo: email, codigo: code }));
  }

  async function submitResend() {
    if (!validEmail(email)) {
      setAuthResult(null);
      setAuthError('Escribe un correo válido para reenviar la verificación.');
      return;
    }
    await callAuth('reenviar-verificacion', 'POST', JSON.stringify({ correo: email.trim() }));
  }

  async function completeOAuthLogin(oauthCode) {
    if (oauthExchangeInProgress.current) return;
    oauthExchangeInProgress.current = true;
    setBusy('auth');
    setAuthError('');
    setAuthResult(null);
    try {
      const response = await requestApi({
        baseUrl: urls.auth,
        path: '/api/auth/oauth/token',
        method: 'POST',
        body: JSON.stringify({ codigo: oauthCode })
      });
      if (!response.data.token) throw new Error('El servicio no devolvió una sesión válida.');
      await saveToken(response.data.token);
      setNotice('¡Listo! Iniciaste sesión. Ya puedes usar Gestión.');
    } catch (error) {
      setAuthError(`No se pudo completar el inicio de sesión: ${error.message}`);
    } finally {
      oauthExchangeInProgress.current = false;
      setBusy('');
    }
  }

  async function openAndroidDownload() {
    try {
      await Linking.openURL(ANDROID_DOWNLOAD_URL);
    } catch (error) {
      setAuthError(`No se pudo abrir el enlace de descarga: ${error instanceof Error ? error.message : 'error desconocido'}`);
    }
  }

  function handleOAuthReturn(url) {
    let callback;
    try {
      callback = new URL(url);
    } catch {
      return;
    }
    if (callback.protocol !== 'backendpersonal:' || callback.hostname !== 'oauth') return;
    const oauthCode = callback.searchParams.get('codigo');
    const oauthError = callback.searchParams.get('error');
    if (oauthError) {
      setAuthError(`No se pudo completar el inicio de sesión: ${oauthError}`);
    } else if (oauthCode) {
      void completeOAuthLogin(oauthCode);
    }
  }

  function handleWebOAuthReturn() {
    const callbackUrl = new URL(window.location.href);
    const oauthCode = callbackUrl.searchParams.get('oauth_code');
    const oauthError = callbackUrl.searchParams.get('oauth_error');
    if (!oauthCode && !oauthError) return;

    callbackUrl.searchParams.delete('oauth_code');
    callbackUrl.searchParams.delete('oauth_error');
    window.history.replaceState(null, '', `${callbackUrl.pathname}${callbackUrl.search}${callbackUrl.hash}`);
    if (oauthError) setAuthError(`No se pudo completar el inicio de sesión: ${oauthError}`);
    else void completeOAuthLogin(oauthCode);
  }

  async function openOAuth(provider) {
    try {
      const startUrl = new URL(`${urls.auth}/api/auth/${provider}`);
      if (Platform.OS === 'web') {
        startUrl.searchParams.set('app_origin', window.location.origin);
        window.location.assign(startUrl.toString());
      } else {
        startUrl.searchParams.set('redirect_uri', NATIVE_OAUTH_REDIRECT_URI);
        await Linking.openURL(startUrl.toString());
        setNotice(`Completa el ingreso con ${provider}; al terminar volverás a la app automáticamente.`);
      }
    } catch (error) {
      setAuthError(`No se pudo abrir el navegador: ${error.message}`);
    }
  }

  useEffect(() => {
    if (Platform.OS === 'web') {
      handleWebOAuthReturn();
      return;
    }

    const subscription = Linking.addEventListener('url', ({ url }) => handleOAuthReturn(url));
    Linking.getInitialURL().then((url) => {
      if (url) handleOAuthReturn(url);
    }).catch((error) => {
      setAuthError(`No se pudo leer el retorno del inicio de sesión: ${error.message}`);
    });
    return () => subscription.remove();
  }, [urls.auth]);

  async function loadProfile() {
    await callAuth('perfil', 'GET');
  }

  async function logout() {
    await Storage.deleteItemAsync('backend_personal_token');
    setToken('');
    setAuthResult(null);
    setNotice('Sesión cerrada y token eliminado del dispositivo.');
  }

  async function runEndpoint() {
    setBusy('api');
    setApiError('');
    setApiResult(null);
    try {
      if (!path.startsWith('/') || path.startsWith('//')) {
        throw new Error('La ruta debe comenzar con / y ser relativa al dominio.');
      }
      if (selectedEndpoint.browser) {
        await Linking.openURL(`${urls[selectedService]}${path}`);
        setApiResult({ status: 'Navegador abierto', data: 'Completa el inicio de sesión en el navegador y canjea el código temporal en la pestaña Cuenta.' });
        return;
      }
      if (selectedService === 'reports' && path.split('?')[0] === '/api/reportes/personas' && selectedEndpoint.method === 'GET') {
        if (!token) throw new Error('Inicia sesión primero; el reporte requiere un JWT.');
        const uri = await sharePeopleReport({ baseUrl: urls.reports, token });
        setApiResult({ status: 200, data: `PDF listo para guardar o compartir: ${uri}` });
        return;
      }
      const response = await requestApi({
        baseUrl: urls[selectedService],
        path,
        method: selectedEndpoint.method,
        body,
        token: selectedEndpoint.protected ? token : ''
      });
      if (selectedEndpoint.title === 'Iniciar sesión' && response.data.token) {
        await saveToken(response.data.token);
        setNotice('Sesión iniciada. El JWT quedó guardado de forma segura.');
      }
      if (selectedEndpoint.title === 'Canjear código OAuth' && response.data.token) {
        await saveToken(response.data.token);
        setNotice('Código OAuth canjeado; el JWT quedó guardado de forma segura.');
      }
      setApiResult(response);
    } catch (error) {
      setApiError(error.message);
    } finally {
      setBusy('');
    }
  }

  async function checkService(service) {
    setNotice('');
    setBusy(service.id);
    try {
      const response = await requestApi({ baseUrl: urls[service.id], path: '/', method: 'GET', body: '', token: '' });
      setNotice(`${service.name}: ${JSON.stringify(response.data)}`);
    } catch (error) {
      setNotice(`${service.name}: ${error.message}`);
    } finally {
      setBusy('');
    }
  }

  function renderAccount() {
    return (
      <>
        <SectionTitle title="Acceso a tu cuenta" subtitle="Registro, verificación, login y OAuth" />
        {Platform.OS === 'web' ? (
          <View style={styles.card}>
            <Text style={styles.cardHeading}>¿Quieres instalar la app?</Text>
            <Text style={styles.mutedText}>Descarga la versión para Android desde este enlace.</Text>
            <Button title="Descargar APK para Android" variant="secondary" onPress={openAndroidDownload} />
          </View>
        ) : null}
        <View style={styles.card}>
          <Field label="Nombre (para registrarte)" value={name} onChangeText={setName} placeholder="Tu nombre" />
          <Field label="Correo" value={email} onChangeText={setEmail} placeholder="nombre@ejemplo.com" keyboardType="email-address" autoCapitalize="none" />
          <Field label="Contraseña" value={password} onChangeText={setPassword} placeholder="Mínimo 8 caracteres, mayúscula, minúscula y número" secureTextEntry autoCapitalize="none" />
          <View style={styles.buttonRow}>
            <Button title="Iniciar sesión" onPress={submitLogin} disabled={Boolean(busy)} />
            <Button title="Crear cuenta" variant="secondary" onPress={submitRegister} disabled={Boolean(busy)} />
          </View>
          <View style={styles.divider} />
          <Field label="Código de verificación (6 dígitos)" value={code} onChangeText={setCode} placeholder="123456" keyboardType="number-pad" autoCapitalize="none" />
          <View style={styles.buttonRow}>
            <Button title="Verificar correo" onPress={submitVerify} disabled={Boolean(busy)} />
            <Button title="Reenviar código" variant="secondary" onPress={submitResend} disabled={Boolean(busy)} />
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardHeading}>Ingreso social</Text>
          <Text style={styles.mutedText}>Continúa con tu proveedor. Al autorizar, volverás aquí con la sesión iniciada automáticamente.</Text>
          <View style={styles.buttonRow}>
            <Button title="Continuar con Google" variant="secondary" onPress={() => openOAuth('google')} />
            <Button title="Continuar con Facebook" variant="secondary" onPress={() => openOAuth('facebook')} />
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardHeading}>Sesión</Text>
          <Text style={styles.mutedText}>{token ? 'Sesión iniciada en este dispositivo.' : 'No hay una sesión activa.'}</Text>
          <View style={styles.buttonRow}>
            <Button title="Consultar mi perfil" variant="secondary" onPress={loadProfile} disabled={!token || Boolean(busy)} />
            <Button title="Cerrar sesión" variant="danger" onPress={logout} disabled={!token || Boolean(busy)} />
          </View>
        </View>
        {busy === 'auth' ? <ActivityIndicator color={COLORS.primary} /> : null}
        {authError.includes('falló el correo') ? (
          <Text style={styles.helperText}>Para reenviarlo: mantén el mismo correo en el campo Correo y pulsa “Reenviar código”.</Text>
        ) : null}
        <StatusBox result={authResult} error={authError} />
      </>
    );
  }

  function renderServices() {
    return (
      <>
        <SectionTitle title="Servicios desplegados" subtitle="Comprueba el estado o cambia la URL base si tus dominios son distintos." />
        {services.map((service) => (
          <View key={service.id} style={styles.card}>
            <Text style={styles.cardHeading}>{service.name}</Text>
            <Field
              label="URL base HTTPS"
              value={urlDraft[service.id]}
              onChangeText={(value) => setUrlDraft((previous) => ({ ...previous, [service.id]: value }))}
              placeholder="https://tu-servicio.onrender.com"
              autoCapitalize="none"
            />
            <Button title={busy === service.id ? 'Consultando…' : 'Probar GET /'} variant="secondary" onPress={() => checkService(service)} disabled={Boolean(busy)} />
          </View>
        ))}
        <Button title="Guardar URLs" onPress={() => saveUrls().catch((error) => setNotice(error.message))} disabled={Boolean(busy)} />
        <Text style={styles.helperText}>
          {Platform.OS === 'web'
            ? 'En web, el JWT y las URLs se guardan en el almacenamiento local de este navegador. Cierra sesión al terminar y no uses un equipo público.'
            : 'El JWT y las URLs se almacenan de forma segura en el dispositivo.'}
          {' '}No pegues secretos en capturas.
        </Text>
      </>
    );
  }

  function renderExplorer() {
    return (
      <>
        <SectionTitle title="Explorador de endpoints" subtitle="Selecciona una ruta. Los IDs de ejemplo se pueden editar; las rutas protegidas usan tu JWT." />
        <View style={styles.segmentRow}>
          {services.map((service) => (
            <Pressable
              key={service.id}
              onPress={() => chooseService(service.id)}
              style={[styles.segment, selectedService === service.id && styles.segmentActive]}
            >
              <Text style={[styles.segmentText, selectedService === service.id && styles.segmentTextActive]}>{service.name}</Text>
            </Pressable>
          ))}
        </View>
        <View style={styles.endpointList}>
          <Text style={styles.fieldLabel}>RUTAS {visibleEndpoints.length}</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.endpointChips}>
            {visibleEndpoints.map((endpoint, index) => (
              <Pressable
                key={`${endpoint.method}-${endpoint.path}-${index}`}
                onPress={() => chooseEndpoint(endpoint)}
                style={[styles.endpointChip, selectedEndpoint === endpoint && styles.endpointChipSelected]}
              >
                <Text style={[styles.methodBadge, endpoint.method === 'GET' ? styles.getBadge : endpoint.method === 'POST' ? styles.postBadge : endpoint.method === 'DELETE' ? styles.deleteBadge : styles.putBadge]}>
                  {endpoint.method}
                </Text>
                <Text numberOfLines={1} style={styles.endpointChipText}>{endpoint.title}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
        <View style={styles.card}>
          <Text style={styles.cardHeading}>{selectedEndpoint.title}</Text>
          <Text style={styles.mutedText}>
            {selectedEndpoint.method} · {selectedEndpoint.protected ? 'Requiere JWT' : 'Pública'}
          </Text>
          {selectedEndpoint.protected && !token ? (
            <Text style={styles.warningText}>Inicia sesión desde Cuenta para usar esta ruta protegida.</Text>
          ) : null}
          <Field label="Ruta (relativa a la URL base)" value={path} onChangeText={setPath} placeholder="/api/usuarios" autoCapitalize="none" />
          {selectedEndpoint.method !== 'GET' && selectedEndpoint.method !== 'DELETE' ? (
            <Field label="Cuerpo JSON" value={body} onChangeText={setBody} placeholder='{"campo":"valor"}' multiline autoCapitalize="none" />
          ) : null}
          <Button
            title={busy === 'api' ? 'Enviando…' : selectedEndpoint.browser ? 'Abrir en navegador' : 'Enviar solicitud'}
            onPress={runEndpoint}
            disabled={Boolean(busy)}
          />
        </View>
        {busy === 'api' ? <ActivityIndicator color={COLORS.primary} /> : null}
        <StatusBox result={apiResult} error={apiError} />
      </>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.header}>
          <View>
            <Text style={styles.brand}>PERSONAL API</Text>
            <Text style={styles.headerTitle}>Panel móvil</Text>
          </View>
          <View style={[styles.sessionPill, token ? styles.sessionOn : styles.sessionOff]}>
            <Text style={[styles.sessionText, token ? styles.sessionTextOn : styles.sessionTextOff]}>{token ? 'CONECTADO' : 'SIN SESIÓN'}</Text>
          </View>
        </View>
        {!isMobileLayout ? (
          <View style={styles.tabBar}>
            {TABS.map((item) => (
              <Pressable key={item.id} onPress={() => setTab(item.id)} style={[styles.tab, tab === item.id && styles.tabActive]}>
                <Text style={[styles.tabText, tab === item.id && styles.tabTextActive]}>{item.label}</Text>
              </Pressable>
            ))}
          </View>
        ) : null}
        {notice ? (
          <Pressable onPress={() => setNotice('')} style={styles.notice}>
            <Text style={styles.noticeText}>{notice}</Text>
            <Text style={styles.dismiss}>×</Text>
          </Pressable>
        ) : null}
        <ScrollView
          style={styles.mainScroll}
          contentContainerStyle={[styles.content, isMobileLayout && styles.mobileContent]}
          keyboardShouldPersistTaps="handled"
        >
          {tab === 'account'
            ? renderAccount()
            : tab === 'management'
              ? <ManagementPanel token={token} baseUrl={urls.management} reportBaseUrl={urls.reports} />
              : tab === 'services'
                ? renderServices()
                : renderExplorer()}
          <Text style={styles.footer}>Backend Personal · Expo · Las operaciones de escritura modifican los datos reales del servicio.</Text>
        </ScrollView>
        {isMobileLayout ? (
          <View style={styles.mobileTabBar}>
            {TABS.map((item) => {
              const active = tab === item.id;
              return (
                <Pressable
                  key={item.id}
                  accessibilityRole="button"
                  accessibilityLabel={item.label}
                  accessibilityState={{ selected: active }}
                  onPress={() => setTab(item.id)}
                  style={styles.mobileTab}
                >
                  <View style={[styles.mobileTabIcon, active && styles.mobileTabIconActive]}>
                    <Text style={[styles.mobileTabIconText, active && styles.mobileTabIconTextActive]}>{item.icon}</Text>
                  </View>
                  <Text style={[styles.mobileTabText, active && styles.mobileTabTextActive]}>{item.label}</Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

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

const styles = StyleSheet.create({
  flex: { flex: 1 },
  safeArea: { flex: 1, backgroundColor: COLORS.background },
  header: { width: '100%', maxWidth: 760, alignSelf: 'center', paddingHorizontal: 20, paddingTop: 16, paddingBottom: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brand: { color: COLORS.primary, fontSize: 11, fontWeight: '800', letterSpacing: 1.7 },
  headerTitle: { color: COLORS.ink, fontSize: 24, fontWeight: '800', marginTop: 2 },
  sessionPill: { borderRadius: 20, paddingHorizontal: 10, paddingVertical: 6 },
  sessionOn: { backgroundColor: '#D9F0E7' },
  sessionOff: { backgroundColor: '#E8ECEF' },
  sessionText: { fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },
  sessionTextOn: { color: COLORS.primaryDark },
  sessionTextOff: { color: COLORS.muted },
  tabBar: { width: '100%', maxWidth: 760, alignSelf: 'center', flexDirection: 'row', paddingHorizontal: 14, borderBottomWidth: 1, borderColor: COLORS.border },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 12, borderBottomWidth: 2, borderBottomColor: 'transparent' },
  tabActive: { borderBottomColor: COLORS.primary },
  tabText: { color: COLORS.muted, fontWeight: '700', fontSize: 13 },
  tabTextActive: { color: COLORS.primary },
  mainScroll: { flex: 1 },
  content: { width: '100%', maxWidth: 760, alignSelf: 'center', padding: 16, paddingBottom: 36 },
  mobileContent: { paddingHorizontal: 14, paddingTop: 16, paddingBottom: 24 },
  mobileTabBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingHorizontal: 6,
    paddingTop: 8,
    paddingBottom: Platform.OS === 'ios' ? 22 : 8
  },
  mobileTab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3, minHeight: 48 },
  mobileTabIcon: { width: 30, height: 25, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  mobileTabIconActive: { backgroundColor: '#DDF1EC' },
  mobileTabIconText: { color: COLORS.muted, fontSize: 19, lineHeight: 22, fontWeight: '700' },
  mobileTabIconTextActive: { color: COLORS.primary },
  mobileTabText: { color: COLORS.muted, fontSize: 10, fontWeight: '700' },
  mobileTabTextActive: { color: COLORS.primaryDark },
  sectionTitle: { marginBottom: 14 },
  sectionHeading: { fontSize: 20, color: COLORS.ink, fontWeight: '800' },
  mutedText: { fontSize: 13, lineHeight: 19, color: COLORS.muted, marginTop: 4 },
  card: { backgroundColor: COLORS.white, borderRadius: 16, padding: 16, marginBottom: 14, borderWidth: 1, borderColor: COLORS.border },
  cardHeading: { fontSize: 16, fontWeight: '800', color: COLORS.ink, marginBottom: 4 },
  field: { marginTop: 12 },
  fieldLabel: { color: COLORS.ink, fontSize: 12, fontWeight: '700', marginBottom: 6 },
  input: { minHeight: 46, borderWidth: 1, borderColor: COLORS.border, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, color: COLORS.ink, backgroundColor: '#FBFDFC', fontSize: 14 },
  multilineInput: { minHeight: 130, textAlignVertical: 'top', fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace', fontSize: 12 },
  buttonRow: { flexDirection: 'row', gap: 8, marginTop: 12, flexWrap: 'wrap' },
  button: { minHeight: 44, flexGrow: 1, flexBasis: 130, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10, backgroundColor: COLORS.primary, marginTop: 12 },
  buttonCompact: { flexGrow: 0, flexBasis: 'auto', minHeight: 36, marginTop: 0 },
  buttonSecondary: { backgroundColor: '#E8F3F0', borderWidth: 1, borderColor: '#CDE4DD' },
  buttonDanger: { backgroundColor: '#F9EAEA', borderWidth: 1, borderColor: '#F0D0D0' },
  buttonDisabled: { opacity: 0.5 },
  buttonText: { color: COLORS.white, fontWeight: '800', fontSize: 13, textAlign: 'center' },
  buttonSecondaryText: { color: COLORS.primaryDark },
  divider: { height: 1, backgroundColor: COLORS.border, marginTop: 18 },
  resultBox: { borderRadius: 12, padding: 14, marginBottom: 12, borderWidth: 1 },
  successBox: { backgroundColor: '#EDF8F2', borderColor: '#C6E8D4' },
  errorBox: { backgroundColor: '#FFF2F0', borderColor: '#F0D2CB' },
  resultTitle: { fontWeight: '800', marginBottom: 7 },
  successText: { color: COLORS.primaryDark },
  errorText: { color: COLORS.danger },
  resultBody: { color: COLORS.ink, fontSize: 12, lineHeight: 18, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' },
  notice: { marginHorizontal: 16, marginTop: 10, padding: 12, borderRadius: 10, backgroundColor: '#FFF7E5', borderWidth: 1, borderColor: '#F1DEB2', flexDirection: 'row', alignItems: 'flex-start' },
  noticeText: { flex: 1, color: '#684D12', fontSize: 12, lineHeight: 18 },
  dismiss: { marginLeft: 8, color: '#684D12', fontSize: 18, lineHeight: 18 },
  helperText: { marginTop: 12, color: COLORS.muted, fontSize: 12, lineHeight: 18 },
  warningText: { color: '#8B5D12', backgroundColor: '#FFF7E5', padding: 10, borderRadius: 8, marginTop: 10, fontSize: 12 },
  segmentRow: { flexDirection: 'row', gap: 6, marginBottom: 12 },
  segment: { flex: 1, paddingVertical: 10, borderRadius: 9, backgroundColor: '#E7EFED', alignItems: 'center' },
  segmentActive: { backgroundColor: COLORS.primary },
  segmentText: { color: COLORS.muted, fontSize: 11, fontWeight: '700' },
  segmentTextActive: { color: COLORS.white },
  endpointList: { marginBottom: 10 },
  endpointChips: { gap: 8, paddingVertical: 4 },
  endpointChip: { maxWidth: 190, minWidth: 130, padding: 9, borderRadius: 10, backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.border },
  endpointChipSelected: { borderColor: COLORS.primary, backgroundColor: '#E8F3F0' },
  endpointChipText: { color: COLORS.ink, fontSize: 11, fontWeight: '700', marginTop: 6 },
  methodBadge: { alignSelf: 'flex-start', borderRadius: 4, paddingHorizontal: 6, paddingVertical: 3, fontSize: 9, fontWeight: '900' },
  getBadge: { color: '#146C43', backgroundColor: '#DDF3E6' },
  postBadge: { color: '#806000', backgroundColor: '#FFF1C7' },
  putBadge: { color: '#185E96', backgroundColor: '#DDEEFF' },
  deleteBadge: { color: '#9B2B2B', backgroundColor: '#FBE2E2' },
  footer: { color: '#83939A', fontSize: 11, textAlign: 'center', marginTop: 8, lineHeight: 16 }
});
