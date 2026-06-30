import React, { useState, useContext } from 'react';
import {
  View,
  TextInput,
  TouchableOpacity,
  Text,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
  StatusBar,
  Image,
} from 'react-native';
import { AuthContext } from '../../contexts/AuthContexts';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '@/constants/Colors';

export default function LoginScreen() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [nome, setNome] = useState('');
  const [rga, setRga] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const { signIn, signUp } = useContext(AuthContext);
  const router = useRouter();

  async function handleAuth() {
    if (loading) return;
    setLoading(true);
    try {
      const emailRegex = /^[a-zA-Z0-9._%+-]+@sou\.ufmt\.br$/;

      if (isLogin) {
        await signIn({ email, senha });
        router.replace('/(tabs)');
      } else {
        if (!nome.trim()) {
          Alert.alert('Atenção', 'Informe seu nome completo.');
          return;
        }
        if (!emailRegex.test(email)) {
          Alert.alert('Email inválido', 'Use seu email institucional (@sou.ufmt.br).');
          return;
        }
        if (senha.length < 6) {
          Alert.alert('Senha fraca', 'A senha deve ter no mínimo 6 caracteres.');
          return;
        }
        await signUp({ nome, email, senha, rga: rga.trim() || undefined });
        Alert.alert('Cadastro realizado!', 'Agora faça seu login.');
        setIsLogin(true);
      }
    } catch (error: any) {
      const isNetworkError = !error.response;
      const message = isNetworkError
        ? 'Sem conexão com o servidor. Verifique sua internet e a URL da API.'
        : error.response?.data?.error || 'Ocorreu um erro. Tente novamente.';
      Alert.alert('Erro', message);
      console.error('[Auth error]', error.message, error.response?.data);
    } finally {
      setLoading(false);
    }
  }

  function toggleMode() {
    setIsLogin(!isLogin);
    setEmail('');
    setSenha('');
    setNome('');
    setRga('');
  }

  function showAbout() {
    Alert.alert(
      'Alerta UFMT',
      'Aplicativo de registro colaborativo de problemas de infraestrutura e segurança no Campus Araguaia.\n\n' +
        'O cadastro é restrito à comunidade acadêmica, exigindo um e-mail institucional (@sou.ufmt.br). ' +
        'Visitantes podem ver o mapa sem login, mas só usuários cadastrados criam e reforçam alertas.',
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <StatusBar barStyle="light-content" backgroundColor={COLORS.primary} />

      {/* Header UFMT */}
      <View style={styles.header}>
        <View style={styles.logoCircle}>
          <Image
            source={require('../../assets/images/ufmt-logo.png')}
            style={styles.logo}
            resizeMode="contain"
          />
        </View>
        <Text style={styles.appName}>Alerta UFMT</Text>
        <Text style={styles.appSubtitle}>Campus Araguaia</Text>
      </View>

      {/* Card do formulário */}
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.card}>
          {/* Toggle Login / Cadastro */}
          <View style={styles.toggleRow}>
            <TouchableOpacity
              style={[styles.toggleBtn, isLogin && styles.toggleBtnActive]}
              onPress={() => setIsLogin(true)}
            >
              <Text style={[styles.toggleText, isLogin && styles.toggleTextActive]}>
                Entrar
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.toggleBtn, !isLogin && styles.toggleBtnActive]}
              onPress={() => setIsLogin(false)}
            >
              <Text style={[styles.toggleText, !isLogin && styles.toggleTextActive]}>
                Criar conta
              </Text>
            </TouchableOpacity>
          </View>

          {/* Campos só no cadastro */}
          {!isLogin && (
            <>
              <View style={styles.inputWrapper}>
                <Ionicons name="person-outline" size={20} color={COLORS.textLight} style={styles.inputIcon} />
                <TextInput
                  placeholder="Nome completo"
                  placeholderTextColor={COLORS.textLight}
                  style={styles.input}
                  value={nome}
                  onChangeText={setNome}
                  autoCapitalize="words"
                />
              </View>

              <View style={styles.inputWrapper}>
                <Ionicons name="card-outline" size={20} color={COLORS.textLight} style={styles.inputIcon} />
                <TextInput
                  placeholder="RGA (opcional)"
                  placeholderTextColor={COLORS.textLight}
                  style={styles.input}
                  value={rga}
                  onChangeText={setRga}
                  keyboardType="numeric"
                />
              </View>
            </>
          )}

          {/* Email */}
          <View style={styles.inputWrapper}>
            <Ionicons name="mail-outline" size={20} color={COLORS.textLight} style={styles.inputIcon} />
            <TextInput
              placeholder="Email (@sou.ufmt.br)"
              placeholderTextColor={COLORS.textLight}
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
            />
          </View>

          {/* Senha */}
          <View style={styles.inputWrapper}>
            <Ionicons name="lock-closed-outline" size={20} color={COLORS.textLight} style={styles.inputIcon} />
            <TextInput
              placeholder="Senha"
              placeholderTextColor={COLORS.textLight}
              style={[styles.input, { flex: 1 }]}
              value={senha}
              onChangeText={setSenha}
              secureTextEntry={!showPassword}
            />
            <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={styles.eyeBtn}>
              <Ionicons
                name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                size={20}
                color={COLORS.textLight}
              />
            </TouchableOpacity>
          </View>

          {/* Botão principal */}
          <TouchableOpacity
            style={[styles.mainButton, loading && styles.mainButtonDisabled]}
            onPress={handleAuth}
            disabled={loading}
            activeOpacity={0.85}
          >
            {loading ? (
              <ActivityIndicator color={COLORS.white} />
            ) : (
              <Text style={styles.mainButtonText}>
                {isLogin ? 'ENTRAR' : 'CRIAR CONTA'}
              </Text>
            )}
          </TouchableOpacity>

          {/* Link alternativo */}
          <TouchableOpacity onPress={toggleMode} style={styles.switchLink}>
            <Text style={styles.switchLinkText}>
              {isLogin ? 'Não tem conta? ' : 'Já tem conta? '}
              <Text style={styles.switchLinkBold}>
                {isLogin ? 'Cadastre-se' : 'Entrar'}
              </Text>
            </Text>
          </TouchableOpacity>

          {/* Saiba mais */}
          <TouchableOpacity onPress={showAbout} style={styles.aboutLink}>
            <Ionicons name="information-circle-outline" size={15} color={COLORS.textLight} />
            <Text style={styles.aboutLinkText}>  Saiba mais sobre o app</Text>
          </TouchableOpacity>
        </View>

        {/* Acesso como visitante */}
        <TouchableOpacity onPress={() => router.replace('/(tabs)')} style={styles.visitorLink}>
          <Ionicons name="map-outline" size={16} color={COLORS.white} />
          <Text style={styles.visitorText}>  Ver mapa sem login</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.primary,
  },

  // Header
  header: {
    alignItems: 'center',
    paddingTop: 64,
    paddingBottom: 32,
  },
  logoCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: COLORS.white,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.35)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
  },
  logo: {
    width: 64,
    height: 64,
  },
  appName: {
    fontSize: 28,
    fontWeight: '800',
    color: COLORS.white,
    letterSpacing: 0.5,
  },
  appSubtitle: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.65)',
    marginTop: 2,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },

  // Scroll
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingBottom: 32,
  },

  // Card
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 10,
  },

  // Toggle
  toggleRow: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderRadius: 10,
    padding: 4,
    marginBottom: 24,
  },
  toggleBtn: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 8,
  },
  toggleBtnActive: {
    backgroundColor: COLORS.primary,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  toggleText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textMid,
  },
  toggleTextActive: {
    color: COLORS.white,
  },

  // Inputs
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 14,
    paddingHorizontal: 14,
    height: 52,
  },
  inputIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: COLORS.textDark,
  },
  eyeBtn: {
    padding: 4,
  },

  // Botão principal
  mainButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 6,
  },
  mainButtonDisabled: {
    opacity: 0.7,
  },
  mainButtonText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 1,
  },

  // Link
  switchLink: {
    marginTop: 20,
    alignItems: 'center',
  },
  switchLinkText: {
    fontSize: 14,
    color: COLORS.textMid,
  },
  switchLinkBold: {
    color: COLORS.primary,
    fontWeight: '700',
  },
  aboutLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 14,
  },
  aboutLinkText: {
    fontSize: 13,
    color: COLORS.textLight,
  },

  // Visitante
  visitorLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
    paddingVertical: 8,
  },
  visitorText: {
    color: 'rgba(255,255,255,0.75)',
    fontSize: 14,
  },
});
