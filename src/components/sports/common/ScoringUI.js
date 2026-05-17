import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';

// ─── HELPERS ─────────────────────────────────────────────────────
export function PanelWrapper({ children }) {
  return <View style={styles.panelWrapper}>{children}</View>;
}

export function PanelHeading({ title }) {
  return (
    <Text style={styles.panelHeading}>{title}</Text>
  );
}

// ─── WIZARD HEADER ────────────────────────────────────────────────
export function WizardHeader({ title, onClose }) {
  return (
    <View style={styles.wizardHeaderContainer}>
      <Text style={styles.wizardHeaderTitle}>
        {title}
      </Text>
      <TouchableOpacity
        style={styles.wizardHeaderButton}
        onPress={onClose}
      >
        <Text style={styles.wizardHeaderButtonText}>✕ Close</Text>
      </TouchableOpacity>
    </View>
  );
}

// ─── SCORE CIRCLES ───────────────────────────────────────────────
export function ScoreCircles({ won, toWin, color, size = "md", showCheckmark = false }) {
  const isSm = size === "sm";
  const isLg = size === "lg";
  
  const sizeStyle = isSm ? styles.circleSm : isLg ? styles.circleLg : styles.circleMd;
  const gapStyle = isSm ? { gap: 4 } : isLg ? { gap: 8 } : { gap: 6 };
  
  return (
    <View style={[styles.circlesContainer, gapStyle]}>
      {Array.from({ length: toWin }).map((_, i) => {
        const isWon = i < won;
        let colorStyle = styles.circleDefault;
        
        if (isWon) {
          if (color === "blue") {
            colorStyle = isLg ? styles.circleBlueLg : styles.circleBlueMd;
          } else {
            colorStyle = isLg ? styles.circleRoseLg : styles.circleRoseMd;
          }
        }
        
        return (
          <View
            key={i}
            style={[styles.circleBase, sizeStyle, colorStyle]}
          >
            {showCheckmark && isWon && <Text style={styles.checkmark}>✓</Text>}
          </View>
        );
      })}
    </View>
  );
}

// ─── STYLES ──────────────────────────────────────────────────
const styles = StyleSheet.create({
  panelWrapper: {
    marginTop: 8,
    marginBottom: 8,
    paddingHorizontal: 16,
  },
  panelHeading: {
    fontSize: 24,
    fontWeight: '600',
    color: '#dc2626', // red-600
    marginTop: 8,
    marginBottom: 16,
  },
  wizardHeaderContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  wizardHeaderTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#dc2626',
    backgroundColor: 'white',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    elevation: 1, // shadow-sm
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
  },
  wizardHeaderButton: {
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.4)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  wizardHeaderButtonText: {
    color: 'white',
    fontWeight: '600',
    fontSize: 14,
  },
  circlesContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  circleBase: {
    borderRadius: 9999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleSm: {
    width: 14,
    height: 14,
  },
  circleMd: {
    width: 16,
    height: 16,
  },
  circleLg: {
    width: 24,
    height: 24,
    borderWidth: 2,
  },
  circleDefault: {
    backgroundColor: '#e5e7eb', // gray-200
    borderColor: '#d1d5db', // gray-300
    borderWidth: 1,
  },
  circleBlueMd: {
    backgroundColor: '#3b82f6', // blue-500
    borderWidth: 0,
    elevation: 2,
    transform: [{ scaleX: 1.1, scaleY: 1.1 }],
  },
  circleBlueLg: {
    backgroundColor: '#3b82f6',
    borderColor: '#2563eb', // blue-600
    elevation: 4,
    transform: [{ scaleX: 1.1, scaleY: 1.1 }],
  },
  circleRoseMd: {
    backgroundColor: '#f43f5e', // rose-500
    borderWidth: 0,
    elevation: 2,
    transform: [{ scaleX: 1.1, scaleY: 1.1 }],
  },
  circleRoseLg: {
    backgroundColor: '#f43f5e',
    borderColor: '#e11d48', // rose-600
    elevation: 4,
    transform: [{ scaleX: 1.1, scaleY: 1.1 }],
  },
  checkmark: {
    color: 'white',
    fontSize: 10,
    fontWeight: '900',
  },
  // UI_CLASSES styles
  selectCls: {
    width: '100%',
    padding: 12,
    borderRadius: 8,
    fontSize: 24,
    backgroundColor: 'white',
    color: '#dc2626',
    fontWeight: 'bold',
    borderWidth: 1,
    borderColor: '#fecaca', // red-200
    elevation: 1,
  },
  primaryBtn: {
    width: '100%',
    backgroundColor: 'white',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#fecaca',
    elevation: 2,
  },
  primaryBtnText: {
    color: '#dc2626',
    fontSize: 24,
    fontWeight: '900',
  },
  confirmBtn: {
    width: '100%',
    backgroundColor: '#10b981', // emerald-500
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
  },
  confirmBtnText: {
    color: 'white',
    fontSize: 24,
    fontWeight: '900',
  },
  backBtn: {
    width: '100%',
    backgroundColor: '#f3f4f6', // gray-100
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#d1d5db',
    elevation: 1,
  },
  backBtnText: {
    color: '#374151', // gray-700
    fontSize: 20,
    fontWeight: 'bold',
  },
});

export const UI_CLASSES = {
  selectCls: styles.selectCls,
  primaryBtn: styles.primaryBtn,
  primaryBtnText: styles.primaryBtnText,
  confirmBtn: styles.confirmBtn,
  confirmBtnText: styles.confirmBtnText,
  backBtn: styles.backBtn,
  backBtnText: styles.backBtnText,
};
