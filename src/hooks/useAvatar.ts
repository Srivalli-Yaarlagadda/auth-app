import { useAuth } from '@/context/AuthContext';
import { getAvatar, removeAvatar, saveAvatar } from '@/services/avatarService';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

export function useAvatar() {
  const { user } = useAuth();
  const [avatar, setAvatarState] = useState<string | null>(null);

  // Reload whenever a screen using this hook comes into focus (keeps tabs in sync)
  useFocusEffect(
    useCallback(() => {
      if (!user) return;
      getAvatar(user.id).then(setAvatarState);
    }, [user?.id])
  );

  const setAvatar = useCallback(
    async (uri: string | null) => {
      if (!user) return;
      if (uri) await saveAvatar(user.id, uri);
      else await removeAvatar(user.id);
      setAvatarState(uri);
    },
    [user?.id]
  );

  return { avatar, setAvatar };
}