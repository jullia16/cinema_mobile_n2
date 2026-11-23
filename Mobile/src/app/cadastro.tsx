import { useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text } from 'react-native';
import { errorMessage } from '../api/client';
import { Button, Field } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { colors, spacing } from '../theme';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Errors = Partial<Record<'name' | 'email' | 'password' | 'confirm' | 'form', string>>;

export default function RegisterScreen() {
  const { register } = useAuth();
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [submitting, setSubmitting] = useState(false);

  const submit = async () => {
    const next: Errors = {};
    if (name.trim().length < 2) next.name = 'Informe seu nome';
    if (!EMAIL_RE.test(email.trim())) next.email = 'Informe um e-mail válido';
    if (password.length < 6) next.password = 'A senha deve ter pelo menos 6 caracteres';
    if (confirm !== password) next.confirm = 'As senhas não conferem';
    setErrors(next);
    if (Object.keys(next).length) return;

    setSubmitting(true);
    try {
      await register(name, email, password);
      // cadastro já faz login: volta para as abas
      router.dismissTo('/');
    } catch (err) {
      setErrors({ form: errorMessage(err) });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <Text style={styles.intro}>Crie sua conta para comprar ingressos e lanches pelo app.</Text>
        <Field label="Nome" value={name} onChangeText={setName} autoComplete="name" placeholder="Seu nome" error={errors.name} />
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
          autoComplete="new-password"
          placeholder="Mínimo de 6 caracteres"
          error={errors.password}
        />
        <Field
          label="Confirmar senha"
          value={confirm}
          onChangeText={setConfirm}
          secureTextEntry
          placeholder="Repita a senha"
          error={errors.confirm}
          onSubmitEditing={submit}
          returnKeyType="go"
        />
        {errors.form ? <Text style={styles.formError}>{errors.form}</Text> : null}
        <Button title="Criar conta" onPress={submit} loading={submitting} style={{ marginTop: spacing.sm }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.xl },
  intro: { color: colors.textMuted, marginBottom: spacing.xl, fontSize: 15 },
  formError: {
    color: colors.danger,
    backgroundColor: '#3A1518',
    padding: spacing.md,
    borderRadius: 8,
    marginBottom: spacing.sm,
  },
});
