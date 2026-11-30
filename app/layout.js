import "./globals.css";
export const metadata = { title: "Circular Publishing System", description: "Multilingual government circulars with human-verified translations" };
export default function RootLayout({ children }) {
  return <html lang="en"><body>{children}</body></html>;
}
