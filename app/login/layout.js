// app/login/layout.js
// Gives this page its own title and description (it's a client component, so
// it can't export metadata itself). Without this, it inherited the site-wide
// defaults and Bing flagged it as a duplicate title / meta description.

export const metadata = {
  title: "Log In",
  description:
    "Log in to your Betsel Stack account to open the pallet pattern creator, your saved patterns, reports and qualification plans.",
  alternates: { canonical: "/login" },
  robots: { index: false, follow: true },
};

export default function Layout({ children }) {
  return children;
}
