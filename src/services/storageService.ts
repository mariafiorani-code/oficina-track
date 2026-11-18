import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage } from './firebaseConfig';
import * as ImagePicker from 'expo-image-picker';
import { Alert } from 'react-native';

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

  // Upload no Firebase Storage com fallback para URI local
  async uploadImage(uri: string, path: string): Promise<string> {
    try {
      const response = await fetch(uri);
      const blob = await response.blob();
      
      const storageRef = ref(storage, path);
      await uploadBytes(storageRef, blob);
      
      const downloadURL = await getDownloadURL(storageRef);
      return downloadURL;
    } catch {
      // Se Firebase Storage estiver offline ou sem credenciais ativas,
      // preservamos a URI local ou data URI da foto para que o app continue funcionando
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
