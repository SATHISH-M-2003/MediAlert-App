import { Tabs } from "expo-router";
import Ionicons from "react-native-vector-icons/Ionicons";

export default function AdminTabsLayout() {
  return (
    <Tabs
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: "#1e88e5",
        tabBarInactiveTintColor: "#888",
        tabBarIcon: ({ focused, color, size }) => {
          let icon;

          switch (route.name) {
            case "adminhomepage":
              icon = focused ? "home" : "home-outline";
              break;
            case "patients":
              icon = focused ? "people" : "people-outline";
              break;
            case "prescriptions":
              icon = focused
                ? "document-text"
                : "document-text-outline";
              break;
            case "profile":
              icon = focused ? "person" : "person-outline";
              break;
          }

          return <Ionicons name={icon} size={size} color={color} />;
        },
      })}
    >
      <Tabs.Screen name="adminhomepage" options={{ title: "Home" }} />
      <Tabs.Screen name="patients" options={{ title: "Patients" }} />
      <Tabs.Screen name="prescriptions" options={{ title: "Prescriptions" }} />
      <Tabs.Screen name="profile" options={{ title: "Profile" }} />
    </Tabs>
  );
}
