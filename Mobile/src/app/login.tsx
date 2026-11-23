import { Link, Redirect } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { API_URL, errorMessage } from '../api/client';
import { Button, Field } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { colors, spacing } from '../theme';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginScreen() {
  const { user, loading: restoring, login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string; form?: string }>({});
  const [submitting, setSubmitting] = useState(false);

  if (!restoring && user) return <Redirect href="/" />;

  const submit = async () => {
    const next: typeof errors = {};
    if (!EMAIL_RE.test(email.trim())) next.email = 'Informe um e-mail válido';
    if (!password) next.password = 'Informe a senha';
    setErrors(next);
    if (Object.keys(next).length) return;

    setSubmitting(true);
    try {
      await login(email, password);
    } catch (err) {
      setErrors({ form: errorMessage(err) });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <View style={styles.brand}>
            <Text style={styles.logo}>🎬</Text>
            <Text style={styles.title}>CineApp</Text>
            <Text style={styles.subtitle}>Filmes, sessões, ingressos e lanches na palma da mão</Text>
          </View>

          <Field
            label="E-mail"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            placeholder="voce@email.com"
            error={errors.email}
          />
          <Field
            label="Senha"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoComplete="password"
            placeholder="Sua senha"
            error={errors.password}
            onSubmitEditing={submit}
            returnKeyType="go"
          />

          {errors.form ? <Text style={styles.formError}>{errors.form}</Text> : null}

          <Button title="Entrar" onPress={submit} loading={submitting} style={{ marginTop: spacing.sm }} />

          <View style={styles.footer}>
            <Text style={{ color: colors.textMuted }}>Ainda não tem conta? </Text>
            <Link href="/cadastro" style={styles.link}>
              Cadastre-se
            </Link>
          </View>

          <Text style={styles.api}>API: {API_URL}</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, justifyContent: 'center', padding: spacing.xl },
  brand: { alignItems: 'center', marginBottom: spacing.xl * 1.5 },
  logo: { fontSize: 56 },
  title: { color: colors.text, fontSize: 32, fontWeight: '800', marginTop: spacing.sm },
  subtitle: { color: colors.textMuted, textAlign: 'center', marginTop: spacing.xs },
  formError: {
    color: colors.danger,
    backgroundColor: '#3A1518',
    padding: spacing.md,
    borderRadius: 8,
    marginBottom: spacing.sm,
  },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: spacing.xl },
  link: { color: colors.primary, fontWeight: '700' },
  api: { color: colors.border, fontSize: 11, textAlign: 'center', marginTop: spacing.xl },
});
