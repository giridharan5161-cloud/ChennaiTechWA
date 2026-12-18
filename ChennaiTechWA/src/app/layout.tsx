import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ChennaiTechWA — WhatsApp API Console",
  description: "Manage WhatsApp API instances, webhooks, chats, and queues with ChennaiTechWA.",
  icons: {
    icon: "/ChennaiTechLogo.jpeg",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
