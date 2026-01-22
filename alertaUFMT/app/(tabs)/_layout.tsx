import React, { useContext } from "react";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { AntDesign, Feather, FontAwesome5, Ionicons } from "@expo/vector-icons";
import { Link, Redirect, Tabs } from "expo-router";
import { ActivityIndicator, Pressable, StyleProp, TextStyle, View, ViewStyle } from "react-native";

import Colors from "@/constants/Colors";
import { useColorScheme } from "@/components/useColorScheme";
import { useClientOnlyValue } from "@/components/useClientOnlyValue";
import { AuthContext } from "@/contexts/AuthContexts";

interface TabBarIconProps {
  library?:
    | "MaterialIcons"
    | "FontAwesome5"
    | "Ionicons"
    | "AntDesign"
    | "Feather";
  name: string;
  color: string;
  size?: number;
  style?: StyleProp<TextStyle>;
}

function TabBarIcon({
  library = "MaterialIcons",
  name,
  color,
  size = 28,
  style,
}: TabBarIconProps) {
  const iconStyle = { marginBottom: -3 };

  switch (library) {
    case "FontAwesome5":
      return (
        <FontAwesome5
          name={name as any}
          size={size}
          color={color}
          style={[iconStyle, style]}
        />
      );
    case "Ionicons":
      return (
        <Ionicons
          name={name as any}
          size={size}
          color={color}
          style={[iconStyle, style]}
        />
      );
    case "AntDesign":
      return (
        <AntDesign
          name={name as any}
          size={size}
          color={color}
          style={[iconStyle, style]}
        />
      );
    case "Feather":
      return (
        <Feather
          name={name as any}
          size={size}
          color={color}
          style={[iconStyle, style]}
        />
      );
    default:
      return (
        <MaterialIcons
          name={name as any}
          size={size}
          color={color}
          style={[iconStyle, style]}
        />
      );
  }
}

export default function TabLayout() {
  const { signed, loading } = useContext(AuthContext);

  // Mostra loading enquanto verifica autenticação
  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  // Redireciona para login se não estiver autenticado
  if (!signed) {
    // console.log("User not signed, redirecting to login...");
    return <Redirect href="/auth/login" />;
    // router.navigate("/auth/login");
  }
  const colorScheme = useColorScheme();
  return (
      <Tabs
        screenOptions={{
          tabBarActiveTintColor: Colors[colorScheme ?? "light"].tint,
          // Disable the static render of the header on web
          // to prevent a hydration error in React Navigation v6.
          headerShown: useClientOnlyValue(false, true),
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: "Alerta UFMT - começando o app",
            tabBarIcon: ({ color }) => (
              <TabBarIcon library="MaterialIcons" name="home" color={color} />
            ),
            headerRight: () => (
              <Link href="/modal" asChild>
                <Pressable>
                  {({ pressed }) => (
                    <TabBarIcon
                      library="FontAwesome5"
                      name="info-circle"
                      size={25}
                      color={Colors[colorScheme ?? "light"].text}
                      style={{ marginRight: 15, opacity: pressed ? 0.5 : 1 }}
                    />
                  )}
                </Pressable>
              </Link>
            ),
          }}
        />
        <Tabs.Screen
          name="perfil"
          options={{
            title: "Perfil",
            tabBarIcon: ({ color }) => (
              <TabBarIcon library="Feather" name="user" color={color} />
            ),
          }}
        />
      </Tabs>
  );
}
