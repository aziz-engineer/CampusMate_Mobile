import React, { useEffect, useRef } from "react";
import {
  Animated,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import type { Tabs } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";
import {
  BookOpen,
  Bot,
  Home,
  MessageSquare,
  User,
} from "lucide-react-native";
import { useTheme } from "../../theme/ThemeContext";

const BAR_MARGIN = 16;
const BAR_HEIGHT = 68;
const NOTCH_RADIUS = 34;
const CIRCLE_SIZE = 54;
const CORNER_RADIUS = 22;

function buildNotchPath(width: number, height: number, centerX: number): string {
  const r = CORNER_RADIUS;
  const nr = NOTCH_RADIUS;
  const depth = 30;
  const left = Math.max(r + 4, centerX - nr - 14);
  const right = Math.min(width - r - 4, centerX + nr + 14);

  return [
    `M 0 ${r}`,
    `Q 0 0 ${r} 0`,
    `L ${left} 0`,
    `C ${left + 16} 0, ${centerX - nr + 4} ${depth}, ${centerX} ${depth}`,
    `C ${centerX + nr - 4} ${depth}, ${right - 16} 0, ${right} 0`,
    `L ${width - r} 0`,
    `Q ${width} 0 ${width} ${r}`,
    `L ${width} ${height - r}`,
    `Q ${width} ${height} ${width - r} ${height}`,
    `L ${r} ${height}`,
    `Q 0 ${height} 0 ${height - r}`,
    "Z",
  ].join(" ");
}

function renderTabIcon(routeName: string, color: string, size: number) {
  switch (routeName) {
    case "index":
      return <Home size={size} color={color} strokeWidth={2.2} />;
    case "courses":
      return <BookOpen size={size} color={color} strokeWidth={2.2} />;
    case "ai":
      return <Bot size={size} color={color} strokeWidth={2.2} />;
    case "community":
      return <MessageSquare size={size} color={color} strokeWidth={2.2} />;
    case "more":
      return <User size={size} color={color} strokeWidth={2.2} />;
    default:
      return <Home size={size} color={color} strokeWidth={2.2} />;
  }
}

type CurvedTabBarProps = Parameters<
  NonNullable<React.ComponentProps<typeof Tabs>["tabBar"]>
>[0];

export function CurvedTabBar({
  state,
  descriptors,
  emitter,
  navigateToTab,
}: CurvedTabBarProps) {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const { width: screenWidth } = useWindowDimensions();

  const barWidth = screenWidth - BAR_MARGIN * 2;
  const tabCount = state.routes.length;
  const tabWidth = barWidth / tabCount;
  const activeCenterX = tabWidth * state.index + tabWidth / 2;

  const animX = useRef(new Animated.Value(activeCenterX)).current;

  useEffect(() => {
    Animated.spring(animX, {
      toValue: activeCenterX,
      useNativeDriver: true,
      damping: 18,
      stiffness: 170,
    }).start();
  }, [activeCenterX, animX]);

  const activeRoute = state.routes[state.index];
  const pathData = buildNotchPath(barWidth, BAR_HEIGHT, activeCenterX);

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.outerWrapper,
        {
          paddingBottom: Math.max(insets.bottom, 12),
          backgroundColor: "transparent",
        },
      ]}
    >
      <View style={[styles.barContainer, { width: barWidth }]}>
        <Svg
          width={barWidth}
          height={BAR_HEIGHT}
          style={styles.svgShadow}
        >
          <Path
            d={pathData}
            fill={colors.bgSurface}
            stroke={colors.borderSubtle}
            strokeWidth={1}
          />
        </Svg>

        <Animated.View
          pointerEvents="none"
          style={[
            styles.floatingCircle,
            {
              backgroundColor: colors.bgSurface,
              borderColor: isDark ? colors.borderSubtle : "#EAEDF2",
              transform: [
                {
                  translateX: Animated.subtract(animX, CIRCLE_SIZE / 2),
                },
              ],
            },
          ]}
        >
          <View
            style={[
              styles.innerAccentBubble,
              { backgroundColor: colors.accentSoft },
            ]}
          >
            {renderTabIcon(activeRoute.name, colors.accentPrimary, 24)}
          </View>
        </Animated.View>

        <View style={styles.tabsRow}>
          {state.routes.map((route, index) => {
            const { options } = descriptors[route.key];
            const label =
              typeof options.title === "string" ? options.title : route.name;
            const isFocused = state.index === index;

            const onPress = () => {
              const event = emitter.emit({
                type: "tabPress",
                target: route.key,
                canPreventDefault: true,
              });
              if (!isFocused && !event.defaultPrevented) {
                navigateToTab(route.key);
              }
            };

            return (
              <Pressable
                key={route.key}
                onPress={onPress}
                style={[styles.tabItem, { width: tabWidth }]}
              >
                {isFocused ? (
                  <View style={styles.activeSpacer} />
                ) : (
                  renderTabIcon(route.name, colors.textMuted, 21)
                )}
                <Text
                  numberOfLines={1}
                  style={[
                    styles.label,
                    {
                      color: isFocused ? colors.textMain : colors.textMuted,
                      fontWeight: isFocused ? "700" : "500",
                    },
                  ]}
                >
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outerWrapper: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: "center",
  },
  barContainer: {
    height: BAR_HEIGHT,
    position: "relative",
    justifyContent: "center",
  },
  svgShadow: {
    position: "absolute",
    top: 0,
    left: 0,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
  },
  floatingCircle: {
    position: "absolute",
    top: -26,
    left: 0,
    width: CIRCLE_SIZE,
    height: CIRCLE_SIZE,
    borderRadius: CIRCLE_SIZE / 2,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 10,
  },
  innerAccentBubble: {
    width: CIRCLE_SIZE - 10,
    height: CIRCLE_SIZE - 10,
    borderRadius: (CIRCLE_SIZE - 10) / 2,
    alignItems: "center",
    justifyContent: "center",
  },
  tabsRow: {
    flexDirection: "row",
    height: BAR_HEIGHT,
    alignItems: "center",
  },
  tabItem: {
    height: BAR_HEIGHT,
    alignItems: "center",
    justifyContent: "flex-end",
    paddingBottom: 10,
    gap: 4,
  },
  activeSpacer: {
    height: 22,
  },
  label: {
    fontSize: 11,
  },
});
