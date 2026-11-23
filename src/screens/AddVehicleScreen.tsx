import React, { useState } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity, 
  Image, 
  Alert 
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, spacing, borderRadius } from '../theme/colors';
import { LargeButton } from '../components/LargeButton';
import { firestoreService } from '../services/firestoreService';
import { storageService } from '../services/storageService';
import { useAuth } from '../context/AuthContext';

export const AddVehicleScreen: React.FC<any> = ({ navigation }) => {
  const { clientAccounts } = useAuth();
  const [plate, setPlate] = useState('');
  const [model, setModel] = useState('');
  const [year, setYear] = useState('');
  const [color, setColor] = useState('');
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [reportedProblem, setReportedProblem] = useState('');
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handlePickPhoto = () => {
    Alert.alert(
      'Foto do Motor / Peça com Defeito',
      'Como deseja registrar a foto da peça/motor?',
      [
        {
          text: 'Câmera (Tirar Foto)',
          onPress: async () => {
            const uri = await storageService.takePhoto();
            if (uri) setPhotoUri(uri);
          }
        },
        {
          text: 'Galeria',
          onPress: async () => {
            const uri = await storageService.pickImage();
            if (uri) setPhotoUri(uri);
          }
        },
        { text: 'Cancelar', style: 'cancel' }
      ]
    );
  };

  const handleSave = async () => {
    if (!plate || !model || !clientName || !reportedProblem) {
      Alert.alert('Campos Obrigatórios', 'Por favor, preencha placa, modelo, nome do cliente e o problema relatado.');
      return;
    }

    setLoading(true);
    try {
      const defaultPhoto = photoUri || 'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=800&q=80';
      
      const matchingClient = clientAccounts.find(c => 
        c.name.toLowerCase() === clientName.trim().toLowerCase() ||
        (clientPhone && c.phone && c.phone.replace(/\D/g, '') === clientPhone.replace(/\D/g, ''))
      );
      const targetClientId = matchingClient ? matchingClient.id : `client_${Date.now()}`;

      await firestoreService.addVehicle({
        plate: plate.toUpperCase().trim(),
        model: model.trim(),
        year: parseInt(year) || new Date().getFullYear(),
        color: color.trim() || 'Não informada',
        clientId: targetClientId,
        clientName: clientName.trim(),
        clientPhone: clientPhone.trim() || '(11) 99999-9999',
        reportedProblem: reportedProblem.trim(),
        entryDate: new Date().toISOString(),
        currentStatus: 'received',
        photos: [defaultPhoto],
        mechanicId: 'mechanic_001',
      });

      Alert.alert(
        'Sucesso! 🚗',
        `Veículo placa ${plate.toUpperCase()} cadastrado com status "Recebido".`,
        [{ text: 'OK', onPress: () => navigation.goBack() }]
      );
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível cadastrar o veículo. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      {/* Header */}
      <View style={styles.navBar}>
        <TouchableOpacity 
          style={styles.backButton} 
          onPress={() => navigation.goBack()}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
        <Text style={styles.navTitle}>Entrada de Veículo</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.bannerInfo}>
          <Text style={styles.bannerInfoIcon}>⚡</Text>
          <Text style={styles.bannerInfoText}>
            Cadastro rápido em menos de 1 minuto para o Seu Carlos não perder tempo.
          </Text>
        </View>

        {/* Upload de Foto do Veículo */}
        <TouchableOpacity 
          style={styles.photoUploadBox} 
          onPress={handlePickPhoto}
          activeOpacity={0.8}
        >
          {photoUri ? (
            <Image source={{ uri: photoUri }} style={styles.uploadedPhoto} />
          ) : (
            <View style={styles.photoPlaceholder}>
              <Text style={styles.cameraIcon}>🔧</Text>
              <Text style={styles.photoUploadTitle}>Fotografar Motor / Peça Interna</Text>
              <Text style={styles.photoUploadSubtitle}>Toque para registrar a foto técnica do defeito (1 foto)</Text>
            </View>
          )}
        </TouchableOpacity>

        {/* Campos do Veículo */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionHeader}>Dados do Veículo</Text>

          <View style={styles.row}>
            <View style={styles.col2}>
              <Text style={styles.inputLabel}>Placa *</Text>
              <TextInput
                style={styles.input}
                placeholder="Ex: ABC-1234"
                placeholderTextColor={colors.textMuted}
                value={plate}
                onChangeText={setPlate}
                autoCapitalize="characters"
              />
            </View>

            <View style={styles.col1}>
              <Text style={styles.inputLabel}>Ano</Text>
              <TextInput
                style={styles.input}
                placeholder="Ex: 2018"
                placeholderTextColor={colors.textMuted}
                value={year}
                onChangeText={setYear}
                keyboardType="number-pad"
              />
            </View>
          </View>

          <View style={styles.row}>
            <View style={styles.col2}>
              <Text style={styles.inputLabel}>Modelo / Versão *</Text>
              <TextInput
                style={styles.input}
                placeholder="Ex: Gol 1.6 MSI"
                placeholderTextColor={colors.textMuted}
                value={model}
                onChangeText={setModel}
              />
            </View>

            <View style={styles.col1}>
              <Text style={styles.inputLabel}>Cor</Text>
              <TextInput
                style={styles.input}
                placeholder="Ex: Prata"
                placeholderTextColor={colors.textMuted}
                value={color}
                onChangeText={setColor}
              />
            </View>
          </View>
        </View>

        {/* Dados do Cliente */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionHeader}>Dados do Dono (Cliente)</Text>

          <Text style={[styles.inputLabel, { marginBottom: 6 }]}>Vincular Cliente Cadastrado:</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
            {clientAccounts.map((c) => (
              <TouchableOpacity
                key={c.id}
                style={{
                  backgroundColor: clientName === c.name ? colors.primaryLight : colors.surfaceVariant,
                  borderWidth: 1,
                  borderColor: clientName === c.name ? colors.primary : colors.border,
                  paddingHorizontal: 10,
                  paddingVertical: 6,
                  borderRadius: 16,
                  marginRight: 6,
                }}
                onPress={() => {
                  setClientName(c.name);
                  if (c.phone) setClientPhone(c.phone);
                }}
              >
                <Text style={{
                  fontSize: 12,
                  fontWeight: '600',
                  color: clientName === c.name ? colors.primary : colors.textSecondary,
                }}>
                  👤 {c.name.split(' ')[0]}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <Text style={styles.inputLabel}>Nome Completo *</Text>
          <TextInput
            style={styles.input}
            placeholder="Ex: Roberto Silva"
            placeholderTextColor={colors.textMuted}
            value={clientName}
            onChangeText={setClientName}
          />

          <Text style={styles.inputLabel}>Telefone / WhatsApp</Text>
          <TextInput
            style={styles.input}
            placeholder="Ex: (11) 98765-4321"
            placeholderTextColor={colors.textMuted}
            value={clientPhone}
            onChangeText={setClientPhone}
            keyboardType="phone-pad"
          />
        </View>

        {/* Diagnóstico Inicial */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionHeader}>Problema Relatado *</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Descreva o que o cliente reclamou ou o barulho identificado..."
            placeholderTextColor={colors.textMuted}
            value={reportedProblem}
            onChangeText={setReportedProblem}
            multiline
            numberOfLines={4}
            textAlignVertical="top"
          />
        </View>

        <LargeButton
          label={loading ? 'Cadastrando...' : 'Finalizar Entrada do Carro'}
          onPress={handleSave}
          loading={loading}
          style={styles.submitBtn}
        />
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  navBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surfaceVariant,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backIcon: {
    fontSize: 20,
    color: colors.text,
  },
  navTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.text,
  },
  scrollContent: {
    padding: spacing.md,
    paddingBottom: 40,
  },
  bannerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primaryLight,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    marginBottom: spacing.md,
  },
  bannerInfoIcon: {
    fontSize: 20,
    marginRight: spacing.sm,
  },
  bannerInfoText: {
    flex: 1,
    fontSize: 12,
    color: colors.primaryDark,
    fontWeight: '600',
    lineHeight: 18,
  },
  photoUploadBox: {
    height: 180,
    borderRadius: borderRadius.lg,
    borderWidth: 2,
    borderColor: colors.primary,
    borderStyle: 'dashed',
    backgroundColor: colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.md,
    overflow: 'hidden',
  },
  uploadedPhoto: {
    width: '100%',
    height: '100%',
  },
  photoPlaceholder: {
    alignItems: 'center',
    padding: spacing.md,
  },
  cameraIcon: {
    fontSize: 36,
    marginBottom: spacing.xs,
  },
  photoUploadTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.primary,
  },
  photoUploadSubtitle: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
  },
  sectionCard: {
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sectionHeader: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.text,
    marginBottom: spacing.md,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
    marginBottom: 4,
    textTransform: 'uppercase',
  },
  input: {
    backgroundColor: colors.surfaceVariant,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    fontSize: 15,
    color: colors.text,
    marginBottom: spacing.sm,
  },
  textArea: {
    minHeight: 90,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  col1: {
    flex: 1,
  },
  col2: {
    flex: 2,
  },
  submitBtn: {
    marginTop: spacing.sm,
  },
});
