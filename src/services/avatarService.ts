import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';

const keyFor = (userId: string) => `avatar:${userId}`;

export const getAvatar = (userId: string) => AsyncStorage.getItem(keyFor(userId));
export const saveAvatar = (userId: string, uri: string) => AsyncStorage.setItem(keyFor(userId), uri);
export const removeAvatar = (userId: string) => AsyncStorage.removeItem(keyFor(userId));

const options: ImagePicker.ImagePickerOptions = {
  mediaTypes: ['images'],
  allowsEditing: true,
  aspect: [1, 1],
  quality: 0.4, // small file, because we store it in AsyncStorage
  base64: true,
};

function toDataUri(result: ImagePicker.ImagePickerResult): string | null {
  if (result.canceled) return null;
  const asset = result.assets[0];
  if (!asset.base64) return null;
  return `data:${asset.mimeType ?? 'image/jpeg'};base64,${asset.base64}`;
}

// Returns a data URI, null if cancelled, or throws 'PERMISSION_DENIED'
export async function pickFromGallery(): Promise<string | null> {
  const result = await ImagePicker.launchImageLibraryAsync(options);
  return toDataUri(result);
}

export async function takePhoto(): Promise<string | null> {
  const permission = await ImagePicker.requestCameraPermissionsAsync();
  if (!permission.granted) throw new Error('PERMISSION_DENIED');
  const result = await ImagePicker.launchCameraAsync(options);
  return toDataUri(result);
}