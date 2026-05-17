import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView } from "react-native";
import axios from "axios";
import LoadingSpinner from "../../common/LoadingSpinner";
import config from "../../../../config";

const url = config.BASE_URL;

export default function TournamentPoints({ tournamentId, sport }) {
  const [points, setPoints] = useState([]);
  const [loading, setLoading] = useState(false);
  const [ds, setDs] = useState(sport || "cricket");

  useEffect(() => {
    if (!tournamentId) return;
    (async () => {
      try {
        setLoading(true);
        const res = await axios.get(`${url}tournament/${tournamentId}/points`);
        const list = Array.isArray(res.data) ? res.data : [];
        setPoints(list);
        if (sport) {
          setDs(sport.toLowerCase());
          return;
        }
        // Auto-detect from data shape if no sport provided
        const first = list[0];
        const hasGD = first && (first.goalDifference !== undefined && first.goalDifference !== null);
        const hasDraws = list.some((r) => (Number(r.draws) || 0) > 0);
        
        // Final decision on structure
        let detect = "cricket";
        if (hasGD) {
          detect = hasDraws ? "futsal" : "volleyball";
        }
        setDs(detect);
      } catch (err) {
        if (err.response?.status === 404) {
          setPoints([]);
        } else {
          console.error("Error fetching points:", err);
        }
      } finally {
        setLoading(false);
      }
    })();
  }, [tournamentId, sport]); // added sport to dependency array

  if (loading) return <LoadingSpinner />;
  if (!points.length) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>No points data available</Text>
      </View>
    );
  }

  const s = sport?.toLowerCase() || ds;

  const sortedPoints = [...points].sort((a, b) => {
    // 1. Primary: Points (Desc)
    const pointsA = Number(a.points) || 0;
    const pointsB = Number(b.points) || 0;
    if (pointsB !== pointsA) {
      return pointsB - pointsA;
    }

    // 2. Secondary: Sport-specific tie-breakers
    if (s === "cricket") {
      return (Number(b.nrr) || 0) - (Number(a.nrr) || 0);
    }
    if (s === "futsal") {
      const gdA = a.goalDifference ?? (Number(a.goalsFor) || 0) - (Number(a.goalsAgainst) || 0);
      const gdB = b.goalDifference ?? (Number(b.goalsFor) || 0) - (Number(b.goalsAgainst) || 0);
      if (gdB !== gdA) return gdB - gdA;
      return (Number(b.goalsFor) || 0) - (Number(a.goalsFor) || 0);
    }
    if (s === "volleyball") {
      const sdA = (Number(a.goalsFor) || 0) - (Number(a.goalsAgainst) || 0);
      const sdB = (Number(b.goalsFor) || 0) - (Number(b.goalsAgainst) || 0);
      if (sdB !== sdA) return sdB - sdA;
      return (Number(b.goalsFor) || 0) - (Number(a.goalsFor) || 0);
    }

    // 3. Tertiary: Wins (Desc)
    return (Number(b.wins) || 0) - (Number(a.wins) || 0);
  });

  if (s === "futsal") return <FutsalTable rows={sortedPoints} />;
  if (s === "volleyball") return <VolleyballTable rows={sortedPoints} />;
  if (s === "badminton")
    return <SimpleTable rows={sortedPoints} color="violet" legend="Win = 2 pts" />;
  if (s === "table tennis" || s === "tabletennis")
    return <SimpleTable rows={sortedPoints} color="blue" legend="Win = 2 pts" />;
  if (s === "tug of war" || s === "tugofwar")
    return <SimpleTable rows={sortedPoints} color="amber" legend="Win = 2 pts · Best of rounds" />;
  if (s === "ludo")
    return <SimpleTable rows={sortedPoints} color="orange" legend="Win = 2 pts" />;
  return <CricketTable rows={sortedPoints} />;
}

// ─── Shared Components ───────────────────────────────────────────────

function Wrapper({ children, legend, headerColor }) {
  return (
    <View style={styles.wrapper}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={styles.table}>
          {children}
        </View>
      </ScrollView>
      {legend && (
        <View style={styles.legendContainer}>
          <Text style={styles.legendText}>{legend}</Text>
        </View>
      )}
    </View>
  );
}

function Rank({ r }) {
  const bg =
    r === 1 ? "#facc15" : // yellow-400
    r === 2 ? "#d1d5db" : // gray-300
    r === 3 ? "#fb923c" : // orange-400
    "#e5e7eb"; // gray-200
    
  return (
    <View style={[styles.rankBadge, { backgroundColor: bg }]}>
      <Text style={styles.rankText}>{r}</Text>
    </View>
  );
}

function Nrr({ v }) {
  const n = Number(v) || 0;
  const color = n > 0 ? "#16a34a" : n < 0 ? "#ef4444" : "#6b7280"; // green, red, gray
  return (
    <Text style={[styles.monoText, { color }]}>
      {n > 0 ? "+" : ""}
      {n.toFixed(3)}
    </Text>
  );
}

function Gd({ v }) {
  const color = v > 0 ? "#16a34a" : v < 0 ? "#ef4444" : "#6b7280";
  return (
    <Text style={[styles.monoText, { color }]}>
      {v > 0 ? "+" : ""}
      {v}
    </Text>
  );
}

// ─── Tables ─────────────────────────────────────────────────────

function CricketTable({ rows }) {
  return (
    <Wrapper legend="P W L Pts NRR">
      {/* Header */}
      <View style={[styles.row, styles.headerRow, { backgroundColor: '#dc2626' }]}>
        <Text style={[styles.cell, styles.headerCell, styles.teamCell]}>Team</Text>
        <Text style={[styles.cell, styles.headerCell, styles.numCell]}>P</Text>
        <Text style={[styles.cell, styles.headerCell, styles.numCell]}>W</Text>
        <Text style={[styles.cell, styles.headerCell, styles.numCell]}>L</Text>
        <Text style={[styles.cell, styles.headerCell, styles.numCell]}>Pts</Text>
        <Text style={[styles.cell, styles.headerCell, styles.numCell]}>NRR</Text>
      </View>
      {/* Body */}
      {rows.map((t, i) => (
        <View key={t.teamId || i} style={[styles.row, i % 2 !== 0 && styles.rowEven]}>
          <View style={[styles.cell, styles.teamCell, styles.rowTeam]}>
            <Rank r={i + 1} />
            <Text style={styles.teamNameText} numberOfLines={1}>{t.teamName}</Text>
          </View>
          <Text style={[styles.cell, styles.numCell, styles.pText]}>{t.played}</Text>
          <Text style={[styles.cell, styles.numCell, styles.wText]}>{t.wins}</Text>
          <Text style={[styles.cell, styles.numCell, styles.lText]}>{t.losses}</Text>
          <Text style={[styles.cell, styles.numCell, styles.ptsText]}>{t.points}</Text>
          <View style={[styles.cell, styles.numCell]}>
            <Nrr v={t.nrr} />
          </View>
        </View>
      ))}
    </Wrapper>
  );
}

function FutsalTable({ rows }) {
  return (
    <Wrapper legend="Win=3 Draw=1 Loss=0 · GD = Goal Difference">
      <View style={[styles.row, styles.headerRow, { backgroundColor: '#059669' }]}>
        <Text style={[styles.cell, styles.headerCell, styles.teamCell]}>Team</Text>
        <Text style={[styles.cell, styles.headerCell, styles.numCell]}>P</Text>
        <Text style={[styles.cell, styles.headerCell, styles.numCell]}>W</Text>
        <Text style={[styles.cell, styles.headerCell, styles.numCell]}>D</Text>
        <Text style={[styles.cell, styles.headerCell, styles.numCell]}>L</Text>
        <Text style={[styles.cell, styles.headerCell, styles.numCell]}>GF</Text>
        <Text style={[styles.cell, styles.headerCell, styles.numCell]}>GA</Text>
        <Text style={[styles.cell, styles.headerCell, styles.numCell]}>GD</Text>
        <Text style={[styles.cell, styles.headerCell, styles.numCell]}>Pts</Text>
      </View>
      {rows.map((t, i) => {
        const gd = t.goalDifference ?? (t.goalsFor ?? 0) - (t.goalsAgainst ?? 0);
        return (
          <View key={t.teamId || i} style={[styles.row, i % 2 !== 0 && styles.rowEven]}>
            <View style={[styles.cell, styles.teamCell, styles.rowTeam]}>
              <Rank r={i + 1} />
              <Text style={styles.teamNameText} numberOfLines={1}>{t.teamName}</Text>
            </View>
            <Text style={[styles.cell, styles.numCell, styles.pText]}>{t.played}</Text>
            <Text style={[styles.cell, styles.numCell, styles.wText]}>{t.wins}</Text>
            <Text style={[styles.cell, styles.numCell, styles.dText]}>{t.draws ?? 0}</Text>
            <Text style={[styles.cell, styles.numCell, styles.lText]}>{t.losses}</Text>
            <Text style={[styles.cell, styles.numCell, styles.pText]}>{t.goalsFor ?? 0}</Text>
            <Text style={[styles.cell, styles.numCell, styles.pText]}>{t.goalsAgainst ?? 0}</Text>
            <View style={[styles.cell, styles.numCell]}>
              <Gd v={gd} />
            </View>
            <Text style={[styles.cell, styles.numCell, styles.ptsText]}>{t.points}</Text>
          </View>
        );
      })}
    </Wrapper>
  );
}

function VolleyballTable({ rows }) {
  return (
    <Wrapper legend="SW=Sets Won  SL=Sets Lost  SD=Set Diff · 3-0/3-1: winner 3pts | 3-2: winner 3 loser 1">
      <View style={[styles.row, styles.headerRow, { backgroundColor: '#2563eb' }]}>
        <Text style={[styles.cell, styles.headerCell, styles.teamCell]}>Team</Text>
        <Text style={[styles.cell, styles.headerCell, styles.numCell]}>P</Text>
        <Text style={[styles.cell, styles.headerCell, styles.numCell]}>W</Text>
        <Text style={[styles.cell, styles.headerCell, styles.numCell]}>L</Text>
        <Text style={[styles.cell, styles.headerCell, styles.numCell]}>SW</Text>
        <Text style={[styles.cell, styles.headerCell, styles.numCell]}>SL</Text>
        <Text style={[styles.cell, styles.headerCell, styles.numCell]}>SD</Text>
        <Text style={[styles.cell, styles.headerCell, styles.numCell]}>Pts</Text>
      </View>
      {rows.map((t, i) => {
        const sw = t.goalsFor ?? 0, sl = t.goalsAgainst ?? 0;
        return (
          <View key={t.teamId || i} style={[styles.row, i % 2 !== 0 && styles.rowEven]}>
            <View style={[styles.cell, styles.teamCell, styles.rowTeam]}>
              <Rank r={i + 1} />
              <Text style={styles.teamNameText} numberOfLines={1}>{t.teamName}</Text>
            </View>
            <Text style={[styles.cell, styles.numCell, styles.pText]}>{t.played}</Text>
            <Text style={[styles.cell, styles.numCell, styles.wText]}>{t.wins}</Text>
            <Text style={[styles.cell, styles.numCell, styles.lText]}>{t.losses}</Text>
            <Text style={[styles.cell, styles.numCell, styles.wText]}>{sw}</Text>
            <Text style={[styles.cell, styles.numCell, styles.pText]}>{sl}</Text>
            <View style={[styles.cell, styles.numCell]}>
              <Gd v={sw - sl} />
            </View>
            <Text style={[styles.cell, styles.numCell, styles.ptsText]}>{t.points}</Text>
          </View>
        );
      })}
    </Wrapper>
  );
}

function SimpleTable({ rows, color, legend }) {
  const bgColors = {
    violet: "#7c3aed",
    blue: "#2563eb",
    amber: "#d97706",
    orange: "#ea580c",
  };
  const headerBg = bgColors[color] || "#374151";

  return (
    <Wrapper legend={legend}>
      <View style={[styles.row, styles.headerRow, { backgroundColor: headerBg }]}>
        <Text style={[styles.cell, styles.headerCell, styles.teamCell]}>Team</Text>
        <Text style={[styles.cell, styles.headerCell, styles.numCell]}>P</Text>
        <Text style={[styles.cell, styles.headerCell, styles.numCell]}>W</Text>
        <Text style={[styles.cell, styles.headerCell, styles.numCell]}>L</Text>
        <Text style={[styles.cell, styles.headerCell, styles.numCell]}>Pts</Text>
      </View>
      {rows.map((t, i) => (
        <View key={t.teamId || i} style={[styles.row, i % 2 !== 0 && styles.rowEven]}>
          <View style={[styles.cell, styles.teamCell, styles.rowTeam]}>
            <Rank r={i + 1} />
            <Text style={styles.teamNameText} numberOfLines={1}>{t.teamName}</Text>
          </View>
          <Text style={[styles.cell, styles.numCell, styles.pText]}>{t.played}</Text>
          <Text style={[styles.cell, styles.numCell, styles.wText]}>{t.wins}</Text>
          <Text style={[styles.cell, styles.numCell, styles.lText]}>{t.losses}</Text>
          <Text style={[styles.cell, styles.numCell, styles.ptsText]}>{t.points}</Text>
        </View>
      ))}
    </Wrapper>
  );
}

const styles = StyleSheet.create({
  emptyContainer: {
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderStyle: 'dashed',
    margin: 16,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#6b7280',
  },
  wrapper: {
    backgroundColor: 'white',
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#f3f4f6',
    marginHorizontal: 16,
    marginBottom: 16,
  },
  table: {
    minWidth: '100%', // take full width, but can scroll if cells push it wider
  },
  row: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  rowEven: {
    backgroundColor: '#f9fafb',
  },
  headerRow: {
    borderBottomWidth: 0,
  },
  cell: {
    paddingVertical: 12,
    paddingHorizontal: 8,
    justifyContent: 'center',
  },
  headerCell: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 12,
    textTransform: 'uppercase',
  },
  teamCell: {
    width: 140, // fixed width for team column to ensure alignment
  },
  numCell: {
    width: 50, // fixed width for number columns
    alignItems: 'center',
    textAlign: 'center',
  },
  rowTeam: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  teamNameText: {
    fontWeight: '500',
    color: '#111827',
    marginLeft: 8,
    flexShrink: 1,
  },
  pText: {
    color: '#4b5563',
  },
  wText: {
    color: '#16a34a',
    fontWeight: '600',
  },
  lText: {
    color: '#ef4444',
    fontWeight: '600',
  },
  dText: {
    color: '#f59e0b',
    fontWeight: '600',
  },
  ptsText: {
    fontWeight: 'bold',
    fontSize: 16,
    color: '#111827',
  },
  rankBadge: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankText: {
    color: 'white',
    fontWeight: '900',
    fontSize: 10,
  },
  monoText: {
    fontFamily: 'monospace',
    fontWeight: '600',
    textAlign: 'center',
  },
  legendContainer: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#f9fafb',
    borderTopWidth: 1,
    borderTopColor: '#f3f4f6',
  },
  legendText: {
    fontSize: 10,
    color: '#9ca3af',
  },
});
