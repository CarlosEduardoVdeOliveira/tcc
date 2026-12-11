# Welcome to your Expo app 👋

This is an [Expo](https://expo.dev) project created with [`create-expo-app`](https://www.npmjs.com/package/create-expo-app).

## Get started

1. Install dependencies

   ```bash
   npm install
   ```

2. Start the app

   ```bash
   npx expo start
   ```

In the output, you'll find options to open the app in a

- [development build](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
- [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)
- [Expo Go](https://expo.dev/go), a limited sandbox for trying out app development with Expo

You can start developing by editing the files inside the **app** directory. This project uses [file-based routing](https://docs.expo.dev/router/introduction).

## Get a fresh project

When you're ready, run:

```bash
npm run reset-project
```

This command will move the starter code to the **app-example** directory and create a blank **app** directory where you can start developing.

## Learn more

To learn more about developing your project with Expo, look at the following resources:

- [Expo documentation](https://docs.expo.dev/): Learn fundamentals, or go into advanced topics with our [guides](https://docs.expo.dev/guides).
- [Learn Expo tutorial](https://docs.expo.dev/tutorial/introduction/): Follow a step-by-step tutorial where you'll create a project that runs on Android, iOS, and the web.

## Join the community

Join our community of developers creating universal apps.

- [Expo on GitHub](https://github.com/expo/expo): View our open source platform and contribute.
- [Discord community](https://chat.expo.dev): Chat with Expo users and ask questions.

## Offline storage

The mobile app stores beehives and their activities, food, disease, honey production, and temperature/humidity records in WatermelonDB (SQLite). Writes made without a connection are kept in a local operation queue and sent when connectivity returns. Existing AsyncStorage caches and pending registrations are migrated on launch. A previously authenticated account can sign in offline; new registrations made offline are queued in WatermelonDB, with their password kept in Expo SecureStore until synchronization.

WatermelonDB includes native code, so Expo Go is not supported. Build and run the custom development client:

```bash
npm install
npx expo prebuild
npm run android
```

After changing WatermelonDB, its Expo config plugin, or the native package versions, rebuild the development client. Run the offline repository unit tests with `npm run test:unit`.

## Google Maps

The account and beehive forms remain usable without Google Maps credentials; they use the device location when available and otherwise keep default coordinates. To enable the interactive map, create a Google Maps Android SDK API key, restrict it to package `com.kabal5.mobile` and your signing certificate, then set `GOOGLE_MAPS_API_KEY` in the environment before rebuilding:

```powershell
$env:GOOGLE_MAPS_API_KEY = "your-key"
npx expo prebuild
npm run android
```

The key is read by `app.config.js` and is not stored in the source files. A new development build is required for the Android manifest change to take effect.
