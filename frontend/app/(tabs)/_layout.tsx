import React from "react";
import { Tabs } from "expo-router";
import { CurvedTabBar } from "../../src/components/navigation/CurvedTabBar";
import { useLocale } from "../../src/context/LocaleContext";

export default function TabsLayout() {
  const { t } = useLocale();

  return (
    <Tabs
      tabBar={(props) => <CurvedTabBar {...props} />}
      screenOptions={{
        headerShown: false,
      }}
    >
      <Tabs.Screen name="index" options={{ title: t.tabs.home }} />
      <Tabs.Screen name="courses" options={{ title: t.tabs.courses }} />
      <Tabs.Screen name="ai" options={{ title: t.tabs.ai }} />
      <Tabs.Screen name="community" options={{ title: t.tabs.campus }} />
      <Tabs.Screen name="more" options={{ title: t.tabs.profile }} />
    </Tabs>
  );
}
