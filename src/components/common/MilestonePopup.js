import React, { useEffect, useRef } from "react";
import { View, Text, StyleSheet, Animated } from "react-native";

const AUTO_MS = 2500;

const COLOR_MAP = {
  gold:  { border: "#eab308", bg: "#1c1917" },
  red:   { border: "#ef4444", bg: "#1c1917" },
  blue:  { border: "#3b82f6", bg: "#1c1917" },
  green: { border: "#22c55e", bg: "#1c1917" },
};

/**
 * Auto-dismissing milestone popup for React Native.
 * Usage: {milestone && <MilestonePopup milestone={milestone} onDismissRef={onDismissRef} />}
 */
export default function MilestonePopup({ milestone, onDismissRef }) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(-20)).current;

  useEffect(() => {
    if (!milestone) return;
    // Animate in
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 250, useNativeDriver: true }),
      Animated.timing(translateY, { toValue: 0, duration: 250, useNativeDriver: true }),
    ]).start();

    // Auto-dismiss using stable ref callback
    const t = setTimeout(() => {
      Animated.parallel([
        Animated.timing(opacity, { toValue: 0, duration: 300, useNativeDriver: true }),
        Animated.timing(translateY, { toValue: -20, duration: 300, useNativeDriver: true }),
      ]).start(() => {
        if (onDismissRef?.current) onDismissRef.current();
      });
    }, AUTO_MS);

    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [milestone]);

  if (!milestone) return null;

  const colors = COLOR_MAP[milestone.color] ?? COLOR_MAP.gold;

  return (
    <Animated.View
      style={[
        styles.container,
        {
          opacity,
          transform: [{ translateY }],
          borderLeftColor: colors.border,
          backgroundColor: colors.bg,
        },
      ]}
      pointerEvents="none"
    >
      <Text style={styles.emoji}>{milestone.emoji}</Text>
      <Text style={styles.title}>{milestone.title}</Text>
      {milestone.subtitle ? (
        <Text style={styles.subtitle}>{milestone.subtitle}</Text>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    top: 16,
    alignSelf: "center",
    zIndex: 9999,
    borderLeftWidth: 4,
    borderRadius: 12,
    paddingHorizontal: 24,
    paddingVertical: 14,
    minWidth: 260,
    maxWidth: "90%",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 12,
  },
  emoji: {
    fontSize: 40,
    marginBottom: 4,
  },
  title: {
    color: "white",
    fontWeight: "900",
    fontSize: 18,
    textAlign: "center",
  },
  subtitle: {
    color: "#9ca3af",
    fontSize: 13,
    marginTop: 2,
    fontWeight: "500",
    textAlign: "center",
  },
});
