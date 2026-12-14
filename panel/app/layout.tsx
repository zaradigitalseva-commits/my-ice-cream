import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata={title:"MY ICE CREAM Private Panel",description:"Private admin and shopkeeper panel"};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="hi"><body>{children}</body></html>}
