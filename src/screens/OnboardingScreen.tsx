import React, { useState } from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, spacing, borderRadius } from '../theme/colors';
import { LargeButton } from '../components/LargeButton';

const { width } = Dimensions.get('window');

const SLIDES = [
  {
    id: '1',
    title: 'Tudo o que seu carro precisa, em um só lugar.',
    subtitle: 'Acompanhe todo o reparo na palma da sua mão. Da recepção à entrega das chaves, sem precisar ligar.',
    image: 'https://images.unsplash.com/photo-1617814076367-b759c7d7e738?auto=format&fit=crop&w=1200&q=80',
    highlight: 'Transparência total'
  },
  {
    id: '2',
    title: 'Atualizações em tempo real com fotos comprobatórias.',
    subtitle: 'Seu Carlos fotografa a peça danificada e você aprova o orçamento digital com apenas um toque.',
    image: 'https://images.unsplash.com/photo-1486006920555-c77dce18193b?auto=format&fit=crop&w=1200&q=80',
    highlight: 'Evidência e Confiança'
  }
];

export const OnboardingScreen: React.FC<any> = ({ navigation }) => {
  const [currentSlide, setCurrentSlide] = useState(0);

  const handleNext = () => {
    if (currentSlide < SLIDES.length - 1) {
      setCurrentSlide(currentSlide + 1);
    } else {
      navigation.replace('Auth');
    }
  };

  const handleSkip = () => {
    navigation.replace('Auth');
  };

  const slide = SLIDES[currentSlide];

  return (
    <View style={styles.container}>
      <View style={styles.backgroundImage}>
        <Image
          source={{ uri: slide.image }}
          style={StyleSheet.absoluteFillObject}
          resizeMode="cover"
        />
        <View style={styles.overlay} />

        <SafeAreaView style={styles.content}>
          {/* Top Bar with Skip */}
          <View style={styles.topBar}>
            <View style={styles.badgeOficina}>
              <Text style={styles.badgeText}>🔧 OFICINATRACK</Text>
            </View>
            <TouchableOpacity onPress={handleSkip} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
              <Text style={styles.skipText}>Pular</Text>
            </TouchableOpacity>
          </View>

          {/* Bottom Card Area */}
          <View style={styles.bottomArea}>
            <View style={styles.tagHighlight}>
              <Text style={styles.tagHighlightText}>{slide.highlight}</Text>
            </View>

            <Text style={styles.title}>{slide.title}</Text>
            <Text style={styles.subtitle}>{slide.subtitle}</Text>

            {/* Pagination Dots */}
            <View style={styles.pagination}>
              {SLIDES.map((_, index) => (
                <View
                  key={index}
                  style={[
                    styles.dot,
                    index === currentSlide ? styles.activeDot : styles.inactiveDot,
                  ]}
                />
              ))}
            </View>

            {/* Action Button */}
            <LargeButton
              label={currentSlide === SLIDES.length - 1 ? 'Começar Agora' : 'Próximo'}
              onPress={handleNext}
              style={styles.nextButton}
            />
          </View>
        </SafeAreaView>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.darkBackground,
  },
  backgroundImage: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(5, 8, 16, 0.78)',
  },
  content: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: spacing.sm,
  },
  badgeOficina: {
    backgroundColor: 'rgba(30, 111, 251, 0.25)',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderColor: 'rgba(30, 111, 251, 0.5)',
  },
  badgeText: {
    color: '#93C5FD',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1,
  },
  skipText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: '600',
    opacity: 0.8,
  },
  bottomArea: {
    marginBottom: spacing.md,
  },
  tagHighlight: {
    backgroundColor: colors.primary,
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 8,
    marginBottom: spacing.sm,
  },
  tagHighlightText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: colors.white,
    lineHeight: 36,
    marginBottom: spacing.sm,
  },
  subtitle: {
    fontSize: 15,
    color: '#CBD5E1',
    lineHeight: 22,
    marginBottom: spacing.lg,
  },
  pagination: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xl,
  },
  dot: {
    height: 6,
    borderRadius: 3,
    marginHorizontal: 4,
  },
  activeDot: {
    width: 24,
    backgroundColor: colors.primary,
  },
  inactiveDot: {
    width: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.35)',
  },
  nextButton: {
    width: '100%',
  },
});
