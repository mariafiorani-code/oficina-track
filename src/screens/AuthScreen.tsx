import React, { useState } from 'react';
import { 
  View, 
  Text, 
  TextInput,
  StyleSheet, 
  TouchableOpacity, 
  ScrollView,
  Alert,
  KeyboardAvoidingView,
  Platform
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, spacing, borderRadius } from '../theme/colors';
import { LargeButton } from '../components/LargeButton';
import { useAuth, INITIAL_CLIENTS } from '../context/AuthContext';
import { UserRole } from '../types';

export const AuthScreen: React.FC<any> = ({ navigation }) => {
  const { loginMechanic, loginClient, registerClient } = useAuth();
  
  // Perfil selecionado: 'mechanic' ou 'client'
  const [selectedRole, setSelectedRole] = useState<UserRole>('mechanic');
  
  // Aba do cliente: 'login' ou 'register'
  const [clientTab, setClientTab] = useState<'login' | 'register'>('login');

  // Campos do Mecânico
  const [mechanicPin, setMechanicPin] = useState('');

  // Campos do Cliente (Login)
  const [clientEmail, setClientEmail] = useState('');
  const [clientPassword, setClientPassword] = useState('');

  // Campos do Cliente (Cadastro)
  const [registerName, setRegisterName] = useState('');
  const [registerEmail, setRegisterEmail] = useState('');
  const [registerPhone, setRegisterPhone] = useState('');
  const [registerPassword, setRegisterPassword] = useState('');

  const [loading, setLoading] = useState(false);

  const handleMechanicSubmit = async () => {
    if (!mechanicPin) {
      Alert.alert('PIN Necessário', 'Por favor, digite o PIN de 5 dígitos para acessar a área da oficina.');
      return;
    }

    setLoading(true);
    try {
      const result = await loginMechanic(mechanicPin);
      if (result.success) {
        navigation.replace('MainTabs');
      } else {
        Alert.alert('Acesso Negado', result.error || 'PIN incorreto. Tente 12345.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleClientLogin = async () => {
    if (!clientEmail || !clientPassword) {
      Alert.alert('Campos Obrigatórios', 'Preencha o e-mail e a senha cadastrados.');
      return;
    }

    setLoading(true);
    try {
      const result = await loginClient(clientEmail, clientPassword);
      if (result.success) {
        navigation.replace('MainTabs');
      } else {
        Alert.alert('Falha no Login', result.error || 'E-mail ou senha inválidos.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleClientRegister = async () => {
    if (!registerName || !registerEmail || !registerPassword) {
      Alert.alert('Campos Obrigatórios', 'Nome, e-mail e senha são obrigatórios para o cadastro.');
      return;
    }

    setLoading(true);
    try {
      const result = await registerClient(
        registerName,
        registerEmail,
        registerPassword,
        registerPhone
      );
      if (result.success) {
        Alert.alert('Conta Criada! 🎉', `Bem-vindo, ${registerName}! Seu acesso de cliente foi ativado.`);
        navigation.replace('MainTabs');
      } else {
        Alert.alert('Erro no Cadastro', result.error || 'Não foi possível cadastrar.');
      }
    } finally {
      setLoading(false);
    }
  };

  const quickFillClient = (client: typeof INITIAL_CLIENTS[0]) => {
    setClientEmail(client.email);
    setClientPassword(client.password || '123456');
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <KeyboardAvoidingView 
        style={{ flex: 1 }} 
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView 
          contentContainerStyle={styles.scrollContent} 
          showsVerticalScrollIndicator={false}
        >
          {/* Top Logo & Header */}
          <View style={styles.header}>
            <View style={styles.logoBadge}>
              <Text style={styles.logoIcon}>🔧</Text>
            </View>
            <Text style={styles.title}>OficinaTrack</Text>
            <Text style={styles.subtitle}>
              "Seu carro sob vigilância, do orçamento à entrega"
            </Text>
          </View>

          {/* Seleção de Perfil */}
          <View style={styles.roleSelector}>
            <TouchableOpacity
              style={[
                styles.roleCard,
                selectedRole === 'mechanic' && styles.roleCardActive,
              ]}
              onPress={() => setSelectedRole('mechanic')}
              activeOpacity={0.8}
            >
              <Text style={styles.roleIcon}>👨‍🔧</Text>
              <Text style={[
                styles.roleTitle,
                selectedRole === 'mechanic' && styles.roleTitleActive,
              ]}>
                Mecânico
              </Text>
              <Text style={styles.roleDesc}>Acesso com PIN</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.roleCard,
                selectedRole === 'client' && styles.roleCardActive,
              ]}
              onPress={() => setSelectedRole('client')}
              activeOpacity={0.8}
            >
              <Text style={styles.roleIcon}>🚗</Text>
              <Text style={[
                styles.roleTitle,
                selectedRole === 'client' && styles.roleTitleActive,
              ]}>
                Cliente
              </Text>
              <Text style={styles.roleDesc}>E-mail e Senha</Text>
            </TouchableOpacity>
          </View>

          {/* ÁREA DO MECÂNICO */}
          {selectedRole === 'mechanic' && (
            <View style={styles.cardBox}>
              <View style={styles.sectionHeaderRow}>
                <Text style={styles.cardBoxTitle}>Área Restrita da Oficina</Text>
                <View style={styles.pinTipBadge}>
                  <Text style={styles.pinTipText}>PIN: 12345</Text>
                </View>
              </View>

              <Text style={styles.inputHelp}>
                Digite o PIN de 5 dígitos para liberar o acesso administrativo do Seu Carlos:
              </Text>

              <TextInput
                style={styles.pinInput}
                placeholder="• • • • •"
                placeholderTextColor={colors.textMuted}
                value={mechanicPin}
                onChangeText={setMechanicPin}
                keyboardType="numeric"
                maxLength={5}
                secureTextEntry
                textAlign="center"
              />

              <LargeButton
                label="Entrar como mecânico"
                onPress={handleMechanicSubmit}
                loading={loading}
                icon="🔓"
                style={styles.actionBtn}
              />
            </View>
          )}

          {/* ÁREA DO CLIENTE */}
          {selectedRole === 'client' && (
            <View style={styles.cardBox}>
              {/* Abas: Fazer Login vs Fazer Cadastro */}
              <View style={styles.tabHeader}>
                <TouchableOpacity
                  style={[styles.tabButton, clientTab === 'login' && styles.tabButtonActive]}
                  onPress={() => setClientTab('login')}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.tabButtonText, clientTab === 'login' && styles.tabButtonTextActive]}>
                    Fazer Login
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.tabButton, clientTab === 'register' && styles.tabButtonActive]}
                  onPress={() => setClientTab('register')}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.tabButtonText, clientTab === 'register' && styles.tabButtonTextActive]}>
                    Fazer Cadastro
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Formulário de Login do Cliente */}
              {clientTab === 'login' ? (
                <View>
                  <Text style={styles.inputLabel}>E-mail</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Ex: roberto@gmail.com"
                    placeholderTextColor={colors.textMuted}
                    value={clientEmail}
                    onChangeText={setClientEmail}
                    autoCapitalize="none"
                    keyboardType="email-address"
                  />

                  <Text style={styles.inputLabel}>Senha</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Digite sua senha"
                    placeholderTextColor={colors.textMuted}
                    value={clientPassword}
                    onChangeText={setClientPassword}
                    secureTextEntry
                  />

                  <LargeButton
                    label="Entrar como Cliente"
                    onPress={handleClientLogin}
                    loading={loading}
                    icon="🚗"
                    style={styles.actionBtn}
                  />

                  {/* Atalhos para preenchimento rápido das contas de teste */}
                  <View style={styles.quickTestBox}>
                    <Text style={styles.quickTestTitle}>Contas de teste para demonstração:</Text>
                    <View style={styles.quickTestGrid}>
                      {INITIAL_CLIENTS.map((c) => (
                        <TouchableOpacity
                          key={c.id}
                          style={styles.quickUserPill}
                          onPress={() => quickFillClient(c)}
                        >
                          <Text style={styles.quickUserText}>
                            {c.name.split(' ')[0]} ({c.email})
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>
                </View>
              ) : (
                /* Formulário de Cadastro do Cliente */
                <View>
                  <Text style={styles.inputLabel}>Nome Completo *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Seu nome"
                    placeholderTextColor={colors.textMuted}
                    value={registerName}
                    onChangeText={setRegisterName}
                  />

                  <Text style={styles.inputLabel}>E-mail *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="seuemail@exemplo.com"
                    placeholderTextColor={colors.textMuted}
                    value={registerEmail}
                    onChangeText={setRegisterEmail}
                    autoCapitalize="none"
                    keyboardType="email-address"
                  />

                  <Text style={styles.inputLabel}>Telefone / WhatsApp</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="(11) 99999-9999"
                    placeholderTextColor={colors.textMuted}
                    value={registerPhone}
                    onChangeText={setRegisterPhone}
                    keyboardType="phone-pad"
                  />

                  <Text style={styles.inputLabel}>Criar Senha *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Mínimo 6 dígitos"
                    placeholderTextColor={colors.textMuted}
                    value={registerPassword}
                    onChangeText={setRegisterPassword}
                    secureTextEntry
                  />

                  <LargeButton
                    label="Concluir Cadastro e Entrar"
                    onPress={handleClientRegister}
                    loading={loading}
                    icon="✓"
                    style={styles.actionBtn}
                  />
                </View>
              )}
            </View>
          )}

          {/* Footer Informativo */}
          <View style={styles.footer}>
            <Text style={styles.footerBadge}>
              Extensão Curricularizada • Vitrine do Bairro (Grupo 3)
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  header: {
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  logoBadge: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  logoIcon: {
    fontSize: 30,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: colors.text,
  },
  subtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: 2,
  },
  roleSelector: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  roleCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: colors.border,
  },
  roleCardActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  roleIcon: {
    fontSize: 26,
    marginBottom: 4,
  },
  roleTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.textSecondary,
  },
  roleTitleActive: {
    color: colors.primary,
  },
  roleDesc: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 2,
  },
  cardBox: {
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: borderRadius.xl,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  cardBoxTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
  },
  pinTipBadge: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  pinTipText: {
    color: '#92400E',
    fontSize: 11,
    fontWeight: '800',
  },
  inputHelp: {
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 18,
    marginBottom: spacing.md,
  },
  pinInput: {
    backgroundColor: colors.surfaceVariant,
    borderRadius: borderRadius.lg,
    height: 58,
    fontSize: 24,
    fontWeight: '800',
    color: colors.primary,
    letterSpacing: 10,
    marginBottom: spacing.md,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  tabHeader: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceVariant,
    borderRadius: borderRadius.full,
    padding: 3,
    marginBottom: spacing.md,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: borderRadius.full,
  },
  tabButtonActive: {
    backgroundColor: colors.primary,
  },
  tabButtonText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  tabButtonTextActive: {
    color: colors.white,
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
    fontSize: 14,
    color: colors.text,
    marginBottom: spacing.sm,
  },
  actionBtn: {
    marginTop: spacing.xs,
  },
  quickTestBox: {
    marginTop: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  quickTestTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textMuted,
    marginBottom: 6,
    textTransform: 'uppercase',
  },
  quickTestGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  quickUserPill: {
    backgroundColor: colors.surfaceVariant,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderColor: colors.border,
  },
  quickUserText: {
    fontSize: 11,
    color: colors.primary,
    fontWeight: '600',
  },
  footer: {
    alignItems: 'center',
    marginTop: spacing.lg,
  },
  footerBadge: {
    fontSize: 11,
    color: colors.textMuted,
    fontWeight: '600',
  },
});
