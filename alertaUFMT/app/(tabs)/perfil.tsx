import React, { useContext, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  Alert,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AuthContext } from '@/contexts/AuthContexts';
import { COLORS } from '@/constants/Colors';
import { useRouter } from 'expo-router';
import api from '@/services/api';

function InfoRow({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <View style={styles.infoIconWrap}>
        <Ionicons name={icon as any} size={18} color={COLORS.primaryMid} />
      </View>
      <View style={styles.infoText}>
        <Text style={styles.infoLabel}>{label}</Text>
        <Text style={styles.infoValue}>{value}</Text>
      </View>
    </View>
  );
}

export default function PerfilScreen() {
  const { user, signed, signOut, updateUser } = useContext(AuthContext);
  const router = useRouter();

  const [editVisible, setEditVisible] = useState(false);
  const [saving, setSaving] = useState(false);
  const [nome, setNome] = useState('');
  const [rga, setRga] = useState('');
  const [senha, setSenha] = useState('');
  const [confirmSenha, setConfirmSenha] = useState('');

  function openEdit() {
    if (!user) return;
    setNome(user.nome);
    setRga(user.rga ?? '');
    setSenha('');
    setConfirmSenha('');
    setEditVisible(true);
  }

  async function handleSaveProfile() {
    if (!user) return;
    if (!nome.trim()) {
      Alert.alert('Atenção', 'Informe seu nome.');
      return;
    }
    if (senha) {
      if (senha.length < 6) {
        Alert.alert('Senha fraca', 'A nova senha deve ter no mínimo 6 caracteres.');
        return;
      }
      if (senha !== confirmSenha) {
        Alert.alert('Senhas diferentes', 'A confirmação não corresponde à nova senha.');
        return;
      }
    }

    setSaving(true);
    try {
      const payload: { nome: string; rga: string; senha?: string } = {
        nome: nome.trim(),
        rga: rga.trim(),
      };
      if (senha) payload.senha = senha;

      await api.put(`/users/${user.id}`, payload);
      await updateUser({ nome: nome.trim(), rga: rga.trim() === '' ? null : rga.trim() });

      setEditVisible(false);
      Alert.alert('Perfil atualizado', 'Suas informações foram salvas.');
    } catch (error: any) {
      Alert.alert(
        'Erro',
        error.response?.data?.error || 'Não foi possível atualizar o perfil.',
      );
    } finally {
      setSaving(false);
    }
  }

  function handleSignOut() {
    Alert.alert('Sair', 'Deseja encerrar sua sessão?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Sair',
        style: 'destructive',
        onPress: async () => {
          await signOut();
          router.replace('/auth/login');
        },
      },
    ]);
  }

  if (!signed || !user) {
    return (
      <View style={styles.guestContainer}>
        <StatusBar barStyle="light-content" backgroundColor={COLORS.primary} />
        <View style={styles.guestIcon}>
          <Ionicons name="person-outline" size={52} color={COLORS.primaryMid} />
        </View>
        <Text style={styles.guestTitle}>Você não está logado</Text>
        <Text style={styles.guestSubtitle}>
          Faça login para gerenciar seu perfil e registrar alertas no campus.
        </Text>
        <TouchableOpacity
          style={styles.loginBtn}
          onPress={() => router.push('/auth/login')}
        >
          <Text style={styles.loginBtnText}>Fazer Login</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const initials = user.nome
    .split(' ')
    .slice(0, 2)
    .map((n) => n[0])
    .join('')
    .toUpperCase();

  const tipoLabel: Record<string, string> = {
    Comum: 'Estudante',
    Administrador: 'Administrador',
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.primary} />

      {/* Header com avatar */}
      <View style={styles.header}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initials}</Text>
        </View>
        <Text style={styles.userName}>{user.nome}</Text>
        <View style={styles.tipoBadge}>
          <Text style={styles.tipoText}>{tipoLabel[user.tipo] ?? user.tipo}</Text>
        </View>
      </View>

      {/* Informações */}
      <View style={styles.card}>
        <Text style={styles.cardSection}>Informações da conta</Text>
        <InfoRow icon="mail-outline" label="Email" value={user.email} />
        <View style={styles.divider} />
        <InfoRow icon="card-outline" label="RGA" value={user.rga || 'Não informado'} />
        <View style={styles.divider} />
        <InfoRow icon="shield-checkmark-outline" label="Perfil" value={tipoLabel[user.tipo] ?? user.tipo} />
      </View>

      {/* Gerenciar usuários (somente admin) */}
      {user.tipo === 'Administrador' && (
        <TouchableOpacity
          style={styles.adminBtn}
          onPress={() => router.push('/admin/usuarios')}
        >
          <Ionicons name="people-outline" size={20} color={COLORS.primary} />
          <Text style={styles.adminBtnText}>Gerenciar usuários</Text>
          <Ionicons name="chevron-forward" size={18} color={COLORS.textLight} />
        </TouchableOpacity>
      )}

      {/* Botão editar perfil */}
      <TouchableOpacity style={styles.editProfileBtn} onPress={openEdit}>
        <Ionicons name="create-outline" size={20} color={COLORS.white} />
        <Text style={styles.editProfileText}>Editar perfil</Text>
      </TouchableOpacity>

      {/* Botão sair */}
      <TouchableOpacity style={styles.signOutBtn} onPress={handleSignOut}>
        <Ionicons name="log-out-outline" size={20} color={COLORS.danger} />
        <Text style={styles.signOutText}>Encerrar sessão</Text>
      </TouchableOpacity>

      {/* Modal: Editar perfil */}
      <Modal
        animationType="slide"
        transparent
        visible={editVisible}
        onRequestClose={() => setEditVisible(false)}
      >
        <TouchableOpacity
          style={styles.modalBackdrop}
          activeOpacity={1}
          onPress={() => setEditVisible(false)}
        />
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalSheetWrapper}
        >
          <View style={styles.modalSheet}>
            <View style={styles.sheetHandle} />
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Editar perfil</Text>
              <TouchableOpacity onPress={() => setEditVisible(false)}>
                <Ionicons name="close-circle" size={26} color={COLORS.textLight} />
              </TouchableOpacity>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              <Text style={styles.fieldLabel}>Nome completo</Text>
              <View style={styles.fieldInput}>
                <TextInput
                  placeholder="Seu nome"
                  placeholderTextColor={COLORS.textLight}
                  style={styles.textInput}
                  value={nome}
                  onChangeText={setNome}
                  autoCapitalize="words"
                />
              </View>

              <Text style={styles.fieldLabel}>RGA (opcional)</Text>
              <View style={styles.fieldInput}>
                <TextInput
                  placeholder="Registro Geral Acadêmico"
                  placeholderTextColor={COLORS.textLight}
                  style={styles.textInput}
                  value={rga}
                  onChangeText={setRga}
                  keyboardType="numeric"
                />
              </View>

              <View style={styles.passwordHint}>
                <Ionicons name="lock-closed-outline" size={13} color={COLORS.textLight} />
                <Text style={styles.passwordHintText}>
                  {' '}Deixe os campos de senha em branco para mantê-la
                </Text>
              </View>

              <Text style={styles.fieldLabel}>Nova senha</Text>
              <View style={styles.fieldInput}>
                <TextInput
                  placeholder="Mínimo 6 caracteres"
                  placeholderTextColor={COLORS.textLight}
                  style={styles.textInput}
                  value={senha}
                  onChangeText={setSenha}
                  secureTextEntry
                />
              </View>

              {senha.length > 0 && (
                <>
                  <Text style={styles.fieldLabel}>Confirmar nova senha</Text>
                  <View style={styles.fieldInput}>
                    <TextInput
                      placeholder="Repita a nova senha"
                      placeholderTextColor={COLORS.textLight}
                      style={styles.textInput}
                      value={confirmSenha}
                      onChangeText={setConfirmSenha}
                      secureTextEntry
                    />
                  </View>
                </>
              )}

              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={styles.cancelBtn}
                  onPress={() => setEditVisible(false)}
                >
                  <Text style={styles.cancelBtnText}>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.saveBtn, saving && { opacity: 0.7 }]}
                  onPress={handleSaveProfile}
                  disabled={saving}
                >
                  {saving ? (
                    <ActivityIndicator color={COLORS.white} />
                  ) : (
                    <Text style={styles.saveBtnText}>Salvar</Text>
                  )}
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.surface,
  },

  // Header
  header: {
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    paddingTop: 36,
    paddingBottom: 36,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderWidth: 2.5,
    borderColor: 'rgba(255,255,255,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  avatarText: {
    fontSize: 28,
    fontWeight: '700',
    color: COLORS.white,
  },
  userName: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.white,
    marginBottom: 8,
  },
  tipoBadge: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderRadius: 20,
  },
  tipoText: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.9)',
    fontWeight: '600',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },

  // Card info
  card: {
    backgroundColor: COLORS.white,
    marginHorizontal: 16,
    marginTop: 20,
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 8,
    elevation: 3,
  },
  cardSection: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textLight,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 14,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
  },
  infoIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  infoText: { flex: 1 },
  infoLabel: {
    fontSize: 11,
    color: COLORS.textLight,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  infoValue: {
    fontSize: 15,
    color: COLORS.textDark,
    fontWeight: '500',
    marginTop: 1,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 12,
  },

  // Botão gerenciar usuários (admin)
  adminBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginTop: 16,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 14,
    backgroundColor: COLORS.white,
    borderWidth: 1.5,
    borderColor: COLORS.primaryLight,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  adminBtnText: {
    flex: 1,
    marginLeft: 10,
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textDark,
  },

  // Botão editar perfil
  editProfileBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 16,
    marginTop: 16,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: COLORS.primary,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  editProfileText: {
    marginLeft: 8,
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.white,
  },

  // Modal editar perfil
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  modalSheetWrapper: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
  modalSheet: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingBottom: Platform.OS === 'ios' ? 32 : 16,
    maxHeight: '90%',
  },
  sheetHandle: {
    width: 40,
    height: 4,
    backgroundColor: COLORS.border,
    borderRadius: 2,
    alignSelf: 'center',
    marginTop: 10,
    marginBottom: 4,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    marginBottom: 16,
  },
  modalTitle: { fontSize: 18, fontWeight: '700', color: COLORS.textDark },
  fieldLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textMid,
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  fieldInput: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 16,
  },
  textInput: { fontSize: 15, color: COLORS.textDark },
  passwordHint: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    marginTop: -4,
  },
  passwordHintText: { fontSize: 12, color: COLORS.textLight },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
    marginBottom: 4,
  },
  cancelBtn: {
    flex: 1,
    height: 50,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelBtnText: { fontSize: 15, fontWeight: '600', color: COLORS.textMid },
  saveBtn: {
    flex: 2,
    height: 50,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  saveBtnText: { fontSize: 15, fontWeight: '700', color: COLORS.white },

  // Botão sair
  signOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 16,
    marginTop: 16,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: COLORS.white,
    borderWidth: 1.5,
    borderColor: COLORS.dangerLight,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  signOutText: {
    marginLeft: 8,
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.danger,
  },

  // Guest state
  guestContainer: {
    flex: 1,
    backgroundColor: COLORS.white,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  guestIcon: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: COLORS.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  guestTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.textDark,
    marginBottom: 10,
  },
  guestSubtitle: {
    fontSize: 14,
    color: COLORS.textMid,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 28,
  },
  loginBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 40,
    paddingVertical: 14,
    borderRadius: 12,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  loginBtnText: {
    color: COLORS.white,
    fontWeight: '700',
    fontSize: 15,
  },
});
