import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { BrandColors, Radius } from '@/constants/theme';

const MIN_SPLASH_MS = 1100;

interface AnimatedSplashOverlayProps {
  isAppReady?: boolean;
}

export function AnimatedSplashOverlay({
  isAppReady = true,
}: AnimatedSplashOverlayProps) {
  const [visible, setVisible] = useState(true);
  const [minTimeElapsed, setMinTimeElapsed] = useState(false);

  const overlayOpacity = useSharedValue(1);
  const logoScale = useSharedValue(0.85);
  const ring1Scale = useSharedValue(0.95);
  const ring1Opacity = useSharedValue(0.42);
  const ring2Scale = useSharedValue(0.95);
  const ring2Opacity = useSharedValue(0.32);
  const barProgress = useSharedValue(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      setMinTimeElapsed(true);
    }, MIN_SPLASH_MS);

    // Logo breathing animation
    logoScale.value = withSequence(
      withTiming(1.04, { duration: 420, easing: Easing.out(Easing.cubic) }),
      withRepeat(
        withSequence(
          withTiming(0.97, {
            duration: 700,
            easing: Easing.inOut(Easing.ease),
          }),
          withTiming(1.04, {
            duration: 700,
            easing: Easing.inOut(Easing.ease),
          })
        ),
        -1,
        true
      )
    );

    // Pulsing ripple ring 1
    ring1Scale.value = withRepeat(
      withTiming(1.75, { duration: 1500, easing: Easing.out(Easing.cubic) }),
      -1,
      false
    );
    ring1Opacity.value = withRepeat(
      withSequence(
        withTiming(0.38, { duration: 100 }),
        withTiming(0, { duration: 1400, easing: Easing.out(Easing.quad) })
      ),
      -1,
      false
    );

    // Pulsing ripple ring 2 (delayed)
    ring2Scale.value = withDelay(
      650,
      withRepeat(
        withTiming(1.75, { duration: 1500, easing: Easing.out(Easing.cubic) }),
        -1,
        false
      )
    );
    ring2Opacity.value = withDelay(
      650,
      withRepeat(
        withSequence(
          withTiming(0.28, { duration: 100 }),
          withTiming(0, { duration: 1400, easing: Easing.out(Easing.quad) })
        ),
        -1,
        false
      )
    );

    // Sliding loading bar
    barProgress.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 900, easing: Easing.inOut(Easing.cubic) }),
        withTiming(0, { duration: 900, easing: Easing.inOut(Easing.cubic) })
      ),
      -1,
      false
    );

    return () => clearTimeout(timer);
  }, [
    logoScale,
    ring1Scale,
    ring1Opacity,
    ring2Scale,
    ring2Opacity,
    barProgress,
  ]);

  useEffect(() => {
    if (!isAppReady || !minTimeElapsed) return;

    logoScale.value = withTiming(1.12, {
      duration: 380,
      easing: Easing.out(Easing.cubic),
    });
    overlayOpacity.value = withTiming(
      0,
      { duration: 380, easing: Easing.out(Easing.cubic) },
      (finished) => {
        'worklet';
        if (finished) {
          scheduleOnRN(setVisible, false);
        }
      }
    );
  }, [isAppReady, minTimeElapsed, logoScale, overlayOpacity]);

  const overlayStyle = useAnimatedStyle(() => ({
    opacity: overlayOpacity.value,
  }));

  const logoStyle = useAnimatedStyle(() => ({
    transform: [{ scale: logoScale.value }],
  }));

  const ring1Style = useAnimatedStyle(() => ({
    opacity: ring1Opacity.value,
    transform: [{ scale: ring1Scale.value }],
  }));

  const ring2Style = useAnimatedStyle(() => ({
    opacity: ring2Opacity.value,
    transform: [{ scale: ring2Scale.value }],
  }));

  const barThumbStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: barProgress.value * 92 }],
  }));

  if (!visible) return null;

  return (
    <Animated.View
      onLayout={() => {
        void SplashScreen.hideAsync();
      }}
      style={[styles.splashOverlay, overlayStyle]}>
      <LinearGradient
        colors={['#FFFFFF', '#F4F9FF', '#E5F0FF']}
        locations={[0, 0.55, 1]}
        style={StyleSheet.absoluteFill}
      />

      <View style={styles.centerBlock}>
        <View style={styles.logoStage}>
          <Animated.View style={[styles.pulseRing, ring1Style]} />
          <Animated.View style={[styles.pulseRing, ring2Style]} />
          <Animated.View style={[styles.logoShadowWrap, logoStyle]}>
            <Image
              style={styles.splashLogo}
              source={require('@/assets/images/app-logo.webp')}
              contentFit="contain"
            />
          </Animated.View>
        </View>

        <View style={styles.loadingBlock}>
          <View style={styles.progressTrack}>
            <Animated.View style={[styles.progressThumb, barThumbStyle]} />
          </View>
          <Text style={styles.loadingText}>Memuat aplikasi...</Text>
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  splashOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: BrandColors.white,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  },
  centerBlock: {
    alignItems: 'center',
    gap: 36,
  },
  logoStage: {
    width: 160,
    height: 160,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pulseRing: {
    position: 'absolute',
    width: 108,
    height: 108,
    borderRadius: 54,
    backgroundColor: BrandColors.primaryLight,
    borderWidth: 1.5,
    borderColor: BrandColors.primarySoft,
  },
  logoShadowWrap: {
    width: 108,
    height: 108,
    borderRadius: 54,
    backgroundColor: BrandColors.white,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: BrandColors.shadowPrimary,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.22,
    shadowRadius: 20,
    elevation: 10,
  },
  splashLogo: {
    width: 108,
    height: 108,
    borderRadius: 54,
  },
  loadingBlock: {
    alignItems: 'center',
    gap: 10,
  },
  progressTrack: {
    width: 140,
    height: 5,
    borderRadius: Radius.full,
    backgroundColor: BrandColors.primaryLight,
    overflow: 'hidden',
  },
  progressThumb: {
    width: 48,
    height: 5,
    borderRadius: Radius.full,
    backgroundColor: BrandColors.primary,
  },
  loadingText: {
    fontSize: 13,
    fontWeight: '600',
    color: BrandColors.textSecondary,
    letterSpacing: 0.2,
  },
});
