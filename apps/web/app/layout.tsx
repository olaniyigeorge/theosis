import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Theosis — Find your story in Scripture",
  description:
    "Explore people, seasons and family connections in Genesis through the stories they lived.",
  authors: [{ name: "Abeleje Olaniyi George" }],
  manifest: "/manifest.json",
  icons: { icon: "/theosis.svg" },
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
