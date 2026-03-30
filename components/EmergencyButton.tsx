/**
 * EmergencyButton
 * Hold-to-activate emergency mode. Shares live location with all trusted contacts
 * immediately upon activation.
 */

import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  TouchableOpacity,
  Alert,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { Colors, Radius, Typography, Spacing } from '../constants/theme';

interface Props {
  onActivate: () => void;
  isActive?: boolean;
  onDeactivate?: () => void;
}

const HOLD_DURATION = 2000; // ms hold to confirm

export default function EmergencyButton({ onActivate, isActive, onDeactivate }: Props) {
  const holdProgress = useRef(new Animated.Value(0)).current;
  const holdAnimation = useRef<Animated.CompositeAnimation | null>(null);
  const [isHolding, setIsHolding] = useState(false);

  function startHold() {
    setIsHolding(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);

    holdAnimation.current = Animated.timing(holdProgress, {
      toValue: 1,
      duration: HOLD_DURATION,
      useNativeDriver: false,
    });

    holdAnimation.current.start(({ finished }) => {
      if (finished) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        onActivate();
      }
      holdProgress.setValue(0);
      setIsHolding(false);
    });
  }

  function cancelHold() {
    holdAnimation.current?.stop();
    Animated.timing(holdProgress, {
      toValue: 0,
      duration: 200,
      useNativeDriver: false,
    }).start();
    setIsHolding(false);
  }

  if (isActive) {
    return (
      <TouchableOpacity
        style={styles.activeButton}
        onPress={onDeactivate}
        activeOpacity={0.8}
      >
        <View style={styles.activeInner}>
          <Text style={styles.activeIcon}>🆘</Text>
          <View>
            <Text style={styles.activeTitle}>EMERGENCY ACTIVE</Text>
            <Text style={styles.activeSubtitle}>Tap to deactivate</Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  }

  const progressWidth = holdProgress.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <TouchableOpacity
      style={styles.button}
      onPressIn={startHold}
      onPressOut={cancelHold}
      activeOpacity={0.9}
    >
      {/* Hold progress fill */}
      <Animated.View style={[styles.progressFill, { width: progressWidth }]} />
      <View style={styles.content}>
        <Text style={styles.icon}>🆘</Text>
        <Text style={styles.label}>
          {isHolding ? 'Hold to confirm…' : 'Emergency Mode'}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    height: 52,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    borderColor: Colors.statusEmergency,
    overflow: 'hidden',
    backgroundColor: 'rgba(255, 34, 68, 0.08)',
  },
  progressFill: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255, 34, 68, 0.25)',
    right: undefined,
  },
  content: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  icon: { fontSize: 18 },
  label: {
    color: Colors.statusEmergency,
    fontSize: Typography.fontSize.base,
    fontWeight: Typography.fontWeight.semibold,
    letterSpacing: Typography.letterSpacing.wide,
  },
  activeButton: {
    height: 52,
    borderRadius: Radius.lg,
    backgroundColor: Colors.statusEmergency,
  },
  activeInner: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.md,
  },
  activeIcon: { fontSize: 22 },
  activeTitle: {
    color: '#fff',
    fontSize: Typography.fontSize.sm,
    fontWeight: Typography.fontWeight.bold,
    letterSpacing: Typography.letterSpacing.widest,
  },
  activeSubtitle: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: Typography.fontSize.xs,
  },
});
