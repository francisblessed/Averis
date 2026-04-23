import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";

export default function LoginScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { login } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleLogin() {
    if (!email.trim() || !password.trim()) {
      setError("Please enter your email and password.");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      await login(email.trim().toLowerCase(), password);
      router.replace("/(tabs)");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Login failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <LinearGradient
      colors={["#0A1628", "#0D2040", "#0A1A35"]}
      style={styles.gradient}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.flex}
      >
        <View
          style={[
            styles.container,
            {
              paddingTop: insets.top + 48,
              paddingBottom: insets.bottom + 32,
            },
          ]}
        >
          <View style={styles.brand}>
            <View style={styles.logoCircle}>
              <Feather name="activity" size={28} color="#00B4A0" />
            </View>
            <Text style={[styles.appName, { fontFamily: "Inter_700Bold" }]}>
              Kel Health
            </Text>
            <Text style={[styles.tagline, { fontFamily: "Inter_400Regular" }]}>
              Your whole-person wellness companion
            </Text>
          </View>

          <View
            style={[
              styles.card,
              {
                backgroundColor: "rgba(255,255,255,0.07)",
                borderColor: "rgba(255,255,255,0.12)",
                borderRadius: colors.radius + 4,
              },
            ]}
          >
            <Text style={[styles.cardTitle, { fontFamily: "Inter_600SemiBold" }]}>
              Patient Sign In
            </Text>

            {error && (
              <View style={styles.errorBox}>
                <Text style={[styles.errorText, { fontFamily: "Inter_400Regular" }]}>
                  {error}
                </Text>
              </View>
            )}

            <View style={styles.inputGroup}>
              <Text style={[styles.label, { fontFamily: "Inter_500Medium" }]}>Email</Text>
              <View style={styles.inputWrapper}>
                <Feather name="mail" size={16} color="rgba(255,255,255,0.4)" style={styles.inputIcon} />
                <TextInput
                  style={[styles.input, { fontFamily: "Inter_400Regular" }]}
                  placeholder="you@example.com"
                  placeholderTextColor="rgba(255,255,255,0.3)"
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  returnKeyType="next"
                />
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.label, { fontFamily: "Inter_500Medium" }]}>Password</Text>
              <View style={styles.inputWrapper}>
                <Feather name="lock" size={16} color="rgba(255,255,255,0.4)" style={styles.inputIcon} />
                <TextInput
                  style={[styles.input, { flex: 1, fontFamily: "Inter_400Regular" }]}
                  placeholder="••••••••"
                  placeholderTextColor="rgba(255,255,255,0.3)"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                  returnKeyType="done"
                  onSubmitEditing={handleLogin}
                />
                <TouchableOpacity
                  onPress={() => setShowPassword((v) => !v)}
                  style={styles.eyeBtn}
                >
                  <Feather
                    name={showPassword ? "eye-off" : "eye"}
                    size={16}
                    color="rgba(255,255,255,0.4)"
                  />
                </TouchableOpacity>
              </View>
            </View>

            <TouchableOpacity
              style={[styles.loginBtn, { borderRadius: colors.radius }]}
              onPress={handleLogin}
              disabled={loading}
              activeOpacity={0.85}
            >
              {loading ? (
                <ActivityIndicator color="#0A1628" />
              ) : (
                <Text style={[styles.loginBtnText, { fontFamily: "Inter_600SemiBold" }]}>
                  Sign In
                </Text>
              )}
            </TouchableOpacity>
          </View>

          <Text style={[styles.footerNote, { fontFamily: "Inter_400Regular" }]}>
            Patient portal only. Contact your provider for access.
          </Text>
        </View>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradient: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  container: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: "center",
    gap: 32,
  },
  brand: {
    alignItems: "center",
    gap: 10,
  },
  logoCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "rgba(0, 180, 160, 0.15)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderColor: "rgba(0, 180, 160, 0.4)",
  },
  appName: {
    fontSize: 28,
    color: "#FFFFFF",
    letterSpacing: -0.5,
  },
  tagline: {
    fontSize: 14,
    color: "rgba(255,255,255,0.5)",
    textAlign: "center",
  },
  card: {
    padding: 24,
    borderWidth: 1,
    gap: 16,
  },
  cardTitle: {
    fontSize: 18,
    color: "#FFFFFF",
    marginBottom: 4,
  },
  errorBox: {
    backgroundColor: "rgba(244,103,87,0.15)",
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: "rgba(244,103,87,0.3)",
  },
  errorText: {
    color: "#F46757",
    fontSize: 13,
  },
  inputGroup: {
    gap: 6,
  },
  label: {
    fontSize: 13,
    color: "rgba(255,255,255,0.6)",
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.07)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
    borderRadius: 8,
    paddingHorizontal: 14,
    height: 48,
  },
  inputIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    color: "#FFFFFF",
    fontSize: 15,
  },
  eyeBtn: {
    padding: 4,
  },
  loginBtn: {
    backgroundColor: "#00B4A0",
    height: 50,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  loginBtnText: {
    fontSize: 16,
    color: "#FFFFFF",
  },
  footerNote: {
    textAlign: "center",
    fontSize: 12,
    color: "rgba(255,255,255,0.3)",
  },
});
