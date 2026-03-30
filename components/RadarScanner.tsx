/**
 * RadarScanner
 * The main circular radar display with:
 *  - Concentric range rings
 *  - Cross-hair lines
 *  - Rotating sweep arm
 *  - Cardinal direction labels
 *  - Slot for RadarDot children
 */

import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Easing,
  Platform,
} from 'react-native';
import Svg, {
  Circle,
  Line,
  Defs,
  RadialGradient,
  Stop,
  Path,
  G,
} from 'react-native-svg';
import { Colors, Animation, Radar, Typography } from '../constants/theme';

interface Props {
  size: number;
  children?: React.ReactNode;
  isScanning?: boolean;
}

const AnimatedG = Animated.createAnimatedComponent(G);

export default function RadarScanner({ size, children, isScanning = true }: Props) {
  const sweepAnim = useRef(new Animated.Value(0)).current;
  const glowAnim = useRef(new Animated.Value(0.4)).current;

  const cx = size / 2;
  const cy = size / 2;
  const r = (size / 2) - 4;
  const ringGap = r / Radar.rings;

  // Sweep rotation loop
  useEffect(() => {
    if (!isScanning) {
      sweepAnim.stopAnimation();
      return;
    }
    const loop = Animated.loop(
      Animated.timing(sweepAnim, {
        toValue: 1,
        duration: Animation.sweepDuration,
        easing: Easing.linear,
        useNativeDriver: Platform.OS !== 'web',
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [isScanning, sweepAnim]);

  // Subtle outer glow pulse
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(glowAnim, {
          toValue: 0.8,
          duration: 1200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: false,
        }),
        Animated.timing(glowAnim, {
          toValue: 0.4,
          duration: 1200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: false,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [glowAnim]);

  // Build the sweep arm path (pie-slice gradient sector)
  const sweepRotate = sweepAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  // Sweep trail — a wide arc that fades behind the arm
  const TRAIL_ANGLE = 60; // degrees of trailing glow
  function polarToXY(angleDeg: number, radius: number) {
    const rad = ((angleDeg - 90) * Math.PI) / 180;
    return {
      x: cx + radius * Math.cos(rad),
      y: cy + radius * Math.sin(rad),
    };
  }
  const start = polarToXY(0, r);
  const end = polarToXY(TRAIL_ANGLE, r);
  const largeArc = TRAIL_ANGLE > 180 ? 1 : 0;
  const sweepPath = `M ${cx} ${cy} L ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 1 ${end.x} ${end.y} Z`;

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      {/* SVG base layer */}
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Defs>
          {/* Radial gradient fill for scanner face */}
          <RadialGradient id="radarBg" cx="50%" cy="50%" r="50%">
            <Stop offset="0%" stopColor={Colors.radarGreenFaint} stopOpacity="1" />
            <Stop offset="70%" stopColor={Colors.backgroundMid} stopOpacity="1" />
            <Stop offset="100%" stopColor={Colors.background} stopOpacity="1" />
          </RadialGradient>
          {/* Sweep trail gradient */}
          <RadialGradient id="sweepGrad" cx="50%" cy="50%" r="50%">
            <Stop offset="0%" stopColor={Colors.radarGreen} stopOpacity="0" />
            <Stop offset="100%" stopColor={Colors.radarGreen} stopOpacity="0.35" />
          </RadialGradient>
        </Defs>

        {/* Background fill */}
        <Circle cx={cx} cy={cy} r={r} fill="url(#radarBg)" />

        {/* Concentric rings */}
        {Array.from({ length: Radar.rings }).map((_, i) => (
          <Circle
            key={i}
            cx={cx}
            cy={cy}
            r={ringGap * (i + 1)}
            stroke={Colors.gridLine}
            strokeWidth={i === Radar.rings - 1 ? 1.5 : 1}
            fill="none"
          />
        ))}

        {/* Cross-hair lines */}
        <Line x1={cx} y1={cy - r} x2={cx} y2={cy + r} stroke={Colors.gridLine} strokeWidth={1} />
        <Line x1={cx - r} y1={cy} x2={cx + r} y2={cy} stroke={Colors.gridLine} strokeWidth={1} />

        {/* Diagonal lines */}
        <Line
          x1={cx - r * 0.707} y1={cy - r * 0.707}
          x2={cx + r * 0.707} y2={cy + r * 0.707}
          stroke={Colors.gridLineMid} strokeWidth={0.5}
        />
        <Line
          x1={cx + r * 0.707} y1={cy - r * 0.707}
          x2={cx - r * 0.707} y2={cy + r * 0.707}
          stroke={Colors.gridLineMid} strokeWidth={0.5}
        />

        {/* Outer bezel ring */}
        <Circle
          cx={cx} cy={cy} r={r + 2}
          stroke={Colors.radarGreenDim}
          strokeWidth={2}
          fill="none"
        />

        {/* Centre dot */}
        <Circle cx={cx} cy={cy} r={4} fill={Colors.radarGreen} />
      </Svg>

      {/* Animated sweep arm — needs Animated.View wrapper for rotation */}
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          { transform: [{ rotate: sweepRotate }] },
        ]}
        pointerEvents="none"
      >
        <Svg width={size} height={size}>
          <Path d={sweepPath} fill="url(#sweepGrad)" opacity={0.7} />
          {/* Leading arm line */}
          <Line
            x1={cx} y1={cy}
            x2={cx} y2={cy - r}
            stroke={Colors.radarGreen}
            strokeWidth={1.5}
            opacity={0.9}
          />
        </Svg>
      </Animated.View>

      {/* Radar dot children (contact signals) */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        {children}
      </View>

      {/* Cardinal labels */}
      <Text style={[styles.cardinal, { top: 4, left: cx - 5 }]}>N</Text>
      <Text style={[styles.cardinal, { bottom: 4, left: cx - 5 }]}>S</Text>
      <Text style={[styles.cardinal, { left: 6, top: cy - 8 }]}>W</Text>
      <Text style={[styles.cardinal, { right: 6, top: cy - 8 }]}>E</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'relative',
  },
  cardinal: {
    position: 'absolute',
    color: Colors.radarGreenDim,
    fontSize: Typography.fontSize.xs,
    fontWeight: Typography.fontWeight.bold,
    letterSpacing: Typography.letterSpacing.widest,
  },
});
