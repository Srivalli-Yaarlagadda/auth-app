import { AppButton } from '@/components/AppButton';
import { Typography } from '@/components/Typography';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { useCommute } from '@/hooks/useCommute';
import { getOffice, openNavigation, Place } from '@/services/locationService';
import { makeStyles } from '@/theme/makeStyles';
import { formatDistance, formatDuration } from '@/utils/geo';
import { Ionicons } from '@expo/vector-icons';
import { Redirect, useFocusEffect, useRouter } from 'expo-router';
import { ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, StyleSheet, View } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const useStyles = makeStyles((c) => ({
  screen: { flex: 1, backgroundColor: c.background },
  card: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: c.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 18,
    borderWidth: 1,
    borderColor: c.border,
    elevation: 12,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: -3 },
  },
  fab: {
    position: 'absolute',
    right: 16,
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: c.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: c.border,
    elevation: 6,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  officeRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 },
  pin: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: c.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: { fontSize: 17, fontWeight: '700' },
  stats: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: c.surfaceAlt,
    borderRadius: 14,
    paddingVertical: 12,
    marginBottom: 8,
  },
  stat: { flex: 1, alignItems: 'center', gap: 2 },
  statValue: { fontSize: 22, fontWeight: '700' },
  statDivider: { width: 1, height: 36, backgroundColor: c.border },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 },
  links: { flexDirection: 'row', justifyContent: 'space-around', paddingVertical: 12 },
  link: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  linkText: { color: c.primary, fontWeight: '600' },
}));

export default function CommuteScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const styles = useStyles();
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const mapRef = useRef<MapView>(null);

  const [office, setOffice] = useState<Place | null>(null);
  const [officeLoaded, setOfficeLoaded] = useState(false);
  const [mapReady, setMapReady] = useState(false);

  const {
    permission,
    current,
    accuracy,
    locating,
    locationError,
    route,
    routing,
    straight,
    refresh,
    retry,
  } = useCommute(office);

  // Reload the office every time this screen comes back into focus (after editing it)
  useFocusEffect(
    useCallback(() => {
      if (!user) return;
      getOffice(user.id).then((o) => {
        setOffice(o);
        setOfficeLoaded(true);
      });
    }, [user?.id])
  );

  // Fit the map to show you, the route and the office
  const hasCurrent = !!current;
  useEffect(() => {
    if (!office || !mapReady || !mapRef.current) return;

    const points =
      route && route.coords.length > 1 ? route.coords : current ? [current, office] : [];

    if (points.length < 2) {
      mapRef.current.animateToRegion(
        { latitude: office.latitude, longitude: office.longitude, latitudeDelta: 0.01, longitudeDelta: 0.01 },
        500
      );
      return;
    }
    mapRef.current.fitToCoordinates(points, {
      edgePadding: { top: 60, right: 50, bottom: 320, left: 50 },
      animated: true,
    });
  }, [office?.latitude, office?.longitude, route, hasCurrent, mapReady]);

  if (!user) return <Redirect href="/login" />;

  const arrived = straight != null && straight < 100;
  const distanceM = route?.distanceM ?? straight;

  const centerOnMe = () => {
    if (!current) return;
    mapRef.current?.animateToRegion(
      { latitude: current.latitude, longitude: current.longitude, latitudeDelta: 0.01, longitudeDelta: 0.01 },
      500
    );
  };

  // ----- bottom card content -----
  let body: ReactNode;

  if (!officeLoaded) {
    body = <ActivityIndicator color={colors.primary} style={{ marginVertical: 20 }} />;
  } else if (!office) {
    body = (
      <>
        <Typography style={styles.cardTitle}>Set your office</Typography>
        <Typography variant="caption" style={{ marginTop: 4, marginBottom: 8 }}>
          Save your office location to see the route and travel time from where you are.
        </Typography>
        <AppButton title="Set office location" onPress={() => router.push('/set-office')} />
      </>
    );
  } else {
    let status: ReactNode;

    if (permission === 'checking' || (locating && !current)) {
      status = (
        <View style={styles.statusRow}>
          <ActivityIndicator color={colors.primary} />
          <Typography variant="caption">Getting your location…</Typography>
        </View>
      );
    } else if (permission === 'denied') {
      status = (
        <>
          <Typography variant="caption">Location permission is needed to show your route.</Typography>
          <AppButton title="Allow location" onPress={retry} />
        </>
      );
    } else if (permission === 'blocked') {
      status = (
        <>
          <Typography variant="caption">
            Location is blocked for this app. Enable it in your device settings.
          </Typography>
          <AppButton title="Open settings" onPress={() => Linking.openSettings()} />
        </>
      );
    } else if (!current) {
      status = (
        <>
          <Typography variant="caption" style={{ color: colors.danger }}>
            {locationError ?? 'Waiting for your location…'}
          </Typography>
          <AppButton title="Try again" onPress={retry} />
        </>
      );
    } else if (arrived) {
      status = (
        <Typography style={[styles.cardTitle, { textAlign: 'center', paddingVertical: 12 }]}>
          You have arrived at {office.name} 🎉
        </Typography>
      );
    } else {
      status = (
        <>
          <View style={styles.stats}>
            <View style={styles.stat}>
              <Typography variant="caption">Distance</Typography>
              <Typography style={styles.statValue}>
                {distanceM != null ? formatDistance(distanceM) : '—'}
              </Typography>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.stat}>
              <Typography variant="caption">By car</Typography>
              <Typography style={styles.statValue}>
                {route ? formatDuration(route.durationS) : routing ? '…' : '—'}
              </Typography>
            </View>
          </View>
          {accuracy != null && (
            <Typography variant="caption" style={{ marginBottom: 4 }}>
              Location accuracy: ±{Math.round(accuracy)} m
            </Typography>
          )}
          {route?.estimated && (
            <Typography variant="caption" style={{ marginBottom: 4 }}>
              Straight-line estimate. The route service is not reachable right now.
            </Typography>
          )}
          <AppButton title="Start navigation" onPress={() => openNavigation(office)} />
        </>
      );
    }

    body = (
      <>
        <View style={styles.officeRow}>
          <View style={styles.pin}>
            <Ionicons name="business" size={18} color={colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Typography style={styles.cardTitle} numberOfLines={1}>{office.name}</Typography>
            <Typography variant="caption" numberOfLines={2}>{office.address}</Typography>
          </View>
        </View>

        {status}

        <View style={styles.links}>
          {permission === 'granted' && (
            <Pressable style={styles.link} onPress={refresh} hitSlop={8}>
              <Ionicons name="refresh" size={18} color={colors.primary} />
              <Typography style={styles.linkText}>Refresh</Typography>
            </Pressable>
          )}
          <Pressable style={styles.link} onPress={() => router.push('/set-office')} hitSlop={8}>
            <Ionicons name="create-outline" size={18} color={colors.primary} />
            <Typography style={styles.linkText}>Change office</Typography>
          </Pressable>
        </View>
      </>
    );
  }

  return (
    <View style={styles.screen}>
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        initialRegion={{
          latitude: office?.latitude ?? current?.latitude ?? 12.9716,
          longitude: office?.longitude ?? current?.longitude ?? 77.5946,
          latitudeDelta: 0.05,
          longitudeDelta: 0.05,
        }}
        showsUserLocation={permission === 'granted'}
        showsMyLocationButton={false}
        toolbarEnabled={false}
        userInterfaceStyle={isDark ? 'dark' : 'light'}
        onMapReady={() => setMapReady(true)}
      >
        {office && (
          <Marker
            coordinate={office}
            title={office.name}
            description={office.address}
            pinColor={colors.danger}
          />
        )}
        {route && route.coords.length > 1 && (
          <Polyline
            coordinates={route.coords}
            strokeColor={colors.primary}
            strokeWidth={5}
            lineDashPattern={route.estimated ? [10, 10] : undefined}
          />
        )}
      </MapView>

      {permission === 'granted' && current && (
        <Pressable style={[styles.fab, { top: 16 }]} onPress={centerOnMe} hitSlop={8}>
          <Ionicons name="locate" size={22} color={colors.primary} />
        </Pressable>
      )}

      <View style={[styles.card, { paddingBottom: insets.bottom + 8 }]}>{body}</View>
    </View>
  );
}