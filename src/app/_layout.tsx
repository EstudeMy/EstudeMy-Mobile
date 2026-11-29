import React from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from '../contexts/AuthContext';
import { LanguageProvider } from '../contexts/LanguageContext';
import { ThemeProvider, useTheme } from '../contexts/ThemeContext';
import { ActivityIndicator, View } from 'react-native';
import { AccessibilityModal } from '../components/AccessibilityModal';
import { FloatingAccessibilityButton } from '../components/FloatingAccessibilityButton';

function RootLayoutContent() {
  const { loading } = useAuth();
  const { isDark, colors, isAccessibilityModalVisible, closeAccessibilityModal } = useTheme();

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator size="large" color="#4F46E5" />
      </View>
    );
  }

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>

        {/* Telas Públicas / Autenticação */}
        <Stack.Screen name="index" />
        <Stack.Screen name="(auth)/login" />
        <Stack.Screen name="(auth)/cadastro" />
        <Stack.Screen name="(auth)/esqueci-senha" />
        <Stack.Screen name="(auth)/completar-perfil" />
        
        {/* Telas Protegidas (Abas principais e detalhes) */}
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="admin" />
        <Stack.Screen name="trilha/[id]" />
        <Stack.Screen name="game/[faseId]" />
        <Stack.Screen name="consultai/index" />
        <Stack.Screen name="criar-trilha/index" />
        <Stack.Screen name="configuracoes" />
        <Stack.Screen name="perfil" />
        <Stack.Screen name="meus-cursos" />
        <Stack.Screen name="licoes-salvas" />
        <Stack.Screen name="seguranca-privacidade" />
        <Stack.Screen name="ajuda" />
      </Stack>
      <FloatingAccessibilityButton />
      <AccessibilityModal
        visible={isAccessibilityModalVisible}
        onClose={closeAccessibilityModal}
      />
    </>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider style={{ flex: 1, width: '100%', height: '100%' }}>
      <AuthProvider>
        <ThemeProvider>
          <LanguageProvider>
            <RootLayoutContent />
          </LanguageProvider>
        </ThemeProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}


