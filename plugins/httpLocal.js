// Android bloquea http:// en las versiones instalables. El backend local no tiene
// HTTPS, así que el APK de demostración lo permite.
const { withAndroidManifest } = require('expo/config-plugins');

module.exports = (config) =>
  withAndroidManifest(config, (conManifiesto) => {
    const app = conManifiesto.modResults.manifest.application[0];
    app.$['android:usesCleartextTraffic'] = 'true';
    return conManifiesto;
  });
