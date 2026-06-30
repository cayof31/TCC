import React, { useCallback, useContext } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  StatusBar,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { AuthContext } from '@/contexts/AuthContexts';
import {
  NotificationsContext,
  NotificationItem,
} from '@/contexts/NotificationsContext';
import { COLORS } from '@/constants/Colors';

function statusColor(status: string) {
  if (status === 'Resolvido') return COLORS.success;
  if (status === 'Em andamento') return COLORS.amber;
  return COLORS.danger;
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const min = Math.floor(diff / 60000);
  if (min < 1) return 'agora';
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h} h`;
  const d = Math.floor(h / 24);
  return `${d} d`;
}

export default function NotificacoesScreen() {
  const { signed } = useContext(AuthContext);
  const { notifications, unreadCount, refresh, markRead, markAllRead } =
    useContext(NotificationsContext);
  const router = useRouter();

  // Atualiza ao abrir a aba
  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );

  if (!signed) {
    return (
      <View style={styles.guestContainer}>
        <StatusBar barStyle="light-content" backgroundColor={COLORS.primary} />
        <View style={styles.guestIcon}>
          <Ionicons
            name="notifications-off-outline"
            size={48}
            color={COLORS.primaryMid}
          />
        </View>
        <Text style={styles.guestTitle}>Faça login</Text>
        <Text style={styles.guestSubtitle}>
          As notificações sobre seus alertas aparecem aqui depois que você entra.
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

  const renderItem = ({ item }: { item: NotificationItem }) => (
    <TouchableOpacity
      style={[styles.card, !item.lida && styles.cardUnread]}
      onPress={() => markRead(item.id)}
      activeOpacity={0.85}
    >
      <View
        style={[styles.statusDot, { backgroundColor: statusColor(item.status) }]}
      />
      <View style={styles.cardBody}>
        <Text style={styles.cardMessage}>{item.mensagem}</Text>
        <View style={styles.cardMeta}>
          <View
            style={[
              styles.statusBadge,
              { borderColor: statusColor(item.status) },
            ]}
          >
            <Text
              style={[styles.statusBadgeText, { color: statusColor(item.status) }]}
            >
              {item.status}
            </Text>
          </View>
          <Text style={styles.cardTime}>{timeAgo(item.createdAt)}</Text>
        </View>
      </View>
      {!item.lida && <View style={styles.unreadDot} />}
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      {notifications.length > 0 && unreadCount > 0 && (
        <View style={styles.topBar}>
          <Text style={styles.topBarText}>
            {unreadCount} não {unreadCount === 1 ? 'lida' : 'lidas'}
          </Text>
          <TouchableOpacity onPress={markAllRead}>
            <Text style={styles.markAllText}>Marcar todas como lidas</Text>
          </TouchableOpacity>
        </View>
      )}

      <FlatList
        data={notifications}
        keyExtractor={(n) => String(n.id)}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={false}
            onRefresh={refresh}
            colors={[COLORS.primary]}
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyWrap}>
            <Ionicons
              name="notifications-outline"
              size={44}
              color={COLORS.textLight}
            />
            <Text style={styles.emptyText}>
              Nenhuma notificação ainda.{'\n'}Você será avisado quando o status de
              um alerta seu (ou reforçado) mudar.
            </Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.surface },

  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  topBarText: { fontSize: 13, color: COLORS.textMid, fontWeight: '600' },
  markAllText: { fontSize: 13, color: COLORS.primary, fontWeight: '700' },

  listContent: { padding: 16, flexGrow: 1 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  cardUnread: {
    backgroundColor: COLORS.primaryLighter,
    borderWidth: 1,
    borderColor: COLORS.primaryLight,
  },
  statusDot: { width: 10, height: 10, borderRadius: 5, marginRight: 12 },
  cardBody: { flex: 1 },
  cardMessage: { fontSize: 14, color: COLORS.textDark, lineHeight: 19 },
  cardMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    borderWidth: 1,
  },
  statusBadgeText: { fontSize: 10, fontWeight: '700' },
  cardTime: { fontSize: 12, color: COLORS.textLight },
  unreadDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: COLORS.danger,
    marginLeft: 8,
  },

  emptyWrap: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
    paddingTop: 80,
  },
  emptyText: {
    textAlign: 'center',
    color: COLORS.textLight,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 12,
  },

  // Guest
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
  },
  loginBtnText: { color: COLORS.white, fontWeight: '700', fontSize: 15 },
});
