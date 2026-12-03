import { AppButton } from '@/components/AppButton';
import { AppInput } from '@/components/AppInput';
import { Typography } from '@/components/Typography';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import {
    describeCoord,
    ensureLocationPermission,
    getCurrentCoord,
    getOffice,
    removeOffice,
    saveOffice,
    searchAddress,
} from '@/services/locationService';
import { makeStyles } from '@/theme/makeStyles';
import { Coord } from '@/utils/geo';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { Redirect, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Keyboard,
    KeyboardAvoidingView,
    Linking,
    Platform,
    Pressable,
    TextInput,
    View,
} from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const FINDING = 'Finding address…';

const useStyles = makeStyles((c) => ({
  screen: { flex: 1, backgroundColor: c.background },
  top: { padding: 12, gap: 10, backgroundColor: c.surface },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: c.inputBorder,
    borderRadius: 12,
    paddingHorizontal: 12,
    backgroundColor: c.inputBg,
  },
  searchInput: { flex: 1, paddingVertical: 10, fontSize: 15, color: c.text },
  searchBtn: { color: c.primary, fontWeight: '700' },
  locBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 4 },
  locText: { color: c.primary, fontWeight: '600' },
  map: { flex: 1 },
  bottom: {
    backgroundColor: c.surface,
    paddingHorizontal: 20,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: c.border,
  },
  address: { marginBottom: 12 },
  remove: { alignItems: 'center', paddingVertical: 12 },
  removeText: { color: c.danger, fontWeight: '600' },
}));

export default function SetOfficeScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const styles = useStyles();
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const mapRef = useRef<MapView>(null);
  const pickId = useRef(0);

  const [picked, setPicked] = useState<Coord | null>(null);
  const [address, setAddress] = useState('');
  const [name, setName] = useState('Office');
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [locating, setLocating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [hasExisting, setHasExisting] = useState(false);
  const [canShowUser, setCanShowUser] = useState(false);
  const [mapReady, setMapReady] = useState(false);
  const [focusTarget, setFocusTarget] = useState<Coord | null>(null);

  // Place the pin and look up a readable address for it
  const pick = useCallback(async (c: Coord) => {
    const id = ++pickId.current;
    setPicked(c);
    setAddress(FINDING);
    const label = await describeCoord(c);
    if (id === pickId.current) setAddress(label);
  }, []);

  // Load the existing office (if any) and check location permission
  useEffect(() => {
    if (!user) return;
    getOffice(user.id).then((o) => {
      if (!o) return;
      setHasExisting(true);
      setName(o.name);
      setAddress(o.address);
      setPicked({ latitude: o.latitude, longitude: o.longitude });
      setFocusTarget({ latitude: o.latitude, longitude: o.longitude });
    });
    Location.getForegroundPermissionsAsync().then((p) => setCanShowUser(p.granted));
  }, [user?.id]);

  // Move the camera when a new target is chosen
  useEffect(() => {
    if (!focusTarget || !mapReady) return;
    mapRef.current?.animateToRegion({ ...focusTarget, latitudeDelta: 0.01, longitudeDelta: 0.01 }, 500);
  }, [focusTarget, mapReady]);

  if (!user) return <Redirect href="/login" />;

  const onSearch = async () => {
    const q = query.trim();
    if (!q) return;
    Keyboard.dismiss();
    setSearching(true);
    try {
      const c = await searchAddress(q);
      if (!c) {
        Alert.alert(
          'Not found',
          'We could not find that address. Try adding the city, or tap the map to place the pin.'
        );
        return;
      }
      setFocusTarget(c);
      pick(c);
    } catch {
      Alert.alert(
        'Search unavailable',
        'Address search is not available on this device right now. Tap the map to place the pin instead.'
      );
    } finally {
      setSearching(false);
    }
  };

  const onUseMyLocation = async () => {
    const state = await ensureLocationPermission();
    if (state !== 'granted') {
      Alert.alert(
        'Permission needed',
        'Allow location access to use your current location.',
        state === 'blocked'
          ? [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Open settings', onPress: () => Linking.openSettings() },
            ]
          : undefined
      );
      return;
    }
    setCanShowUser(true);
    setLocating(true);
    try {
      const c = await getCurrentCoord();
      setFocusTarget(c);
      pick(c);
    } catch {
      Alert.alert('Location unavailable', 'Turn on GPS on your device and try again.');
    } finally {
      setLocating(false);
    }
  };

  const onSave = async () => {
    if (!picked) return;
    setSaving(true);
    try {
      const readable =
        address && address !== FINDING
          ? address
          : `${picked.latitude.toFixed(5)}, ${picked.longitude.toFixed(5)}`;
      await saveOffice(user.id, {
        latitude: picked.latitude,
        longitude: picked.longitude,
        name: name.trim() || 'Office',
        address: readable,
      });
      router.back();
    } finally {
      setSaving(false);
    }
  };

  const onRemove = () =>
    Alert.alert('Remove office', 'Remove your saved office location?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          await removeOffice(user.id);
          router.back();
        },
      },
    ]);

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.top}>
        <View style={styles.searchRow}>
          <Ionicons name="search-outline" size={18} color={colors.icon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search office address"
            placeholderTextColor={colors.placeholder}
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={onSearch}
            returnKeyType="search"
          />
          {searching ? (
            <ActivityIndicator color={colors.primary} />
          ) : (
            <Pressable onPress={onSearch} hitSlop={8}>
              <Typography style={styles.searchBtn}>Search</Typography>
            </Pressable>
          )}
        </View>

        <Pressable style={styles.locBtn} onPress={onUseMyLocation} disabled={locating}>
          {locating ? (
            <ActivityIndicator color={colors.primary} />
          ) : (
            <Ionicons name="locate" size={18} color={colors.primary} />
          )}
          <Typography style={styles.locText}>Use my current location</Typography>
        </Pressable>
      </View>

      <MapView
        ref={mapRef}
        style={styles.map}
        initialRegion={{ latitude: 12.9716, longitude: 77.5946, latitudeDelta: 0.1, longitudeDelta: 0.1 }}
        showsUserLocation={canShowUser}
        showsMyLocationButton={false}
        toolbarEnabled={false}
        userInterfaceStyle={isDark ? 'dark' : 'light'}
        onMapReady={() => setMapReady(true)}
        onPress={(e) => pick(e.nativeEvent.coordinate)}
      >
        {picked && (
          <Marker
            coordinate={picked}
            draggable
            onDragEnd={(e) => pick(e.nativeEvent.coordinate)}
            pinColor={colors.danger}
          />
        )}
      </MapView>

      <View style={[styles.bottom, { paddingBottom: insets.bottom + 12 }]}>
        <Typography variant="caption" style={styles.address} numberOfLines={2}>
          {picked ? address : 'Tap the map, drag the pin, or search to set your office.'}
        </Typography>

        <AppInput
          label="Name"
          placeholder="Office"
          autoCapitalize="words"
          value={name}
          onChangeText={setName}
        />
        <AppButton title="Save office" onPress={onSave} loading={saving} disabled={!picked} />

        {hasExisting && (
          <Pressable style={styles.remove} onPress={onRemove}>
            <Typography style={styles.removeText}>Remove office</Typography>
          </Pressable>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}