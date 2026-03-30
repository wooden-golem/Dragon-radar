/**
 * RadarDot
 * Animated pulsing signal dot placed on the radar for each visible contact.
 * Position is expressed as normalised (radarX, radarY) values in -1..1 space.
 */

import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Easing, TouchableOpacity } from 'react-native';
import { Colors, Animation, Radar, Typography } from '../constants/theme';
import type { RadarContact } from '../types';
import { formatDistance } from '../services/location';

interface Props {
  radarContact: RadarContact;
  radarSize: number;
  onPress?: (contact: RadarContact) => void;
}

export default function RadarDot({ radarContact, radarSize, onPress }: Props) {
  const pulseScale = useRef(new Animated.Value(1)).current;
  const pulseOpacity = useRef(new Animated.Value(1)).current;
  const appearAnim = useRef(new Animated.Value(0)).current;

  const { contact, radarX, radarY, distance } = radarContact;
  const color = contact.energyColor ?? Colors.radarGreen;

  const cx = radarSize / 2;
  const cy = radarSize / 2;
  const r = radarSize / 2 - 4;

  // Convert normalised position to pixel position
  const px = cx + radarX * r;
  const py = cy + radarY * r;

  const dotR = contact.isFavorite ? Radar.dotSizeLarge : Radar.dotSize;

  // Entrance animation
  useEffect(() => {
    Animated.spring(appearAnim, {
      toValue: 1,
      tension: 80,
      friction: 6,
      useNativeDriver: true,
    }).start();
  }, []);

  // Pulse loop
  useEffect(() => {
    const loop = Animated.loop(
      Animated.parallel([
        Animated.sequence([
          Animated.timing(pulseScale, {
            toValue: 2.2,
            duration: Animation.pulseDuration,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(pulseScale, {
            toValue: 1,
            duration: 0,
            useNativeDriver: true,
          }),
        ]),
        Animated.sequence([
          Animated.timing(pulseOpacity, {
            toValue: 0,
            duration: Animation.pulseDuration,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(pulseOpacity, {
            toValue: 1,
            duration: 0,
            useNativeDriver: true,
          }),
        ]),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, []);

  const distLabel = formatDistance(distance);

  return (
    <Animated.View
      style={[
        styles.wrapper,
        {
          left: px - dotR / 2,
          top: py - dotR / 2,
          opacity: appearAnim,
          transform: [{ scale: appearAnim }],
        },
      ]}
    >
      {/* Pulse ring */}
      <Animated.View
        style={[
          styles.pulse,
          {
            width: dotR,
            height: dotR,
            borderRadius: dotR / 2,
            borderColor: color,
            transform: [{ scale: pulseScale }],
            opacity: pulseOpacity,
          },
        ]}
      />

      {/* Core dot */}
      <TouchableOpacity
        onPress={() => onPress?.(radarContact)}
        hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        style={[
          styles.dot,
          {
            width: dotR,
            height: dotR,
            borderRadius: dotR / 2,
            backgroundColor: color,
            shadowColor: color,
          },
        ]}
      />

      {/* Distance label */}
      <View style={styles.labelContainer}>
        <Text style={[styles.nameLabel, { color }]} numberOfLines={1}>
          {contact.displayName.split(' ')[0]}
        </Text>
        <Text style={styles.distLabel}>{distLabel}</Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pulse: {
    position: 'absolute',
    borderWidth: 1.5,
  },
  dot: {
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 6,
    elevation: 6,
  },
  labelContainer: {
    position: 'absolute',
    top: 14,
    alignItems: 'center',
    width: 60,
  },
  nameLabel: {
    fontSize: Typography.fontSize.xs,
    fontWeight: Typography.fontWeight.bold,
    letterSpacing: Typography.letterSpacing.wide,
  },
  distLabel: {
    fontSize: 9,
    color: Colors.textMuted,
    marginTop: 1,
  },
});
