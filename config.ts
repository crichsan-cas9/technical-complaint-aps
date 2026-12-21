/** Central configuration for TCMS. Paste the deployed Apps Script Web App URL here. */
export const APP_CONFIG = {
  appName: 'Technical Complaint Management System',
  appShortName: 'TCMS',
  apiBaseUrl: 'https://script.google.com/macros/s/AKfycbx9Cpu6wQVLLWd-4zVfzKitsVfhKmwjHvlHr3HdktnTN6pFTO5Oj6DsRUlNL8F_Bkbn/exec',
  requestTimeoutMs: 20000,
};

export const isApiConfigured = () =>
  APP_CONFIG.apiBaseUrl.startsWith('https://script.google.com/macros/s/') &&
  APP_CONFIG.apiBaseUrl.endsWith('/exec');
