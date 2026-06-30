import React, { useCallback, useContext, useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  RefreshControl,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { AuthContext } from "@/contexts/AuthContexts";
import { COLORS } from "@/constants/Colors";
import api from "@/services/api";

interface AdminUser {
  id: number;
  nome: string;
  email: string;
  rga: string | null;
  tipo: string;
}

const TIPOS = ["Comum", "Administrador"] as const;

export default function GerenciarUsuariosScreen() {
  const { user } = useContext(AuthContext);

  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Modal de edição
  const [editing, setEditing] = useState<AdminUser | null>(null);
  const [nome, setNome] = useState("");
  const [rga, setRga] = useState("");
  const [tipo, setTipo] = useState<string>("Comum");
  const [senha, setSenha] = useState("");
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const fetchUsers = useCallback(async () => {
    try {
      const { data } = await api.get<AdminUser[]>("/users");
      setUsers(data);
    } catch (error: any) {
      Alert.alert(
        "Erro",
        error.response?.data?.error || "Não foi possível carregar os usuários.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  function openEdit(u: AdminUser) {
    setEditing(u);
    setNome(u.nome);
    setRga(u.rga ?? "");
    setTipo(u.tipo);
    setSenha("");
  }

  async function handleSave() {
    if (!editing) return;
    if (!nome.trim()) {
      Alert.alert("Atenção", "Informe o nome.");
      return;
    }
    if (senha && senha.length < 6) {
      Alert.alert("Senha fraca", "A nova senha deve ter no mínimo 6 caracteres.");
      return;
    }
    setSaving(true);
    try {
      const payload: { nome: string; rga: string; tipo: string; senha?: string } = {
        nome: nome.trim(),
        rga: rga.trim(),
        tipo,
      };
      if (senha) payload.senha = senha;

      const { data } = await api.put<AdminUser>(`/users/${editing.id}`, payload);
      setUsers((prev) => prev.map((u) => (u.id === data.id ? { ...u, ...data } : u)));
      setEditing(null);
      Alert.alert("Usuário atualizado", "As alterações foram salvas.");
    } catch (error: any) {
      Alert.alert(
        "Erro",
        error.response?.data?.error || "Não foi possível salvar.",
      );
    } finally {
      setSaving(false);
    }
  }

  function handleDelete(u: AdminUser) {
    Alert.alert(
      "Excluir usuário",
      `Excluir "${u.nome}"? Esta ação não pode ser desfeita.`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Excluir",
          style: "destructive",
          onPress: async () => {
            setDeletingId(u.id);
            try {
              await api.delete(`/users/${u.id}`);
              setUsers((prev) => prev.filter((x) => x.id !== u.id));
            } catch (error: any) {
              Alert.alert(
                "Erro",
                error.response?.data?.error ||
                  "Não foi possível excluir o usuário.",
              );
            } finally {
              setDeletingId(null);
            }
          },
        },
      ],
    );
  }

  const renderItem = ({ item }: { item: AdminUser }) => {
    const isSelf = item.id === user?.id;
    const isAdmin = item.tipo === "Administrador";
    return (
      <View style={styles.card}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {item.nome.charAt(0).toUpperCase()}
          </Text>
        </View>
        <View style={styles.cardInfo}>
          <View style={styles.nameRow}>
            <Text style={styles.cardName} numberOfLines={1}>
              {item.nome}
            </Text>
            {isSelf && <Text style={styles.youTag}>você</Text>}
          </View>
          <Text style={styles.cardEmail} numberOfLines={1}>
            {item.email}
          </Text>
          <View style={styles.metaRow}>
            <View
              style={[
                styles.tipoBadge,
                {
                  backgroundColor: isAdmin
                    ? COLORS.primaryLight
                    : COLORS.surface,
                },
              ]}
            >
              <Text
                style={[
                  styles.tipoBadgeText,
                  { color: isAdmin ? COLORS.primary : COLORS.textMid },
                ]}
              >
                {item.tipo}
              </Text>
            </View>
            {item.rga ? (
              <Text style={styles.rgaText}>RGA {item.rga}</Text>
            ) : null}
          </View>
        </View>
        <View style={styles.actions}>
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => openEdit(item)}
          >
            <Ionicons name="create-outline" size={20} color={COLORS.primary} />
          </TouchableOpacity>
          {!isSelf && (
            <TouchableOpacity
              style={styles.actionBtn}
              onPress={() => handleDelete(item)}
              disabled={deletingId === item.id}
            >
              {deletingId === item.id ? (
                <ActivityIndicator size="small" color={COLORS.danger} />
              ) : (
                <Ionicons name="trash-outline" size={20} color={COLORS.danger} />
              )}
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={users}
        keyExtractor={(u) => String(u.id)}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              fetchUsers();
            }}
            colors={[COLORS.primary]}
          />
        }
        ListHeaderComponent={
          <Text style={styles.countText}>
            {users.length} {users.length === 1 ? "usuário" : "usuários"}
          </Text>
        }
        ListEmptyComponent={
          <Text style={styles.emptyText}>Nenhum usuário cadastrado.</Text>
        }
      />

      {/* Modal: Editar usuário */}
      <Modal
        animationType="slide"
        transparent
        visible={editing !== null}
        onRequestClose={() => setEditing(null)}
      >
        <TouchableOpacity
          style={styles.modalBackdrop}
          activeOpacity={1}
          onPress={() => setEditing(null)}
        />
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={styles.modalSheetWrapper}
        >
          <View style={styles.modalSheet}>
            <View style={styles.sheetHandle} />
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Editar usuário</Text>
              <TouchableOpacity onPress={() => setEditing(null)}>
                <Ionicons
                  name="close-circle"
                  size={26}
                  color={COLORS.textLight}
                />
              </TouchableOpacity>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              {editing && (
                <Text style={styles.modalEmail}>{editing.email}</Text>
              )}

              <Text style={styles.fieldLabel}>Nome</Text>
              <View style={styles.fieldInput}>
                <TextInput
                  style={styles.textInput}
                  value={nome}
                  onChangeText={setNome}
                  autoCapitalize="words"
                  placeholderTextColor={COLORS.textLight}
                />
              </View>

              <Text style={styles.fieldLabel}>RGA (opcional)</Text>
              <View style={styles.fieldInput}>
                <TextInput
                  style={styles.textInput}
                  value={rga}
                  onChangeText={setRga}
                  keyboardType="numeric"
                  placeholder="Não informado"
                  placeholderTextColor={COLORS.textLight}
                />
              </View>

              <Text style={styles.fieldLabel}>Perfil</Text>
              <View style={styles.tipoRow}>
                {TIPOS.map((t) => {
                  const active = tipo === t;
                  return (
                    <TouchableOpacity
                      key={t}
                      style={[styles.tipoOption, active && styles.tipoOptionActive]}
                      onPress={() => setTipo(t)}
                    >
                      <Text
                        style={[
                          styles.tipoOptionText,
                          active && styles.tipoOptionTextActive,
                        ]}
                      >
                        {t}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.fieldLabel}>Redefinir senha (opcional)</Text>
              <View style={styles.fieldInput}>
                <TextInput
                  style={styles.textInput}
                  value={senha}
                  onChangeText={setSenha}
                  secureTextEntry
                  placeholder="Deixe em branco para manter"
                  placeholderTextColor={COLORS.textLight}
                />
              </View>

              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={styles.cancelBtn}
                  onPress={() => setEditing(null)}
                >
                  <Text style={styles.cancelBtnText}>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.saveBtn, saving && { opacity: 0.7 }]}
                  onPress={handleSave}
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
  container: { flex: 1, backgroundColor: COLORS.surface },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: COLORS.surface,
  },
  listContent: { padding: 16 },
  countText: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.textLight,
    textTransform: "uppercase",
    letterSpacing: 0.6,
    marginBottom: 12,
  },
  emptyText: {
    textAlign: "center",
    color: COLORS.textLight,
    marginTop: 40,
    fontSize: 14,
  },

  // Card de usuário
  card: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.white,
    borderRadius: 14,
    padding: 12,
    marginBottom: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.primaryLight,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  avatarText: { fontSize: 18, fontWeight: "700", color: COLORS.primary },
  cardInfo: { flex: 1 },
  nameRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  cardName: { fontSize: 15, fontWeight: "700", color: COLORS.textDark, flexShrink: 1 },
  youTag: {
    fontSize: 10,
    fontWeight: "700",
    color: COLORS.primaryMid,
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 6,
    overflow: "hidden",
  },
  cardEmail: { fontSize: 12, color: COLORS.textMid, marginTop: 1 },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 6 },
  tipoBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8 },
  tipoBadgeText: { fontSize: 11, fontWeight: "700" },
  rgaText: { fontSize: 11, color: COLORS.textLight },
  actions: { flexDirection: "row", gap: 4 },
  actionBtn: {
    width: 38,
    height: 38,
    justifyContent: "center",
    alignItems: "center",
  },

  // Modal
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.35)",
  },
  modalSheetWrapper: { position: "absolute", bottom: 0, left: 0, right: 0 },
  modalSheet: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingBottom: Platform.OS === "ios" ? 32 : 16,
    maxHeight: "90%",
  },
  sheetHandle: {
    width: 40,
    height: 4,
    backgroundColor: COLORS.border,
    borderRadius: 2,
    alignSelf: "center",
    marginTop: 10,
    marginBottom: 4,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    marginBottom: 16,
  },
  modalTitle: { fontSize: 18, fontWeight: "700", color: COLORS.textDark },
  modalEmail: { fontSize: 13, color: COLORS.textMid, marginBottom: 16 },
  fieldLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.textMid,
    marginBottom: 6,
    textTransform: "uppercase",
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
  tipoRow: { flexDirection: "row", gap: 10, marginBottom: 16 },
  tipoOption: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    alignItems: "center",
    backgroundColor: COLORS.white,
  },
  tipoOptionActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
  },
  tipoOptionText: { fontSize: 14, fontWeight: "600", color: COLORS.textMid },
  tipoOptionTextActive: { color: COLORS.primary, fontWeight: "700" },
  modalActions: { flexDirection: "row", gap: 12, marginTop: 8, marginBottom: 4 },
  cancelBtn: {
    flex: 1,
    height: 50,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    justifyContent: "center",
    alignItems: "center",
  },
  cancelBtnText: { fontSize: 15, fontWeight: "600", color: COLORS.textMid },
  saveBtn: {
    flex: 2,
    height: 50,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    justifyContent: "center",
    alignItems: "center",
  },
  saveBtnText: { fontSize: 15, fontWeight: "700", color: COLORS.white },
});
