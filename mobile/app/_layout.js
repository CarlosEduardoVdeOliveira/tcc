import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AuthProvider } from "../contexts/auth.js";
import { useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { migrateLegacyStorage } from "../database/migrateLegacyStorage.js";

export default function RootLayout() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    migrateLegacyStorage().finally(() => setReady(true));
  }, []);

  if (!ready) {
    return <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}><ActivityIndicator /></View>;
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <AuthProvider>
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: "#f5f5f5" },
          }}
        >
          <Stack.Screen name="index" />
          <Stack.Screen name="Login" />
          <Stack.Screen name="CreateAccount" />
          <Stack.Screen name="(tabs)" />
        </Stack>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
