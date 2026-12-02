import { BottomSheetScrollView, TouchableOpacity } from "@gorhom/bottom-sheet";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  AppState,
  Linking,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { ScrollView } from "react-native-gesture-handler";
import {
  DAYS,
  STATION_TIME_ZONE,
  isOnAir,
  showTime,
  showsForDay,
  stationClock,
} from "common/schedule/model";
import { useSchedule } from "common/schedule/useSchedule";

export type ScheduleColors = {
  background: string;
  surface: string;
  text: string;
  muted: string;
};

type Props = { active: boolean; colors: ScheduleColors; bottomInset: number };

// Receive the palette from the player, as the other sheet content does. This
// avoids creating a second Tamagui theme context inside the native sheet.
export function DJSchedule({ active, colors, bottomInset }: Props) {
  const { data, loading, error, refresh } = useSchedule(active);
  const [day, setDay] = useState(() => stationClock().day);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [now, setNow] = useState(() => new Date());
  const entries = showsForDay(data?.shows || [], day);

  useEffect(() => {
    if (!active) return;
    setNow(new Date());
    const timer = setInterval(() => setNow(new Date()), 30000);
    const listener = AppState.addEventListener("change", (state) => {
      if (state === "active") setNow(new Date());
    });
    return () => {
      clearInterval(timer);
      listener.remove();
    };
  }, [active]);

  const selectDay = (next: number) => {
    setDay(next);
    setExpandedId(null);
  };
  const updatedLabel = data?.updatedAt
    ? new Date(data.updatedAt).toLocaleString("en-US", {
        timeZone: STATION_TIME_ZONE,
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
      })
    : "";

  return (
    <BottomSheetScrollView
      style={styles.scroll}
      contentContainerStyle={[
        styles.content,
        { paddingBottom: bottomInset + 24 },
      ]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.heading}>
        <View style={styles.headingText}>
          <Text
            accessibilityRole="header"
            style={[styles.title, { color: colors.text }]}
          >
            This week on KJHK
          </Text>
          <Text style={[styles.secondary, { color: colors.muted }]}>
            All times Central · Tap a show for details
          </Text>
        </View>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Show today's DJ schedule"
          onPress={() => selectDay(stationClock().day)}
          style={styles.control}
        >
          <Text style={[styles.buttonText, { color: colors.text }]}>Today</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.days}
      >
        {DAYS.map((name, index) => (
          <TouchableOpacity
            key={name}
            accessibilityRole="button"
            accessibilityLabel={name}
            accessibilityState={{ selected: day === index }}
            onPress={() => selectDay(index)}
            style={[
              styles.day,
              { backgroundColor: day === index ? colors.text : colors.surface },
            ]}
          >
            <Text
              style={[
                styles.buttonText,
                { color: day === index ? colors.background : colors.text },
              ]}
            >
              {name.slice(0, 3)}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {data?.source === "demo" && (
        <Text
          style={[
            styles.notice,
            { color: colors.text, backgroundColor: colors.surface },
          ]}
        >
          Sample schedule — these are example shows, not current KJHK
          programming.
        </Text>
      )}
      {data?.source === "cache" && (
        <Text
          style={[
            styles.notice,
            { color: colors.text, backgroundColor: colors.surface },
          ]}
        >
          Showing the saved schedule from {updatedLabel} CT. It couldn’t
          refresh, so times may have changed.
        </Text>
      )}
      <Text
        accessibilityRole="header"
        style={[styles.dayTitle, { color: colors.text }]}
      >
        {DAYS[day]}
      </Text>
      {loading && !data && (
        <ActivityIndicator
          accessibilityLabel="Loading DJ schedule"
          color={colors.text}
          size="large"
        />
      )}
      {error && (
        <Text
          accessibilityRole="alert"
          style={[styles.description, { color: colors.text }]}
        >
          {error}
        </Text>
      )}
      {!loading && data && entries.length === 0 && (
        <Text style={[styles.description, { color: colors.muted }]}>
          {data.source === "unconfigured"
            ? "The in-app schedule isn’t available yet. Check the station website for programming."
            : `No shows listed for ${DAYS[day]}.`}
        </Text>
      )}
      {entries.map(({ show, continues }) => {
        const expanded = expandedId === show.id;
        const scheduledNow = data?.source === "live" && isOnAir(show, now);
        return (
          <TouchableOpacity
            key={show.id}
            accessibilityRole="button"
            accessibilityState={{ expanded }}
            accessibilityLabel={`${show.title}, hosted by ${show.dj}, ${showTime(show)}${continues ? `, continues from ${DAYS[show.day]}` : ""}${scheduledNow ? ", scheduled now" : ""}${expanded ? `. ${show.description || "No description has been added for this show yet."}` : ""}`}
            accessibilityHint={
              expanded ? "Hide show details" : "Read the show description"
            }
            onPress={() => setExpandedId(expanded ? null : show.id)}
            style={[
              styles.card,
              {
                backgroundColor: colors.surface,
                borderColor: scheduledNow ? colors.text : "transparent",
              },
            ]}
          >
            <Text style={[styles.secondary, { color: colors.muted }]}>
              {showTime(show)}
            </Text>
            {continues && (
              <Text style={[styles.secondary, { color: colors.muted }]}>
                Continues from {DAYS[show.day]}
              </Text>
            )}
            {scheduledNow && (
              <Text style={[styles.buttonText, { color: colors.text }]}>
                ● Scheduled now
              </Text>
            )}
            <View style={styles.showHeading}>
              <Text style={[styles.showTitle, { color: colors.text }]}>
                {show.title}
              </Text>
              <Text
                accessible={false}
                style={[styles.indicator, { color: colors.muted }]}
              >
                {expanded ? "−" : "+"}
              </Text>
            </View>
            <Text style={[styles.host, { color: colors.text }]}>
              Hosted by {show.dj}
            </Text>
            {expanded && (
              <Text style={[styles.description, { color: colors.text }]}>
                {show.description ||
                  "No description has been added for this show yet."}
              </Text>
            )}
          </TouchableOpacity>
        );
      })}
      {data?.source !== "demo" && data?.source !== "unconfigured" && (
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityState={{ disabled: loading }}
          disabled={loading}
          onPress={refresh}
          style={styles.control}
        >
          <Text style={[styles.buttonText, { color: colors.text }]}>
            {loading ? "Refreshing…" : error ? "Try again" : "Refresh schedule"}
          </Text>
        </TouchableOpacity>
      )}
      <TouchableOpacity
        accessibilityRole="link"
        onPress={() => {
          void Linking.openURL("https://kjhk.org/web/program-schedule/").catch(
            () => undefined,
          );
        }}
        style={styles.control}
      >
        <Text style={[styles.secondary, { color: colors.muted }]}>
          View schedule on kjhk.org ↗
        </Text>
      </TouchableOpacity>
    </BottomSheetScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { paddingHorizontal: 16, paddingTop: 16, gap: 14 },
  heading: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flexWrap: "wrap",
  },
  headingText: { flex: 1, minWidth: 180, gap: 5 },
  title: { fontSize: 22, fontWeight: "700" },
  secondary: { fontSize: 13, lineHeight: 19 },
  buttonText: { fontSize: 14, fontWeight: "600" },
  control: {
    minWidth: 48,
    minHeight: 48,
    padding: 8,
    justifyContent: "center",
  },
  days: { gap: 8, paddingVertical: 4 },
  day: {
    minHeight: 48,
    minWidth: 54,
    paddingHorizontal: 12,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  dayTitle: { fontSize: 18, fontWeight: "700" },
  notice: { padding: 12, borderRadius: 12, fontSize: 13, lineHeight: 19 },
  card: { padding: 16, borderRadius: 16, gap: 6, borderWidth: 1 },
  showHeading: { flexDirection: "row", alignItems: "center", gap: 12 },
  showTitle: { flex: 1, fontSize: 20, fontWeight: "700" },
  indicator: { fontSize: 24 },
  host: { fontSize: 15, lineHeight: 22 },
  description: { fontSize: 15, lineHeight: 23, marginTop: 4 },
});
