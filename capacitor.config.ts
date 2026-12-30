import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "edu.kampus.platform",
  appName: "Kampüs Platformu",
  webDir: "mobile-www",
  server: {
    androidScheme: "http",
    cleartext: true,
  },
};

export default config;
