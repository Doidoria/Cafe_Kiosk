import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import FeedbackLayer from "../components/ui/FeedbackLayer";

const pretendard = localFont({
  src: "../node_modules/pretendard/dist/web/variable/woff2/PretendardVariable.woff2",
  variable: "--font-pretendard",
  weight: "45 920",
  display: "swap",
});

export const metadata: Metadata = {
  title: "로컬커피 키오스크",
  description: "Next.js + Firebase 카페 키오스크 & 관리자 시스템",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko" className={`${pretendard.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-sans">
        {children}
        <FeedbackLayer />
      </body>
    </html>
  );
}
