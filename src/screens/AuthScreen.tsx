import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, spacing, borderRadius } from '../theme/colors';
import { LargeButton } from '../components/LargeButton';
import { useAuth } from '../context/AuthContext';
import { UserRole } from '../types';

export const AuthScreen: React.FC<any> = ({ navigation }) => {
  const { signIn } = useAuth();
  const [selectedRole, setSelectedRole] = useState<UserRole>('mechanic');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (role: UserRole) => {
    setLoading(true);
    try {
      await signIn(role);
      navigation.replace('MainTabs');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        {/* Brand / Logo */}
        <View style={styles.header}>
          <View style={styles.logoBadge}>
            <Text style={styles.logoIcon}>🔧</Text>
          </View>
          <Text style={styles.title}>Vamos Começar</Text>
          <Text style={styles.subtitle}>
            Acompanhe o conserto do seu carro em tempo real ou gerencie a oficina com transparência.
          </Text>
        </View>

        {/* Role Selection Tabs */}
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
              Sou Mecânico
            </Text>
            <Text style={styles.roleDesc}>Oficina do Carlos (Admin)</Text>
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
              Sou Cliente
            </Text>
            <Text style={styles.roleDesc}>Dono de Veículo</Text>
          </TouchableOpacity>
        </View>

        {/* Action Buttons styled like Image 1 */}
        <View style={styles.actionContainer}>
          <LargeButton
            label={`Entrar como ${selectedRole === 'mechanic' ? 'Seu Carlos (Mecânico)' : 'Cliente (Dono do Carro)'}`}
            onPress={() => handleLogin(selectedRole)}
            loading={loading}
            style={styles.primaryButton}
          />

          <View style={styles.dividerRow}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>Ou Acesso Rápido</Text>
            <View style={styles.dividerLine} />
          </View>

          <TouchableOpacity 
            style={styles.socialButton}
            onPress={() => handleLogin(selectedRole)}
          >
            <Text style={styles.socialIcon}>🌐</Text>
            <Text style={styles.socialText}>Entrar com Google</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.socialButton}
            onPress={() => handleLogin(selectedRole)}
          >
            <Text style={styles.socialIcon}>🍎</Text>
            <Text style={styles.socialText}>Entrar com Apple</Text>
          </TouchableOpacity>
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>
            Já tem uma conta? <Text style={styles.footerLink}>Fazer Login</Text>
          </Text>
          <Text style={styles.extensionBadge}>
            Projeto de Extensão • Vitrine do Bairro (Grupo 3)
          </Text>
        </View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  content: {
    flex: 1,
    paddingHorizontal: spacing.xl,
    justifyContent: 'space-between',
    paddingVertical: spacing.lg,
  },
  header: {
    alignItems: 'center',
    marginTop: spacing.md,
  },
  logoBadge: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  logoIcon: {
    fontSize: 32,
  },
  title: {
    fontSize: 30,
    fontWeight: '800',
    color: colors.text,
    marginBottom: spacing.xs,
  },
  subtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    paddingHorizontal: spacing.sm,
  },
  roleSelector: {
    flexDirection: 'row',
    gap: spacing.md,
    marginVertical: spacing.lg,
  },
  roleCard: {
    flex: 1,
    backgroundColor: colors.background,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  roleCardActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  roleIcon: {
    fontSize: 28,
    marginBottom: 4,
  },
  roleTitle: {
    fontSize: 14,
    fontWeight: '700',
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
  actionContainer: {
    gap: spacing.sm,
  },
  primaryButton: {
    marginBottom: spacing.xs,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: spacing.sm,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.border,
  },
  dividerText: {
    marginHorizontal: spacing.md,
    fontSize: 12,
    color: colors.textMuted,
    fontWeight: '500',
  },
  socialButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 52,
    borderRadius: borderRadius.full,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  socialIcon: {
    fontSize: 18,
    marginRight: spacing.sm,
  },
  socialText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
  },
  footer: {
    alignItems: 'center',
    marginTop: spacing.md,
  },
  footerText: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  footerLink: {
    color: colors.primary,
    fontWeight: '700',
  },
  extensionBadge: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 6,
  },
});
