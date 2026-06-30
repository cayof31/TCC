import React, { useContext } from "react";
import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { ActivityIndicator, View, Platform } from "react-native";
import { AuthContext } from "@/contexts/AuthContexts";
import { NotificationsContext } from "@/contexts/NotificationsContext";
import { COLORS } from "@/constants/Colors";

type IoniconName = React.ComponentProps<typeof Ionicons>["name"];

function IonIcon({ name, color, size = 24 }: { name: IoniconName; color: string; size?: number }) {
  return <Ionicons name={name} size={size} color={color} />;
}

export default function TabLayout() {
  const { loading, signed } = useContext(AuthContext);
  const { unreadCount } = useContext(NotificationsContext);

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: COLORS.white }}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: COLORS.white,
        tabBarInactiveTintColor: "rgba(255,255,255,0.5)",
        tabBarStyle: {
          backgroundColor: COLORS.primary,
          borderTopWidth: 0,
          height: Platform.OS === "ios" ? 84 : 62,
          paddingBottom: Platform.OS === "ios" ? 24 : 8,
          paddingTop: 8,
          elevation: 12,
          shadowColor: COLORS.primary,
          shadowOffset: { width: 0, height: -3 },
          shadowOpacity: 0.2,
          shadowRadius: 8,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: "600",
          marginTop: 2,
        },
        headerStyle: {
          backgroundColor: COLORS.primary,
          elevation: 0,
          shadowOpacity: 0,
        },
        headerTintColor: COLORS.white,
        headerTitleStyle: {
          fontWeight: "700",
          fontSize: 17,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Mapa",
          headerTitle: "Alerta UFMT",
          tabBarIcon: ({ color, size }) => (
            <IonIcon name="map" color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="notificacoes"
        options={{
          title: "Avisos",
          headerTitle: "Notificações",
          // Esconde a aba para visitantes (não logados)
          href: signed ? undefined : null,
          tabBarBadge: unreadCount > 0 ? unreadCount : undefined,
          tabBarBadgeStyle: {
            backgroundColor: COLORS.danger,
            color: COLORS.white,
            fontSize: 10,
          },
          tabBarIcon: ({ color, size }) => (
            <IonIcon name="notifications" color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="perfil"
        options={{
          title: "Perfil",
          tabBarIcon: ({ color, size }) => (
            <IonIcon name="person" color={color} size={size} />
          ),
        }}
      />
    </Tabs>
  );
}
