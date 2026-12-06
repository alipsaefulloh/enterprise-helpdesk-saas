import type { Metadata } from "next";
import { Poppins } from "next/font/google";
import "@fortawesome/fontawesome-free/css/all.min.css";
import "./globals.css";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Enterprise Helpdesk SaaS — Dashboard",
  description: "B2B Incident & Support Ticketing System powered by Next.js, PostgreSQL, and Redis",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${poppins.className} antialiased selection:bg-[#7C3AED] selection:text-white`}>
        {children}
      </body>
    </html>
  );
}