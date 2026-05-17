import React, { useCallback, useEffect, useState, useMemo } from "react";
import {
  View, Text, TouchableOpacity, ScrollView, StyleSheet,
  ActivityIndicator, Modal,
} from 'react-native';
import Icon from 'react-native-vector-icons/Feather';
import { getMatchBalls } from "../../../../api/matchApi";

const EXTRA_CONFIG = {
  legbye: { label: "Leg Bye", colorBg: '#fff7ed', colorText: '#c2410c', colorBorder: '#fed7aa' },
  bye: { label: "Bye", colorBg: '#fefce8', colorText: '#a16207', colorBorder: '#fef08a' },
  wide: { label: "Wide", colorBg: '#ecfeff', colorText: '#0e7490', colorBorder: '#a5f3fc' },
  noball: { label: "No Ball", colorBg: '#fdf2f8', colorText: '#be185d', colorBorder: '#fbcfe8' },
};

const EVENT_FILTERS = [
  { key: "boundary", label: "Boundaries", activeBg: '#2563eb', idleBg: '#eff6ff', idleText: '#1d4ed8', idleBorder: '#bfdbfe' },
  { key: "wicket",   label: "Wickets",    activeBg: '#dc2626', idleBg: '#fef2f2', idleText: '#dc2626', idleBorder: '#fecaca' },
  { key: "extra",    label: "Extras",     activeBg: '#f97316', idleBg: '#fff7ed', idleText: '#ea580c', idleBorder: '#fed7aa' },
  { key: "dot",      label: "Dot Balls",  activeBg: '#4b5563', idleBg: '#f9fafb', idleText: '#374151', idleBorder: '#d1d5db' },
];

// Simple native picker modal to replace <select>
function PickerModal({ label, value, options, onChange }) {
  const [open, setOpen] = useState(false);
  const selectedLabel = options.find(o => o.value === value)?.label ?? value;
  return (
    <>
      <TouchableOpacity style={filterStyles.pickerBtn} onPress={() => setOpen(true)}>
        <Text style={filterStyles.pickerLabel}>{label}</Text>
        <Text style={filterStyles.pickerValue} numberOfLines={1}>{selectedLabel}</Text>
        <Icon name="chevron-down" size={14} color="#6b7280" />
      </TouchableOpacity>
      <Modal transparent visible={open} animationType="slide" onRequestClose={() => setOpen(false)}>
        <TouchableOpacity style={filterStyles.pickerOverlay} activeOpacity={1} onPress={() => setOpen(false)} />
        <View style={filterStyles.pickerSheet}>
          <View style={filterStyles.pickerHandle} />
          <Text style={filterStyles.pickerTitle}>{label}</Text>
          <ScrollView>
            {options.map(opt => (
              <TouchableOpacity
                key={opt.value}
                style={[filterStyles.pickerOption, opt.value === value && filterStyles.pickerOptionActive]}
                onPress={() => { onChange(opt.value); setOpen(false); }}
              >
                <Text style={[filterStyles.pickerOptionText, opt.value === value && filterStyles.pickerOptionTextActive]}>
                  {opt.label}
                </Text>
                {opt.value === value && <Icon name="check" size={16} color="#2563eb" />}
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </Modal>
    </>
  );
}

const BallByBallTab = ({ matchId, team1Name, team2Name, team1Id, team2Id }) => {
  const [activeTeam, setActiveTeam] = useState(team1Id);
  const [balls, setBalls] = useState([]);
  const [loading, setLoading] = useState(false);

  // ─── Filter state ───────────────────────────────────────────────────────────
  const [showFilters, setShowFilters] = useState(false);
  const [eventFilters, setEventFilters] = useState([]);
  const [selectedBatsman, setSelectedBatsman] = useState("all");
  const [selectedBowler, setSelectedBowler] = useState("all");

  const fetchBalls = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getMatchBalls(matchId, activeTeam);
      setBalls(res);
    } catch (error) {
      console.error("Error fetching balls:", error);
      setBalls([]);
    } finally {
      setLoading(false);
    }
  }, [activeTeam, matchId]);

  useEffect(() => {
    if (matchId && activeTeam) fetchBalls();
  }, [activeTeam, fetchBalls, matchId]);

  // Reset filters on team change
  useEffect(() => { clearFilters(); }, [activeTeam]);

  const clearFilters = () => {
    setEventFilters([]);
    setSelectedBatsman("all");
    setSelectedBowler("all");
  };

  const toggleEventFilter = (key) => {
    setEventFilters(prev =>
      prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key]
    );
  };

  const hasActiveFilters = eventFilters.length > 0 || selectedBatsman !== "all" || selectedBowler !== "all";

  // Unique player options
  const batsmanOptions = useMemo(() => [
    { value: "all", label: "All Players" },
    ...Array.from(new Set(balls.map(b => b.batsmanName).filter(Boolean))).map(n => ({ value: n, label: n })),
  ], [balls]);

  const bowlerOptions = useMemo(() => [
    { value: "all", label: "All Players" },
    ...Array.from(new Set(balls.map(b => b.bowlerName).filter(Boolean))).map(n => ({ value: n, label: n })),
  ], [balls]);

  // Apply filters
  const filteredBalls = useMemo(() => balls.filter(ball => {
    if (selectedBatsman !== "all" && ball.batsmanName !== selectedBatsman) return false;
    if (selectedBowler !== "all" && ball.bowlerName !== selectedBowler) return false;
    if (eventFilters.length === 0) return true;

    const isBoundary = ball.event === "4" || ball.event === "6" || ball.isBoundary === true;
    const isWicket = ball.isWicket === true;
    const isExtra = ["wide", "noball", "legbye", "bye"].includes(ball.eventType);
    const isDot = ball.event === "0" && !ball.isWicket && ball.eventType === "run";

    return (
      (eventFilters.includes("boundary") && isBoundary) ||
      (eventFilters.includes("wicket") && isWicket) ||
      (eventFilters.includes("extra") && isExtra) ||
      (eventFilters.includes("dot") && isDot)
    );
  }), [balls, eventFilters, selectedBatsman, selectedBowler]);

  // ─── Style helpers ──────────────────────────────────────────────────────────
  const getBallBgColor = (ball) => {
    if (ball.isWicket) return { backgroundColor: '#dc2626', color: 'white' };
    if (ball.event === "6") return { backgroundColor: '#7e22ce', color: 'white' };
    if (ball.event === "4") return { backgroundColor: '#2563eb', color: 'white' };
    if (ball.eventType === "wide") return { backgroundColor: '#06b6d4', color: 'white' };
    if (ball.eventType === "noball") return { backgroundColor: '#ec4899', color: 'white' };
    if (ball.eventType === "legbye") return { backgroundColor: '#fb923c', color: 'white' };
    if (ball.eventType === "bye") return { backgroundColor: '#facc15', color: '#111827' };
    return { backgroundColor: '#f3f4f6', color: '#1f2937', borderColor: '#e5e7eb', borderWidth: 1 };
  };

  const getBallDisplay = (ball) => {
    const runs = ball.runs > 0 ? `+${ball.runs}` : "";
    const colorStyle = { color: getBallBgColor(ball).color };
    const abbr = { wide: "WD", noball: "NB", legbye: "LB", bye: "B" }[ball.eventType];
    if (abbr) {
      return (
        <View style={styles.centerAlign}>
          <Text style={[styles.ballDisplayMain, colorStyle]}>{abbr}</Text>
          {runs !== "" && <Text style={[styles.ballDisplaySub, colorStyle]}>{runs}</Text>}
        </View>
      );
    }
    return <Text style={[styles.ballDisplayMainBase, colorStyle]}>{ball.event}</Text>;
  };

  return (
    <View style={styles.container}>
      {/* Team Tabs */}
      <View style={styles.tabsHeader}>
        {[
          { id: team1Id, name: team1Name },
          { id: team2Id, name: team2Name },
        ].map((team) => (
          <TouchableOpacity
            key={team.id}
            onPress={() => setActiveTeam(team.id)}
            style={[styles.tabButton, activeTeam === team.id && styles.tabButtonActive]}
          >
            <Text style={[styles.tabText, activeTeam === team.id && styles.tabTextActive]}>
              {team.name}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* ─── Filter Header ─── */}
      {balls.length > 0 && !loading && (
        <View style={filterStyles.filterHeader}>
          <TouchableOpacity
            onPress={() => setShowFilters(!showFilters)}
            style={filterStyles.filterToggle}
          >
            <Icon name="filter" size={16} color="#374151" />
            <Text style={filterStyles.filterToggleText}>
              {showFilters ? "Hide Filters" : "Show Filters"}
            </Text>
          </TouchableOpacity>
          <View style={filterStyles.filterRight}>
            <Text style={filterStyles.countText}>
              {filteredBalls.length} / {balls.length} balls
            </Text>
            {hasActiveFilters && (
              <TouchableOpacity onPress={clearFilters} style={filterStyles.clearBtn}>
                <Icon name="x" size={12} color="#dc2626" />
                <Text style={filterStyles.clearText}>Clear</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      )}

      {/* ─── Filter Panel ─── */}
      {showFilters && balls.length > 0 && !loading && (
        <View style={filterStyles.panel}>
          {/* Event Pills */}
          <Text style={filterStyles.panelSectionLabel}>Event Type</Text>
          <View style={filterStyles.pillsRow}>
            {/* "All" pill */}
            <TouchableOpacity
              style={[filterStyles.pill, { backgroundColor: eventFilters.length === 0 ? '#1f2937' : '#f9fafb', borderColor: eventFilters.length === 0 ? '#1f2937' : '#d1d5db' }]}
              onPress={() => setEventFilters([])}
            >
              <Text style={[filterStyles.pillText, { color: eventFilters.length === 0 ? 'white' : '#374151' }]}>All</Text>
            </TouchableOpacity>
            {EVENT_FILTERS.map(f => {
              const isActive = eventFilters.includes(f.key);
              return (
                <TouchableOpacity
                  key={f.key}
                  style={[filterStyles.pill, {
                    backgroundColor: isActive ? f.activeBg : f.idleBg,
                    borderColor: isActive ? f.activeBg : f.idleBorder,
                  }]}
                  onPress={() => toggleEventFilter(f.key)}
                >
                  <Text style={[filterStyles.pillText, { color: isActive ? 'white' : f.idleText }]}>
                    {f.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Player pickers */}
          <View style={filterStyles.pickersRow}>
            <View style={{ flex: 1 }}>
              <PickerModal label="Batsman" value={selectedBatsman} options={batsmanOptions} onChange={setSelectedBatsman} />
            </View>
            <View style={{ width: 12 }} />
            <View style={{ flex: 1 }}>
              <PickerModal label="Bowler" value={selectedBowler} options={bowlerOptions} onChange={setSelectedBowler} />
            </View>
          </View>
        </View>
      )}

      {/* Ball List */}
      <View style={styles.listContainer}>
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#dc2626" />
            <Text style={styles.loadingText}>Fetching Timeline...</Text>
          </View>
        ) : balls.length === 0 ? (
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIconBox}>
              <Icon name="clock" size={32} color="#d1d5db" />
            </View>
            <Text style={styles.emptyText}>Innings history will appear here once the match starts.</Text>
          </View>
        ) : filteredBalls.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No balls match this filter.</Text>
            <TouchableOpacity onPress={clearFilters} style={filterStyles.clearBallsBtn}>
              <Text style={filterStyles.clearBallsBtnText}>Clear Filters</Text>
            </TouchableOpacity>
          </View>
        ) : (
          filteredBalls.map((ball) => {
            const extraConfig = EXTRA_CONFIG[ball.eventType];
            return (
              <View key={ball.id} style={styles.ballRow}>
                {/* Left */}
                <View style={styles.ballLeftCol}>
                  <Text style={styles.overBallText}>{ball.overBall}</Text>
                  <View style={[styles.ballCircle, getBallBgColor(ball)]}>
                    {getBallDisplay(ball)}
                  </View>
                </View>
                {/* Right */}
                <View style={styles.ballRightCol}>
                  <View style={styles.bowlerBatsmanRow}>
                    <Text style={styles.bowlerName}>{ball.bowlerName}</Text>
                    <Text style={styles.toText}>to</Text>
                    <Text style={styles.batsmanName}>{ball.batsmanName}</Text>
                  </View>
                  {ball.nonStrikerName ? (
                    <Text style={styles.nonStrikerText}>Non-striker: {ball.nonStrikerName}</Text>
                  ) : null}
                  {ball.isWicket && (
                    <View style={styles.wicketBox}>
                      <Text style={styles.wicketTitle}>OUT! {ball.dismissalType}</Text>
                      <Text style={styles.wicketDesc}>
                        {ball.outPlayerName}{ball.fielderName ? ` c ${ball.fielderName}` : ""}
                      </Text>
                    </View>
                  )}
                  {ball.isBoundary && !ball.isWicket && (
                    <View style={styles.boundaryBadgeContainer}>
                      <View style={[styles.boundaryBadge, ball.event === "6" ? styles.badgePurple : styles.badgeBlue]}>
                        <Text style={[styles.boundaryBadgeText, ball.event === "6" ? styles.badgeTextPurple : styles.badgeTextBlue]}>
                          {ball.event === "6" ? "MAXIMUM" : "FOUR"}
                        </Text>
                      </View>
                    </View>
                  )}
                  {extraConfig && (
                    <View style={styles.extraContainer}>
                      <View style={[styles.extraBadge, { backgroundColor: extraConfig.colorBg, borderColor: extraConfig.colorBorder }]}>
                        <Text style={[styles.extraBadgeText, { color: extraConfig.colorText }]}>{extraConfig.label}</Text>
                      </View>
                      {ball.extra > 0 && <Text style={styles.extraRunsText}>+{ball.extra} extra</Text>}
                    </View>
                  )}
                  {ball.comment ? <Text style={styles.commentText}>{ball.comment}</Text> : null}
                </View>
              </View>
            );
          })
        )}
      </View>
    </View>
  );
};

export default BallByBallTab;

// ─── Filter Styles ────────────────────────────────────────────────────────────
const filterStyles = StyleSheet.create({
  filterHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
    backgroundColor: '#f9fafb',
  },
  filterToggle: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  filterToggleText: { fontSize: 13, fontWeight: '600', color: '#374151' },
  filterRight: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  countText: { fontSize: 12, color: '#6b7280' },
  clearBtn: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  clearText: { fontSize: 12, fontWeight: '700', color: '#dc2626' },
  panel: {
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
    backgroundColor: 'white',
    gap: 12,
  },
  panelSectionLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#9ca3af',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  pillsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 99,
    borderWidth: 1,
  },
  pillText: { fontSize: 12, fontWeight: '700' },
  pickersRow: { flexDirection: 'row', marginTop: 4 },
  pickerBtn: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f9fafb',
    gap: 6,
  },
  pickerLabel: { fontSize: 10, fontWeight: '700', color: '#9ca3af', textTransform: 'uppercase' },
  pickerValue: { flex: 1, fontSize: 12, color: '#374151', fontWeight: '600' },
  pickerOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)' },
  pickerSheet: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: 'white', borderTopLeftRadius: 20, borderTopRightRadius: 20,
    padding: 20, maxHeight: '60%', elevation: 12,
  },
  pickerHandle: { width: 44, height: 4, backgroundColor: '#e5e7eb', borderRadius: 2, alignSelf: 'center', marginBottom: 14 },
  pickerTitle: { fontSize: 16, fontWeight: '700', color: '#1f2937', marginBottom: 10 },
  pickerOption: {
    paddingVertical: 12, paddingHorizontal: 4,
    borderBottomWidth: 1, borderBottomColor: '#f3f4f6',
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
  },
  pickerOptionActive: { backgroundColor: '#eff6ff', borderRadius: 8 },
  pickerOptionText: { fontSize: 14, color: '#374151' },
  pickerOptionTextActive: { color: '#2563eb', fontWeight: '700' },
  clearBallsBtn: { marginTop: 12, paddingVertical: 8, paddingHorizontal: 16, backgroundColor: '#eff6ff', borderRadius: 8 },
  clearBallsBtnText: { color: '#2563eb', fontWeight: '700', fontSize: 13 },
});

// ─── Main Styles ──────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: {
    backgroundColor: 'white',
    minHeight: 500,
    paddingBottom: 40,
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
    marginHorizontal: 16,
    marginVertical: 16,
  },
  tabsHeader: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
    backgroundColor: 'white',
  },
  tabButton: { flex: 1, paddingVertical: 16, alignItems: 'center' },
  tabButtonActive: {
    borderBottomWidth: 4,
    borderBottomColor: '#2563eb',
    backgroundColor: '#eff6ff',
  },
  tabText: { fontSize: 12, fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: 1, color: '#9ca3af' },
  tabTextActive: { color: '#2563eb' },
  listContainer: { flex: 1 },
  loadingContainer: { alignItems: 'center', justifyContent: 'center', height: 256 },
  loadingText: { marginTop: 16, color: '#6b7280' },
  ballRow: {
    flexDirection: 'row',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  ballLeftCol: { alignItems: 'center', minWidth: 52, marginRight: 16 },
  overBallText: { fontSize: 11, fontWeight: 'bold', color: '#9ca3af', marginBottom: 6 },
  ballCircle: {
    width: 44, height: 44, borderRadius: 22,
    alignItems: 'center', justifyContent: 'center',
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1, shadowRadius: 1, elevation: 1,
  },
  centerAlign: { alignItems: 'center' },
  ballDisplayMain: { fontSize: 12, fontWeight: 'bold', lineHeight: 12 },
  ballDisplayMainBase: { fontSize: 16, fontWeight: '900' },
  ballDisplaySub: { fontSize: 10, lineHeight: 10, marginTop: 2 },
  ballRightCol: { flex: 1, paddingTop: 4 },
  bowlerBatsmanRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' },
  bowlerName: { fontSize: 14, fontWeight: 'bold', color: '#111827' },
  toText: { fontSize: 12, color: '#9ca3af', fontStyle: 'italic', marginHorizontal: 6 },
  batsmanName: { fontSize: 14, fontWeight: '600', color: '#1f2937' },
  nonStrikerText: { fontSize: 11, color: '#9ca3af', marginTop: 2 },
  wicketBox: {
    marginTop: 8, padding: 8,
    backgroundColor: '#fef2f2', borderRadius: 6,
    borderWidth: 1, borderColor: '#fee2e2',
  },
  wicketTitle: {
    fontSize: 11, fontWeight: '900', color: '#dc2626',
    textTransform: 'uppercase', letterSpacing: -0.5,
  },
  wicketDesc: { fontSize: 13, color: '#991b1b', fontWeight: '500', marginTop: 2 },
  boundaryBadgeContainer: { marginTop: 6, alignItems: 'flex-start' },
  boundaryBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 4, borderWidth: 1 },
  badgePurple: { backgroundColor: '#faf5ff', borderColor: '#f3e8ff' },
  badgeBlue: { backgroundColor: '#eff6ff', borderColor: '#dbeafe' },
  boundaryBadgeText: { fontSize: 10, fontWeight: 'bold' },
  badgeTextPurple: { color: '#7e22ce' },
  badgeTextBlue: { color: '#1d4ed8' },
  extraContainer: { marginTop: 6, flexDirection: 'row', alignItems: 'center' },
  extraBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 4, borderWidth: 1 },
  extraBadgeText: { fontSize: 10, fontWeight: 'bold' },
  extraRunsText: { fontSize: 11, color: '#6b7280', marginLeft: 8 },
  commentText: {
    fontSize: 12, color: '#6b7280', marginTop: 8, lineHeight: 18,
    borderLeftWidth: 2, borderLeftColor: '#f3f4f6', paddingLeft: 8,
  },
  emptyContainer: {
    alignItems: 'center', justifyContent: 'center',
    paddingVertical: 80, paddingHorizontal: 40,
  },
  emptyIconBox: { backgroundColor: '#f9fafb', padding: 16, borderRadius: 40, marginBottom: 12 },
  emptyText: { color: '#9ca3af', fontSize: 14, fontWeight: '500', textAlign: 'center' },
});
