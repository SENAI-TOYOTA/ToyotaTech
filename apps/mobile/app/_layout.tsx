import {
  Afacad_400Regular,
  Afacad_500Medium,
  Afacad_600SemiBold,
  Afacad_700Bold,
  useFonts,
} from "@expo-google-fonts/afacad";
import { Stack, useRouter, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import * as WebBrowser from "expo-web-browser";
import { useEffect } from "react";
import { ActivityIndicator, Platform, StyleSheet, View } from "react-native";

import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { hasCompleteProfile } from "@/profileValidation";
import { borders, colors, radii, spacing } from "@/theme";

SplashScreen.preventAutoHideAsync();
WebBrowser.maybeCompleteAuthSession();

const phoneWidth = 393;
const phoneHeight = 852;
const phoneFrameRadius = radii.lg + radii.lg;

function AppNavigator({ fontsLoaded }: { fontsLoaded: boolean }) {
  const router = useRouter();
  const segments = useSegments();
  const { isAuthenticated, isLoadingSession, user } = useAuth();

  const isInAuthGroup = (segments[0] ?? "(auth)") === "(auth)";
  const isInProfileSetup = segments[0] === "profile-setup";
  const needsProfile = Boolean(isAuthenticated) && !hasCompleteProfile(user);

  useEffect(() => {
    if (!fontsLoaded || isLoadingSession) {
      return;
    }

    if (!isAuthenticated && !isInAuthGroup) {
      router.replace("/");
      return;
    }

    if (isAuthenticated) {
      if (needsProfile && !isInProfileSetup) {
        router.replace("/profile-setup");
        return;
      }
      if (!needsProfile && isInProfileSetup) {
        router.replace("/home");
        return;
      }
      if (isInAuthGroup && !needsProfile) {
        router.replace("/home");
      }
    }
  }, [
    fontsLoaded,
    isAuthenticated,
    isInAuthGroup,
    isInProfileSetup,
    isLoadingSession,
    needsProfile,
    router,
  ]);

  if (!fontsLoaded || isLoadingSession) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen
        name="chat"
        options={{
          animation: "slide_from_bottom",
        }}
      />
    </Stack>
  );
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Afacad_400Regular,
    Afacad_500Medium,
    Afacad_600SemiBold,
    Afacad_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded]);

  const content = (
    <AuthProvider>
      <AppNavigator fontsLoaded={fontsLoaded} />
    </AuthProvider>
  );

  if (Platform.OS === "web") {
    return (
      <View style={styles.webStage}>
        <View style={styles.webPhoneFrame}>{content}</View>
      </View>
    );
  }

  return content;
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.background,
  },
  webStage: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.grayLight,
    paddingVertical: spacing.md,
  },
  webPhoneFrame: {
    width: "100%",
    maxWidth: phoneWidth,
    height: "100%",
    maxHeight: phoneHeight,
    backgroundColor: colors.background,
    borderWidth: borders.strong,
    borderColor: colors.black,
    borderRadius: phoneFrameRadius,
    overflow: "hidden",
  },
});
