/** Central configuration for TCMS. Paste the deployed Apps Script Web App URL here. */
export const APP_CONFIG = {
  appName: 'Technical Complaint Management System',
  appShortName: 'TCMS',
  apiBaseUrl: 'PASTE_YOUR_GOOGLE_APPS_SCRIPT_WEB_APP_URL_HERE',
  requestTimeoutMs: 20000,
};

export const isApiConfigured = () =>
  APP_CONFIG.apiBaseUrl.startsWith('https://script.google.com/macros/s/') &&
  APP_CONFIG.apiBaseUrl.endsWith('/exec');
