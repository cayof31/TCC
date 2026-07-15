import React, { useContext, useEffect, useMemo, useRef, useState } from "react";
import {
  StyleSheet,
  View,
  Text,
  Alert,
  TouchableOpacity,
  Modal,
  TextInput,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Image,
  ScrollView,
  Switch,
} from "react-native";
import MapView, {
  Marker,
  Polygon,
  PROVIDER_GOOGLE,
  LongPressEvent,
  Region,
} from "react-native-maps";
import * as Location from "expo-location";
import * as ImagePicker from "expo-image-picker";
import { Ionicons } from "@expo/vector-icons";
import api from "@/services/api";
import { Report } from "@/types/Reports";
import { AuthContext } from "@/contexts/AuthContexts";
import { COLORS } from "@/constants/Colors";
import {
  CAMPI,
  CampusId,
  DEFAULT_REGION,
  classifyCampus,
  isInsideAnyCampus,
} from "@/constants/Campus";

type IoniconName = React.ComponentProps<typeof Ionicons>["name"];

// Categorias de alerta (RF07/RF08) e seus ícones no mapa e nos chips.
const CATEGORIES: { key: string; icon: IoniconName }[] = [
  { key: "Infraestrutura", icon: "construct" },
  { key: "Animal", icon: "paw" },
  { key: "Elétrico", icon: "flash" },
  { key: "Hidráulico", icon: "water" },
  { key: "Segurança", icon: "shield" },
  { key: "Outros", icon: "alert-circle" },
];

const STATUSES = ["Pendente", "Em andamento", "Resolvido"] as const;

const RESOLVED_HIDE_DAYS = 15; // Tabela 3.17: resolvidos somem após 15 dias

function categoryIcon(categoria: string): IoniconName {
  return CATEGORIES.find((c) => c.key === categoria)?.icon ?? "alert-circle";
}

function statusColor(status: string): string {
  if (status === "Resolvido") return COLORS.resolved;
  if (status === "Em andamento") return COLORS.inProgress;
  return COLORS.pending;
}

function statusBg(status: string): string {
  if (status === "Resolvido") return COLORS.successLight;
  if (status === "Em andamento") return COLORS.warningLight;
  return COLORS.dangerLight;
}

// Retorna uma cópia do Set com o item alternado (imutável, para uso no estado).
function toggleInSet<T>(set: Set<T>, value: T): Set<T> {
  const next = new Set(set);
  if (next.has(value)) next.delete(value);
  else next.add(value);
  return next;
}

export default function HomeScreen() {
  const { user, signed } = useContext(AuthContext);
  const isAdmin = signed && user?.tipo === "Administrador";

  const mapRef = useRef<MapView>(null);

  const [location, setLocation] = useState<Location.LocationObject | null>(null);
  const [reports, setReports] = useState<Report[]>([]);
  const [myLikes, setMyLikes] = useState<Set<number>>(new Set());
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);

  // Modal de criação/edição de alerta
  const [formVisible, setFormVisible] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null); // null = criação
  const [newCoordinate, setNewCoordinate] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<string>("Infraestrutura");
  const [image, setImage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Filtros (RF11)
  const [filtersVisible, setFiltersVisible] = useState(false);
  const [statusFilter, setStatusFilter] = useState<Set<string>>(new Set());
  const [categoryFilter, setCategoryFilter] = useState<Set<string>>(new Set());
  const [responsibleFilter, setResponsibleFilter] = useState<Set<number>>(
    new Set(),
  );
  const [campusFilter, setCampusFilter] = useState<"Todos" | CampusId>("Todos");
  const [includeOldResolved, setIncludeOldResolved] = useState(false);

  useEffect(() => {
    fetchReports();
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") return;
      const userLocation = await Location.getCurrentPositionAsync({});
      setLocation(userLocation);
    })();
  }, []);

  // RN04: carrega os reforços do próprio usuário para marcar os botões
  useEffect(() => {
    if (!signed) {
      setMyLikes(new Set());
      return;
    }
    (async () => {
      try {
        const { data } = await api.get<number[]>("/reports/me/likes");
        setMyLikes(new Set(data));
      } catch {
        /* silencioso: reforços são opcionais para a visualização */
      }
    })();
  }, [signed]);

  const fetchReports = async () => {
    try {
      const { data } = await api.get<Report[]>("/reports");
      setReports(data);
    } catch (error) {
      console.error("Erro ao buscar avisos:", error);
    }
  };

  // Lista de responsáveis distintos para o filtro (RF11)
  const responsibles = useMemo(() => {
    const map = new Map<number, string>();
    reports.forEach((r) => {
      if (r.user) map.set(r.user.id, r.user.nome);
    });
    return [...map.entries()].map(([id, nome]) => ({ id, nome }));
  }, [reports]);

  // Aplica todos os filtros + a regra dos resolvidos antigos (Tabela 3.17)
  const filteredReports = useMemo(() => {
    const now = Date.now();
    return reports.filter((r) => {
      if (statusFilter.size > 0 && !statusFilter.has(r.status)) return false;
      if (categoryFilter.size > 0 && !categoryFilter.has(r.categoria))
        return false;
      if (responsibleFilter.size > 0) {
        if (!r.user || !responsibleFilter.has(r.user.id)) return false;
      }
      if (campusFilter !== "Todos") {
        if (classifyCampus(r) !== campusFilter) return false;
      }
      if (r.status === "Resolvido" && !includeOldResolved) {
        const ageDays =
          (now - new Date(r.updatedAt).getTime()) / (1000 * 60 * 60 * 24);
        if (ageDays > RESOLVED_HIDE_DAYS) return false;
      }
      return true;
    });
  }, [
    reports,
    statusFilter,
    categoryFilter,
    responsibleFilter,
    campusFilter,
    includeOldResolved,
  ]);

  const activeFilterCount =
    statusFilter.size +
    categoryFilter.size +
    responsibleFilter.size +
    (campusFilter !== "Todos" ? 1 : 0) +
    (includeOldResolved ? 1 : 0);

  // ---------- Navegação no mapa ----------

  const goToCampus = (id: CampusId) => {
    const campus = CAMPI.find((c) => c.id === id);
    if (campus) mapRef.current?.animateToRegion(campus.region, 600);
  };

  const recenter = () => {
    const region: Region = location
      ? {
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
          latitudeDelta: 0.012,
          longitudeDelta: 0.012,
        }
      : DEFAULT_REGION;
    mapRef.current?.animateToRegion(region, 600);
  };

  // ---------- Criação / edição ----------

  const handleLongPress = (e: LongPressEvent) => {
    if (!signed) {
      Alert.alert(
        "Faça login",
        "Apenas usuários da comunidade acadêmica podem registrar alertas.",
      );
      return;
    }
    const coord = e.nativeEvent.coordinate;
    // RN03 (camada client-side): feedback imediato antes do envio à API
    if (!isInsideAnyCampus(coord)) {
      Alert.alert(
        "Fora do campus",
        "O alerta deve ser criado dentro de um campus da UFMT (Barra ou Pontal).",
      );
      return;
    }
    setEditingId(null);
    setNewCoordinate(coord);
    setTitle("");
    setDescription("");
    setCategory("Infraestrutura");
    setImage(null);
    setFormVisible(true);
  };

  const openEdit = (report: Report) => {
    setEditingId(report.id);
    setNewCoordinate({ latitude: report.latitude, longitude: report.longitude });
    setTitle(report.titulo);
    setDescription(report.descricao ?? "");
    setCategory(report.categoria);
    setImage(report.fotoUrl ?? null);
    setSelectedReport(null);
    setFormVisible(true);
  };

  const pickImage = () => {
    Alert.alert("Adicionar foto", "Escolha a origem da imagem:", [
      {
        text: "Câmera",
        onPress: async () => {
          const perm = await ImagePicker.requestCameraPermissionsAsync();
          if (perm.status !== "granted") {
            Alert.alert("Erro", "Precisamos de permissão para usar a câmera.");
            return;
          }
          const result = await ImagePicker.launchCameraAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: true,
            quality: 0.5,
          });
          if (!result.canceled) setImage(result.assets[0].uri);
        },
      },
      {
        text: "Galeria",
        onPress: async () => {
          const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: true,
            quality: 0.5,
          });
          if (!result.canceled) setImage(result.assets[0].uri);
        },
      },
      { text: "Cancelar", style: "cancel" },
    ]);
  };

  const handleSubmit = async () => {
    if (!title.trim()) {
      Alert.alert("Atenção", "Dê um título para o alerta.");
      return;
    }
    if (!newCoordinate) return;

    setSaving(true);
    try {
      if (editingId) {
        // Edição (RN05): PUT em JSON; a troca de foto não é suportada na edição
        await api.put(`/reports/${editingId}`, {
          titulo: title,
          descricao: description,
          categoria: category,
          latitude: newCoordinate.latitude,
          longitude: newCoordinate.longitude,
          fotoUrl: image,
        });
        Alert.alert("Pronto", "Alerta atualizado.");
      } else {
        // Criação (RF01): multipart com a foto opcional
        const formData = new FormData();
        formData.append("titulo", title);
        formData.append("descricao", description);
        formData.append("categoria", category);
        formData.append("latitude", String(newCoordinate.latitude));
        formData.append("longitude", String(newCoordinate.longitude));
        if (image) {
          formData.append("foto", {
            uri: image,
            name: `photo_${Date.now()}.jpg`,
            type: "image/jpeg",
          } as any);
        }
        await api.post("/reports", formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        Alert.alert("Sucesso", "Alerta registrado! A UFMT agradece.");
      }
      closeForm();
      fetchReports();
    } catch (error: any) {
      Alert.alert(
        "Erro",
        error.response?.data?.error || "Não foi possível salvar o alerta.",
      );
    } finally {
      setSaving(false);
    }
  };

  const closeForm = () => {
    setFormVisible(false);
    setNewCoordinate(null);
    setEditingId(null);
    setImage(null);
  };

  // ---------- Ações do card ----------

  // RN04: alterna o reforço com atualização otimista
  const toggleLike = async (report: Report) => {
    if (!signed) {
      Alert.alert("Faça login", "Entre para reforçar alertas.");
      return;
    }
    const liked = myLikes.has(report.id);
    const delta = liked ? -1 : 1;

    setMyLikes((prev) => {
      const next = new Set(prev);
      if (liked) next.delete(report.id);
      else next.add(report.id);
      return next;
    });
    applyReportChange(report.id, (r) => ({
      ...r,
      likeCount: r.likeCount + delta,
    }));

    try {
      const { data } = await api.post<{ liked: boolean; likeCount: number }>(
        `/reports/${report.id}/like`,
      );
      // Reconcilia com o servidor
      setMyLikes((prev) => {
        const next = new Set(prev);
        if (data.liked) next.add(report.id);
        else next.delete(report.id);
        return next;
      });
      applyReportChange(report.id, (r) => ({ ...r, likeCount: data.likeCount }));
    } catch {
      // Reverte
      setMyLikes((prev) => {
        const next = new Set(prev);
        if (liked) next.add(report.id);
        else next.delete(report.id);
        return next;
      });
      applyReportChange(report.id, (r) => ({
        ...r,
        likeCount: r.likeCount - delta,
      }));
      Alert.alert("Erro", "Não foi possível reforçar o alerta.");
    }
  };

  // RF09: admin altera o status pelo card
  const handleStatusChange = async (report: Report, status: string) => {
    if (report.status === status) return;
    const previous = report.status;
    applyReportChange(report.id, (r) => ({ ...r, status }));

    try {
      await api.patch(`/reports/${report.id}/status`, { status });
    } catch (error: any) {
      applyReportChange(report.id, (r) => ({ ...r, status: previous }));
      Alert.alert(
        "Erro",
        error.response?.data?.error || "Não foi possível alterar o status.",
      );
    }
  };

  // Exclusão (RN01): dono ou admin
  const handleDelete = (report: Report) => {
    Alert.alert(
      "Excluir alerta",
      `Excluir "${report.titulo}"? Esta ação não pode ser desfeita.`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Excluir",
          style: "destructive",
          onPress: async () => {
            try {
              await api.delete(`/reports/${report.id}`);
              setReports((prev) => prev.filter((r) => r.id !== report.id));
              setSelectedReport(null);
            } catch (error: any) {
              Alert.alert(
                "Erro",
                error.response?.data?.error ||
                  "Não foi possível excluir o alerta.",
              );
            }
          },
        },
      ],
    );
  };

  // Atualiza um alerta na lista e no card selecionado de forma consistente
  const applyReportChange = (id: number, fn: (r: Report) => Report) => {
    setReports((prev) => prev.map((r) => (r.id === id ? fn(r) : r)));
    setSelectedReport((prev) => (prev && prev.id === id ? fn(prev) : prev));
  };

  // ---------- Render ----------

  const selectedIsOwner = signed && selectedReport?.userId === user?.id;

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={styles.map}
        provider={PROVIDER_GOOGLE}
        showsUserLocation
        showsMyLocationButton={false}
        googleMapId="885e3c84db08e93a8bb8b586"
        initialRegion={DEFAULT_REGION}
        onPress={() => setSelectedReport(null)}
        onLongPress={handleLongPress}
      >
        {/* Perímetro dos campi (referência visual do geofencing) */}
        {CAMPI.map((campus) => (
          <Polygon
            key={campus.id}
            coordinates={campus.polygon}
            strokeColor={COLORS.primary}
            strokeWidth={1.5}
            fillColor="rgba(0,48,130,0.05)"
          />
        ))}

        {filteredReports.map((report) => {
          const color = statusColor(report.status);
          return (
            <Marker
              key={report.id}
              coordinate={{
                latitude: report.latitude,
                longitude: report.longitude,
              }}
              onPress={() => setSelectedReport(report)}
            >
              <View style={styles.markerWrap}>
                <View style={[styles.markerBubble, { borderColor: color }]}>
                  <Ionicons
                    name={categoryIcon(report.categoria)}
                    size={16}
                    color={color}
                  />
                </View>
                <View style={[styles.markerPointer, { borderTopColor: color }]} />
              </View>
            </Marker>
          );
        })}

        {newCoordinate && editingId === null && (
          <Marker coordinate={newCoordinate} opacity={0.6} />
        )}
      </MapView>

      {/* Controles sobre o mapa */}
      <View style={styles.topControls} pointerEvents="box-none">
        <TouchableOpacity
          style={styles.iconButton}
          onPress={() => setFiltersVisible(true)}
        >
          <Ionicons name="options-outline" size={22} color={COLORS.primary} />
          {activeFilterCount > 0 && <View style={styles.filterDot} />}
        </TouchableOpacity>

        <View style={styles.campusButtons}>
          {CAMPI.map((campus) => (
            <TouchableOpacity
              key={campus.id}
              style={styles.campusChip}
              onPress={() => goToCampus(campus.id)}
            >
              <Text style={styles.campusChipText}>{campus.id}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity style={styles.iconButton} onPress={recenter}>
          <Ionicons name="locate" size={22} color={COLORS.primary} />
        </TouchableOpacity>
      </View>

      {/* Card de detalhe do alerta */}
      {selectedReport && (
        <View style={styles.detailCard}>
          <ScrollView showsVerticalScrollIndicator={false}>
            <View style={styles.detailHeader}>
              <View
                style={[
                  styles.statusBadge,
                  { backgroundColor: statusBg(selectedReport.status) },
                ]}
              >
                <Text
                  style={[
                    styles.statusBadgeText,
                    { color: statusColor(selectedReport.status) },
                  ]}
                >
                  {selectedReport.status.toUpperCase()}
                </Text>
              </View>
              <TouchableOpacity onPress={() => setSelectedReport(null)}>
                <Ionicons name="close" size={24} color={COLORS.textLight} />
              </TouchableOpacity>
            </View>

            <Text style={styles.detailTitle}>{selectedReport.titulo}</Text>

            <View style={styles.detailMeta}>
              <Ionicons
                name={categoryIcon(selectedReport.categoria)}
                size={14}
                color={COLORS.primaryMid}
              />
              <Text style={styles.detailMetaText}>
                {selectedReport.categoria}
              </Text>
              {selectedReport.user && (
                <>
                  <Text style={styles.detailMetaDot}>·</Text>
                  <Ionicons
                    name="person-outline"
                    size={14}
                    color={COLORS.textLight}
                  />
                  <Text style={styles.detailMetaText}>
                    {selectedReport.user.nome}
                  </Text>
                </>
              )}
            </View>

            {selectedReport.fotoUrl && (
              <Image
                source={{ uri: selectedReport.fotoUrl }}
                style={styles.detailImage}
              />
            )}

            {selectedReport.descricao ? (
              <Text style={styles.detailDescription}>
                {selectedReport.descricao}
              </Text>
            ) : null}

            {/* RN04: reforço — botão só para usuários autenticados */}
            <View style={styles.reinforceRow}>
              {signed && (
                <TouchableOpacity
                  style={[
                    styles.reinforceBtn,
                    myLikes.has(selectedReport.id) && styles.reinforceBtnActive,
                  ]}
                  onPress={() => toggleLike(selectedReport)}
                >
                  <Ionicons
                    name="arrow-up-circle"
                    size={18}
                    color={
                      myLikes.has(selectedReport.id)
                        ? COLORS.primary
                        : COLORS.textMid
                    }
                  />
                  <Text
                    style={[
                      styles.reinforceText,
                      myLikes.has(selectedReport.id) && {
                        color: COLORS.primary,
                      },
                    ]}
                  >
                    {myLikes.has(selectedReport.id) ? "Reforçado" : "Reforçar"}
                  </Text>
                </TouchableOpacity>
              )}
              <Text style={styles.reinforceCount}>
                {selectedReport.likeCount}{" "}
                {selectedReport.likeCount === 1 ? "reforço" : "reforços"}
              </Text>
            </View>

            {/* RF09: alterar status (somente admin) */}
            {isAdmin && (
              <>
                <View style={styles.divider} />
                <View style={styles.sectionLabelRow}>
                  <Ionicons
                    name="shield-checkmark-outline"
                    size={14}
                    color={COLORS.primary}
                  />
                  <Text style={styles.sectionLabel}>ALTERAR STATUS</Text>
                </View>
                <View style={styles.statusRow}>
                  {STATUSES.map((s) => {
                    const active = selectedReport.status === s;
                    const c = statusColor(s);
                    return (
                      <TouchableOpacity
                        key={s}
                        style={[
                          styles.statusOption,
                          active && {
                            borderColor: c,
                            backgroundColor: statusBg(s),
                          },
                        ]}
                        onPress={() => handleStatusChange(selectedReport, s)}
                      >
                        <Text
                          style={[
                            styles.statusOptionText,
                            active && { color: c, fontWeight: "700" },
                          ]}
                        >
                          {s}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </>
            )}

            {/* Editar (dono) / Excluir (dono ou admin) */}
            {(selectedIsOwner || isAdmin) && <View style={styles.divider} />}
            {selectedIsOwner && (
              <TouchableOpacity
                style={styles.editBtn}
                onPress={() => openEdit(selectedReport)}
              >
                <Ionicons name="create-outline" size={18} color={COLORS.primary} />
                <Text style={styles.editBtnText}>Editar</Text>
              </TouchableOpacity>
            )}
            {(selectedIsOwner || isAdmin) && (
              <TouchableOpacity
                style={styles.deleteBtn}
                onPress={() => handleDelete(selectedReport)}
              >
                <Ionicons name="trash-outline" size={18} color={COLORS.danger} />
                <Text style={styles.deleteBtnText}>Excluir</Text>
              </TouchableOpacity>
            )}
          </ScrollView>
        </View>
      )}

      {/* Modal: criar / editar alerta */}
      <Modal
        animationType="slide"
        transparent
        visible={formVisible}
        onRequestClose={closeForm}
      >
        <TouchableOpacity
          style={styles.modalBackdrop}
          activeOpacity={1}
          onPress={closeForm}
        />
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={styles.modalSheetWrapper}
        >
          <View style={styles.modalSheet}>
            <View style={styles.sheetHandle} />
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingId ? "Editar Alerta" : "Novo Alerta"}
              </Text>
              <TouchableOpacity onPress={closeForm}>
                <Ionicons name="close-circle" size={26} color={COLORS.textLight} />
              </TouchableOpacity>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              <Text style={styles.fieldLabel}>TÍTULO *</Text>
              <View style={styles.fieldInput}>
                <TextInput
                  style={styles.textInput}
                  placeholder="Ex: Torneira com vazamento"
                  placeholderTextColor={COLORS.textLight}
                  value={title}
                  onChangeText={setTitle}
                />
              </View>

              <Text style={styles.fieldLabel}>CATEGORIA</Text>
              <View style={styles.chipsWrap}>
                {CATEGORIES.map((cat) => {
                  const active = category === cat.key;
                  return (
                    <TouchableOpacity
                      key={cat.key}
                      style={[styles.chip, active && styles.chipActive]}
                      onPress={() => setCategory(cat.key)}
                    >
                      <Ionicons
                        name={cat.icon}
                        size={15}
                        color={active ? COLORS.white : COLORS.textMid}
                      />
                      <Text
                        style={[styles.chipText, active && styles.chipTextActive]}
                      >
                        {cat.key}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.fieldLabel}>FOTO</Text>
              {editingId ? (
                image ? (
                  <Image source={{ uri: image }} style={styles.formImage} />
                ) : (
                  <Text style={styles.photoHint}>Sem foto.</Text>
                )
              ) : (
                <TouchableOpacity style={styles.photoBox} onPress={pickImage}>
                  {image ? (
                    <Image source={{ uri: image }} style={styles.formImage} />
                  ) : (
                    <>
                      <Ionicons
                        name="camera-outline"
                        size={28}
                        color={COLORS.textLight}
                      />
                      <Text style={styles.photoBoxText}>
                        Toque para adicionar foto
                      </Text>
                    </>
                  )}
                </TouchableOpacity>
              )}
              {editingId && (
                <Text style={styles.photoHint}>
                  A troca de foto não é suportada na edição.
                </Text>
              )}

              <Text style={styles.fieldLabel}>DESCRIÇÃO (OPCIONAL)</Text>
              <View style={[styles.fieldInput, styles.textArea]}>
                <TextInput
                  style={styles.textInput}
                  placeholder="Mais detalhes sobre o problema..."
                  placeholderTextColor={COLORS.textLight}
                  value={description}
                  onChangeText={setDescription}
                  multiline
                />
              </View>

              <View style={styles.modalActions}>
                <TouchableOpacity style={styles.cancelBtn} onPress={closeForm}>
                  <Text style={styles.cancelBtnText}>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.saveBtn, saving && { opacity: 0.7 }]}
                  onPress={handleSubmit}
                  disabled={saving}
                >
                  {saving ? (
                    <ActivityIndicator color={COLORS.white} />
                  ) : (
                    <Text style={styles.saveBtnText}>
                      {editingId ? "Salvar" : "Registrar Alerta"}
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Modal: filtros */}
      <Modal
        animationType="slide"
        transparent
        visible={filtersVisible}
        onRequestClose={() => setFiltersVisible(false)}
      >
        <TouchableOpacity
          style={styles.modalBackdrop}
          activeOpacity={1}
          onPress={() => setFiltersVisible(false)}
        />
        <View style={styles.modalSheetWrapper}>
        <View style={styles.modalSheet}>
          <View style={styles.sheetHandle} />
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Filtros</Text>
            {activeFilterCount > 0 && (
              <TouchableOpacity
                onPress={() => {
                  setStatusFilter(new Set());
                  setCategoryFilter(new Set());
                  setResponsibleFilter(new Set());
                  setCampusFilter("Todos");
                  setIncludeOldResolved(false);
                }}
              >
                <Text style={styles.clearText}>Limpar</Text>
              </TouchableOpacity>
            )}
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Status */}
            <View style={styles.chipsWrap}>
              {STATUSES.map((s) => {
                const active = statusFilter.has(s);
                const c = statusColor(s);
                return (
                  <TouchableOpacity
                    key={s}
                    style={[
                      styles.statusChip,
                      { borderColor: c },
                      active && { backgroundColor: statusBg(s) },
                    ]}
                    onPress={() => setStatusFilter(toggleInSet(statusFilter, s))}
                  >
                    <Text style={[styles.statusChipText, { color: c }]}>{s}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Resolvidos antigos (Tabela 3.17) */}
            <View style={styles.switchRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.switchTitle}>Incluir resolvidos antigos</Text>
                <Text style={styles.switchSubtitle}>
                  Exibe alertas resolvidos há mais de {RESOLVED_HIDE_DAYS} dias
                </Text>
              </View>
              <Switch
                value={includeOldResolved}
                onValueChange={setIncludeOldResolved}
                trackColor={{ true: COLORS.primaryMid, false: COLORS.border }}
                thumbColor={COLORS.white}
              />
            </View>

            {/* Localização */}
            <Text style={styles.filterSectionLabel}>LOCALIZAÇÃO</Text>
            <View style={styles.chipsWrap}>
              <TouchableOpacity
                style={[
                  styles.outlineChip,
                  campusFilter === "Todos" && styles.outlineChipActive,
                ]}
                onPress={() => setCampusFilter("Todos")}
              >
                <Text
                  style={[
                    styles.outlineChipText,
                    campusFilter === "Todos" && styles.outlineChipTextActive,
                  ]}
                >
                  Todos
                </Text>
              </TouchableOpacity>
              {CAMPI.map((campus) => {
                const active = campusFilter === campus.id;
                return (
                  <TouchableOpacity
                    key={campus.id}
                    style={[
                      styles.outlineChip,
                      active && styles.outlineChipActive,
                    ]}
                    onPress={() => setCampusFilter(campus.id)}
                  >
                    <Text
                      style={[
                        styles.outlineChipText,
                        active && styles.outlineChipTextActive,
                      ]}
                    >
                      {campus.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Categoria */}
            <Text style={styles.filterSectionLabel}>CATEGORIA</Text>
            <View style={styles.chipsWrap}>
              {CATEGORIES.map((cat) => {
                const active = categoryFilter.has(cat.key);
                return (
                  <TouchableOpacity
                    key={cat.key}
                    style={[styles.outlineChip, active && styles.outlineChipActive]}
                    onPress={() =>
                      setCategoryFilter(toggleInSet(categoryFilter, cat.key))
                    }
                  >
                    <Ionicons
                      name={cat.icon}
                      size={14}
                      color={active ? COLORS.primary : COLORS.textMid}
                    />
                    <Text
                      style={[
                        styles.outlineChipText,
                        active && styles.outlineChipTextActive,
                      ]}
                    >
                      {cat.key}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <Text style={styles.hintText}>
              Nenhuma selecionada = exibe todas
            </Text>

            {/* Responsável */}
            {responsibles.length > 0 && (
              <>
                <Text style={styles.filterSectionLabel}>RESPONSÁVEL</Text>
                <View style={styles.chipsWrap}>
                  {responsibles.map((r) => {
                    const active = responsibleFilter.has(r.id);
                    return (
                      <TouchableOpacity
                        key={r.id}
                        style={[
                          styles.outlineChip,
                          active && styles.outlineChipActive,
                        ]}
                        onPress={() =>
                          setResponsibleFilter(toggleInSet(responsibleFilter, r.id))
                        }
                      >
                        <Ionicons
                          name="person-outline"
                          size={14}
                          color={active ? COLORS.primary : COLORS.textMid}
                        />
                        <Text
                          style={[
                            styles.outlineChipText,
                            active && styles.outlineChipTextActive,
                          ]}
                        >
                          {r.nome}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </>
            )}

            <TouchableOpacity
              style={styles.applyBtn}
              onPress={() => setFiltersVisible(false)}
            >
              <Text style={styles.applyBtnText}>
                Ver {filteredReports.length}{" "}
                {filteredReports.length === 1 ? "alerta" : "alertas"}
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  map: { width: "100%", height: "100%" },

  // Marcadores
  markerWrap: { alignItems: "center" },
  markerBubble: {
    width: 34,
    height: 34,
    borderRadius: 17,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: COLORS.white,
    borderWidth: 2.5,
  },
  markerPointer: {
    width: 0,
    height: 0,
    borderLeftWidth: 5,
    borderRightWidth: 5,
    borderTopWidth: 7,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
    marginTop: -1,
  },

  // Controles do topo
  topControls: {
    position: "absolute",
    top: 12,
    left: 12,
    right: 12,
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
  },
  iconButton: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: COLORS.white,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 4,
  },
  filterDot: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: COLORS.danger,
  },
  campusButtons: { flexDirection: "row", gap: 8 },
  campusChip: {
    backgroundColor: COLORS.white,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 4,
  },
  campusChipText: { fontSize: 14, fontWeight: "700", color: COLORS.primary },

  // Card de detalhe
  detailCard: {
    position: "absolute",
    bottom: 16,
    left: 12,
    right: 12,
    backgroundColor: COLORS.white,
    borderRadius: 18,
    padding: 16,
    maxHeight: "62%",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 10,
  },
  detailHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusBadgeText: { fontSize: 11, fontWeight: "800", letterSpacing: 0.5 },
  detailTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: COLORS.textDark,
    marginBottom: 6,
  },
  detailMeta: { flexDirection: "row", alignItems: "center", gap: 4 },
  detailMetaText: { fontSize: 13, color: COLORS.textMid },
  detailMetaDot: { fontSize: 13, color: COLORS.textLight, marginHorizontal: 2 },
  detailImage: {
    width: "100%",
    height: 180,
    borderRadius: 12,
    marginTop: 12,
  },
  detailDescription: {
    fontSize: 14,
    color: COLORS.textMid,
    lineHeight: 20,
    marginTop: 12,
  },

  reinforceRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginTop: 14,
  },
  reinforceBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  reinforceBtnActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
  },
  reinforceText: { fontSize: 14, fontWeight: "600", color: COLORS.textMid },
  reinforceCount: { fontSize: 13, color: COLORS.textLight },

  divider: { height: 1, backgroundColor: COLORS.border, marginVertical: 14 },
  sectionLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 10,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.primary,
    letterSpacing: 0.5,
  },
  statusRow: { flexDirection: "row", gap: 8 },
  statusOption: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    alignItems: "center",
  },
  statusOptionText: { fontSize: 13, fontWeight: "600", color: COLORS.textMid },

  editBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 13,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: COLORS.primaryLight,
    marginBottom: 10,
  },
  editBtnText: { fontSize: 15, fontWeight: "700", color: COLORS.primary },
  deleteBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 13,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: COLORS.dangerLight,
  },
  deleteBtnText: { fontSize: 15, fontWeight: "700", color: COLORS.danger },

  // Modais (folha inferior) — padrão usado em perfil/admin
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
    maxHeight: "100%",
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
  clearText: { fontSize: 14, fontWeight: "700", color: COLORS.primary },

  fieldLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.textMid,
    marginBottom: 8,
    letterSpacing: 0.4,
  },
  fieldInput: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 18,
  },
  textArea: { minHeight: 70 },
  textInput: { fontSize: 15, color: COLORS.textDark },

  // Chips
  chipsWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 8 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
  },
  chipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  chipText: { fontSize: 13, fontWeight: "600", color: COLORS.textMid },
  chipTextActive: { color: COLORS.white },

  statusChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1.5,
    backgroundColor: COLORS.white,
  },
  statusChipText: { fontSize: 13, fontWeight: "700" },

  outlineChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
  },
  outlineChipActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
  },
  outlineChipText: { fontSize: 13, fontWeight: "600", color: COLORS.textMid },
  outlineChipTextActive: { color: COLORS.primary },

  // Foto
  photoBox: {
    height: 130,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderStyle: "dashed",
    backgroundColor: COLORS.surface,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 18,
  },
  photoBoxText: { fontSize: 13, color: COLORS.textLight, marginTop: 8 },
  formImage: { width: "100%", height: 180, borderRadius: 12, marginBottom: 8 },
  photoHint: { fontSize: 12, color: COLORS.textLight, marginBottom: 18 },

  // Switch (resolvidos antigos)
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginTop: 8,
    marginBottom: 4,
  },
  switchTitle: { fontSize: 14, fontWeight: "600", color: COLORS.textDark },
  switchSubtitle: { fontSize: 12, color: COLORS.textLight, marginTop: 2 },

  filterSectionLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.textLight,
    letterSpacing: 0.6,
    marginTop: 18,
    marginBottom: 10,
  },
  hintText: { fontSize: 12, color: COLORS.textLight, fontStyle: "italic" },

  applyBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: "center",
    marginTop: 22,
    marginBottom: 8,
  },
  applyBtnText: { fontSize: 15, fontWeight: "700", color: COLORS.white },

  // Ações do modal de formulário
  modalActions: { flexDirection: "row", gap: 12, marginTop: 8, marginBottom: 8 },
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
