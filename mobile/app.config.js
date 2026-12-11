const appConfig = require("./app.json");

const googleMapsApiKey = process.env.GOOGLE_MAPS_API_KEY?.trim();
const plugins = appConfig.expo.plugins.filter(
  (plugin) => plugin !== "react-native-maps" && plugin?.[0] !== "react-native-maps"
);

if (googleMapsApiKey) {
  plugins.push([
    "react-native-maps",
    { androidGoogleMapsApiKey: googleMapsApiKey },
  ]);
}

module.exports = {
  ...appConfig,
  expo: {
    ...appConfig.expo,
    plugins,
    extra: {
      ...appConfig.expo.extra,
      googleMapsEnabled: Boolean(googleMapsApiKey),
    },
  },
};
