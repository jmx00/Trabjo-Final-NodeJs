import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

export async function requestApi({ baseUrl, path, method, body, token }) {
  const headers = { Accept: 'application/json' };
  if (body && method !== 'GET' && method !== 'DELETE') {
    headers['Content-Type'] = 'application/json';
  }
  if (token) headers.Authorization = `Bearer ${token}`;

  let parsedBody;
  if (body && method !== 'GET' && method !== 'DELETE') {
    try {
      parsedBody = JSON.parse(body);
    } catch {
      throw new Error('El cuerpo no es JSON válido. Revisa comas, comillas y llaves.');
    }
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 90000);
  let response;
  let responseText;
  try {
    response = await fetch(`${baseUrl.replace(/\/+$/, '')}${path}`, {
      method,
      headers,
      ...(parsedBody === undefined ? {} : { body: JSON.stringify(parsedBody) }),
      signal: controller.signal
    });
    responseText = await response.text();
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new Error('La solicitud tardó demasiado. Comprueba tu conexión e inténtalo otra vez.');
    }
    if (error instanceof TypeError) {
      throw new Error('No se pudo conectar con la API. Comprueba internet y la URL del servicio; si estás en web, revisa CORS en Render.');
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
  let result = responseText;
  if (responseText) {
    try {
      result = JSON.parse(responseText);
    } catch {
      result = responseText;
    }
  }

  if (!response.ok) {
    const message = typeof result === 'object' && result !== null
      ? [result.error || `HTTP ${response.status}`, ...(result.detalles || [])].join('\n')
      : `HTTP ${response.status}: ${result || response.statusText}`;
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }
  return { status: response.status, data: result };
}

export async function sharePeopleReport({ baseUrl, token }) {
  const reportUrl = `${baseUrl.replace(/\/+$/, '')}/api/reportes/personas`;
  if (Platform.OS === 'web') {
    const response = await fetch(reportUrl, {
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/pdf' }
    });
    if (!response.ok) {
      const details = await response.text();
      throw new Error(`No se pudo descargar el PDF (HTTP ${response.status}). ${details}`);
    }
    const blob = await response.blob();
    const downloadUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = 'reporte_personas.pdf';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(downloadUrl);
    return 'Descarga del PDF iniciada.';
  }

  const fileUri = `${FileSystem.cacheDirectory}reporte_personas.pdf`;
  const result = await FileSystem.downloadAsync(
    reportUrl,
    fileUri,
    { headers: { Authorization: `Bearer ${token}`, Accept: 'application/pdf' } }
  );
  if (result.status < 200 || result.status >= 300) {
    const response = await fetch(`${baseUrl.replace(/\/+$/, '')}/api/reportes/personas`, {
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' }
    });
    const details = await response.text();
    throw new Error(`No se pudo descargar el PDF (HTTP ${result.status}). ${details}`);
  }
  if (!(await Sharing.isAvailableAsync())) {
    throw new Error('La opción para compartir archivos no está disponible en este dispositivo.');
  }
  await Sharing.shareAsync(result.uri, {
    mimeType: 'application/pdf',
    dialogTitle: 'Reporte de personas'
  });
  return result.uri;
}
