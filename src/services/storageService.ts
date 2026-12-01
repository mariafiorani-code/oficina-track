import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage, isFirebaseConfigured } from './firebaseConfig';
import * as ImagePicker from 'expo-image-picker';
import { Alert } from 'react-native';

// Converte URI local (file:// ou content://) para Blob de forma compatível com Android/iOS/Web
const uriToBlob = (uri: string): Promise<Blob> => {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.onload = () => resolve(xhr.response);
    xhr.onerror = () => reject(new TypeError('Falha ao converter imagem para upload'));
    xhr.responseType = 'blob';
    xhr.open('GET', uri, true);
    xhr.send(null);
  });
};

// Evita tentativas repetidas caso o bucket do Firebase Storage (plano Blaze) não esteja provisionado
let storageUnavailable = false;

export const storageService = {
  // Solicita permissão e abre a galeria para selecionar imagens
  async pickImage(): Promise<string | null> {
    try {
      const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permissionResult.granted) {
        Alert.alert(
          'Permissão necessária',
          'É necessário conceder acesso à galeria para anexar fotos do veículo ou peças.'
        );
        return null;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.7, // Compressão otimizada
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        return result.assets[0].uri;
      }
      return null;
    } catch (error) {
      console.error('Erro ao selecionar foto:', error);
      return null;
    }
  },

  // Solicita permissão e abre a câmera para tirar foto imediata do problema
  async takePhoto(): Promise<string | null> {
    try {
      const permissionResult = await ImagePicker.requestCameraPermissionsAsync();
      if (!permissionResult.granted) {
        Alert.alert(
          'Permissão necessária',
          'É necessário conceder acesso à câmera para fotografar o veículo.'
        );
        return null;
      }

      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.7,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        return result.assets[0].uri;
      }
      return null;
    } catch (error) {
      console.error('Erro ao tirar foto:', error);
      return null;
    }
  },

  // Upload real no Firebase Storage quando configurado, com fallback para URI local
  async uploadImage(uri: string, path: string): Promise<string> {
    // URLs remotas já hospedadas (ex.: imagens de exemplo) não precisam de novo upload
    if (!uri || uri.startsWith('http://') || uri.startsWith('https://')) {
      return uri;
    }

    if (!isFirebaseConfigured || storageUnavailable) {
      return uri;
    }

    try {
      const uploadTask = (async () => {
        const blob = await uriToBlob(uri);
        const storageRef = ref(storage, path);
        await uploadBytes(storageRef, blob, { contentType: 'image/jpeg' });
        return await getDownloadURL(storageRef);
      })();

      // Timeout de 5s para fallback instantâneo caso Storage (plano Blaze) não esteja ativo
      const timeoutTask = new Promise<string>((_, reject) =>
        setTimeout(() => reject(new Error('Storage timeout')), 5000)
      );

      return await Promise.race([uploadTask, timeoutTask]);
    } catch {
      storageUnavailable = true;
      return uri;
    }
  },

  async uploadVehiclePhotos(vehicleId: string, uris: string[]): Promise<string[]> {
    const urls: string[] = [];
    for (let i = 0; i < uris.length; i++) {
      const path = `vehicles/${vehicleId}/photo_${Date.now()}_${i}.jpg`;
      const url = await this.uploadImage(uris[i], path);
      urls.push(url);
    }
    return urls;
  }
};
