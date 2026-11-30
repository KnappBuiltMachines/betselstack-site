// app/signup/layout.js
// Gives this page its own title and description (it's a client component, so
// it can't export metadata itself). Without this, it inherited the site-wide
// defaults and Bing flagged it as a duplicate title / meta description.

export const metadata = {
  title: "Start Your 7-Day Free Trial",
  description:
    "Create a Betsel Stack account and start a 7-day free trial of browser-based pallet pattern software for packaging engineers. No card required to start.",
  alternates: { canonical: "/signup" },
  robots: { index: true, follow: true },
};

export default function Layout({ children }) {
  return children;
}
