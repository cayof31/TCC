import React, { useEffect, useState } from "react";
import {
  StyleSheet,
  View,
  Alert,
  Text,
  TouchableOpacity,
  Modal,
  TextInput,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Image,
} from "react-native";
import MapView, {
  Marker,
  PROVIDER_GOOGLE,
  LongPressEvent,
} from "react-native-maps";
import * as Location from "expo-location";
import * as ImagePicker from "expo-image-picker";
import { Ionicons } from "@expo/vector-icons";
import api from "@/services/api";
import { Report } from "@/types/Reports";
import { getParamValue } from "expo-router/build/fork/getStateFromPath-forks";
import { getParamName } from "expo-router/build/fork/getPathFromState-forks";


export default function HomeScreen() {
  const [location, setLocation] = useState<Location.LocationObject | null>(
    null,
  );
  const [reports, setReports] = useState<Report[]>([]); // Estado para guardar os avisos

  const [selectedReport, setSelectedReport] = useState<Report | null>(null);

  const [image, setImage] = useState<string | null>(null); // Estado para guardar a foto temporária

  const handleMarkerPress = (report: Report) => {
    setSelectedReport(report);
  };

  const [modalVisible, setModalVisible] = useState(false);
  const [newCoordinate, setNewCoordinate] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Infraestrutura"); // Valor padrão
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchReports();
    (async () => {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        Alert.alert(
          "Permissão negada",
          "Precisamos da sua localização para mostrar o mapa.",
        );
        return;
      }

      let userLocation = await Location.getCurrentPositionAsync({});
      setLocation(userLocation);
    })();
  }, []);

  // 2. Função para buscar dados no Backend (Node.js)
  const fetchReports = async () => {
    try {
      const response = await api.get("/reports");
      setReports(response.data); // Salva os dados no estado
      console.log("Avisos carregados:", response.data.length);
    } catch (error) {
      console.error("Erro ao buscar avisos:", error);
      // Dica: Não mostre alerta de erro toda hora, pode ser chato se a conexão cair
    }
  };
  const handleLongPress = (e: LongPressEvent) => {
    const coord = e.nativeEvent.coordinate;
    setNewCoordinate(coord);
    setModalVisible(true); // Abre a janelinha
  };
  const handleSaveReport = async () => {
    if (!title.trim()) {
      Alert.alert("Erro", "Por favor, dê um título para o problema.");
      return;
    }

    if (!newCoordinate) return;

    setLoading(true);
    try {
      // Envia para o Node.js
      
      const formData = new FormData();
      formData.append("titulo", title);
      formData.append("descricao", description);
      formData.append("categoria", category);
      // Convertendo números para string, pois FormData só aceita string
      formData.append("latitude", String(newCoordinate.latitude));
      formData.append("longitude", String(newCoordinate.longitude));

      // SE TIVER FOTO, ANEXA ELA
      if (image) {
        // O React Native precisa desse objeto específico para entender que é um arquivo
        formData.append("foto", {
          uri: image,
          name: `photo_${Date.now()}.jpg`, // Nome do arquivo
          type: "image/jpeg", // Tipo Mime
        } as any); // 'as any' para evitar erro de tipagem do TypeScript no RN
      }

      // Envia para o Node.js com o header correto
      await api.post("/reports", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      Alert.alert("Sucesso", "Aviso registrado! A UFMT agradece.");
      setNewCoordinate(null);
      setModalVisible(false);
      setTitle("");
      setDescription("");
      fetchReports(); // Atualiza o mapa para mostrar o novo pino
    } catch (error) {
      console.error(error);
      Alert.alert("Erro", "Não foi possível salvar o aviso.");
    } finally {
      setLoading(false);
    }
  };
  const pickImage = async () => {
    Alert.alert("Adicionar Foto", "Escolha a origem da foto:", [
      {
        text: "Câmera",
        onPress: async () => {
          const permission = await ImagePicker.requestCameraPermissionsAsync();
          if (permission.status !== "granted") {
            Alert.alert("Erro", "Precisamos de permissão para usar a câmera!");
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

      const userId = getParamName("userId");

  return (
    <View style={styles.container}>
      <MapView
        style={styles.map}
        provider={PROVIDER_GOOGLE} // Garante o mapa do Google
        showsUserLocation={true} // Mostra a bolinha azul onde eu estou
        googleMapId="885e3c84db08e93a8bb8b586"
        initialRegion={{
          latitude: -15.876659854537438, // Posição padrão (UFMT)
          longitude: -52.313098130436614,
          latitudeDelta: 0.015,
          longitudeDelta: 0.0121,
        }}
        onPress={() => setSelectedReport(null)}
        onLongPress={handleLongPress}
      >
        {/* Renderiza todos os avisos vindos do banco */}
        {reports.map((report) => (
          <Marker
            key={report.id}
            coordinate={{
              latitude: report.latitude,
              longitude: report.longitude,
            }}
            pinColor={report.status === "Resolvido" ? "green" : "red"}
            onPress={() => handleMarkerPress(report)}
          >
            <View
              style={[
                styles.customMarker,
                {
                  backgroundColor:
                    report.status === "Resolvido" ? "#4CAF50" : "#F44336",
                },
              ]}
            >
              <Text style={styles.markerText}>
                {report.categoria === "urgente"
                  ? "🚨"
                  : report.categoria === "Infra"
                    ? "🚧"
                    : report.categoria === "seguranca"
                      ? "🔒"
                      : "⚠️"}
              </Text>
            </View>
          </Marker>
        ))}

        {newCoordinate && (
          <Marker coordinate={newCoordinate} pinColor="blue" opacity={0.5} />
        )}
      </MapView>
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={styles.modalOverlay}
        >
          <View style={styles.modalView}>
            <Text style={styles.modalTitle}>Novo Aviso</Text>

            <Text style={styles.label}>O que está acontecendo?</Text>
            <TextInput
              style={styles.input}
              placeholder="Ex: Torneira vazando"
              value={title}
              onChangeText={setTitle}
            />
            <Text style={styles.label}>Foto do Problema</Text>
            <View style={{ alignItems: "center", marginBottom: 15 }}>
              <TouchableOpacity onPress={pickImage} style={styles.photoButton}>
                <Ionicons name="camera" size={24} color="white" />
                <Text style={styles.photoButtonText}>
                  {image ? "Alterar Foto" : "Tirar Foto"}
                </Text>
              </TouchableOpacity>

              {image && (
                <Image
                  source={{ uri: image }}
                  style={{
                    width: "100%",
                    height: 200,
                    borderRadius: 10,
                    marginTop: 10,
                  }}
                />
              )}
            </View>

            <Text style={styles.label}>Categoria</Text>
            <View style={styles.row}>
              {["Infra", "Elétrico", "Hidráulico", "Outros"].map((cat) => (
                <TouchableOpacity
                  key={cat}
                  style={[
                    styles.catButton,
                    category === cat && styles.catButtonSelected,
                  ]}
                  onPress={() => setCategory(cat)}
                >
                  <Text
                    style={[
                      styles.catText,
                      category === cat && styles.catTextSelected,
                    ]}
                  >
                    {cat}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
              <Text>{userId}</Text>
              <Text></Text>
            <Text style={styles.label}>Descrição (Opcional)</Text>
            <TextInput
              style={[styles.input, { height: 60 }]}
              placeholder="Detalhes adicionais..."
              multiline
              value={description}
              onChangeText={setDescription}
            />

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.button, styles.buttonCancel]}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.textStyle}>Cancelar</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.button, styles.buttonSave]}
                onPress={handleSaveReport}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color="#FFF" />
                ) : (
                  <Text style={styles.textStyle}>Salvar</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
      {selectedReport && (
        <View style={styles.floatingCard}>
          <Text style={styles.cardTitle}>{selectedReport.titulo}</Text>
          {selectedReport.fotoUrl && (
            <Image
              source={{ uri: selectedReport.fotoUrl }}
              style={{
                width: "100%",
                height: 200,
                borderRadius: 10,
                marginTop: 10,
              }}
            />
          )}
          <Text style={styles.cardCategory}>{selectedReport.categoria}</Text>
          <Text style={styles.cardDescription} numberOfLines={2}>
            {selectedReport.descricao}
          </Text>
          <Text style={styles.cardStatus}>Status: {selectedReport.status}</Text>

          <TouchableOpacity
            style={styles.closeCard}
            onPress={() => setSelectedReport(null)}
          >
            <Text style={styles.closeCardText}>✕</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  map: { width: "100%", height: "100%" },

  customMarker: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "white",
  },
  markerText: {
    fontSize: 18,
  },

  floatingCard: {
    position: "absolute",
    bottom: 20,
    left: 20,
    right: 20,
    backgroundColor: "white",
    borderRadius: 12,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 8,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 6,
  },
  cardCategory: {
    fontSize: 12,
    color: "#666",
    marginBottom: 6,
    fontStyle: "italic",
  },
  cardDescription: {
    fontSize: 14,
    color: "#333",
    marginBottom: 8,
    lineHeight: 18,
  },
  cardStatus: {
    fontSize: 12,
    fontWeight: "bold",
    color: "#007AFF",
  },
  closeCard: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#f0f0f0",
    justifyContent: "center",
    alignItems: "center",
  },
  closeCardText: {
    fontSize: 14,
    color: "#666",
    fontWeight: "bold",
  },
  modalOverlay: { flex: 1, justifyContent: "flex-end" },
  modalView: {
    backgroundColor: "white",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 25,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.25,
    elevation: 5,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 15,
    textAlign: "center",
  },
  label: { fontWeight: "600", marginBottom: 5, color: "#333" },
  input: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    padding: 10,
    marginBottom: 15,
    backgroundColor: "#f9f9f9",
  },
  row: { flexDirection: "row", flexWrap: "wrap", marginBottom: 15 },
  catButton: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#ccc",
    marginRight: 8,
    marginBottom: 8,
  },
  catButtonSelected: { backgroundColor: "#007AFF", borderColor: "#007AFF" },
  catText: { fontSize: 12, color: "#333" },
  catTextSelected: { color: "white", fontWeight: "bold" },
  modalButtons: { flexDirection: "row", justifyContent: "space-between" },
  button: {
    borderRadius: 10,
    padding: 12,
    elevation: 2,
    width: "48%",
    alignItems: "center",
  },
  buttonCancel: { backgroundColor: "#ff5c5c" },
  buttonSave: { backgroundColor: "#2196F3" },
  textStyle: { color: "white", fontWeight: "bold" },
  photoButton: {
  flexDirection: 'row',
  backgroundColor: '#4CAF50', 
  padding: 10,
  borderRadius: 8,
  alignItems: 'center',
  justifyContent: 'center',
  width: '100%',
},
photoButtonText: {
  color: 'white',
  fontWeight: 'bold',
  marginLeft: 10,
},
});
