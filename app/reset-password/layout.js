// app/reset-password/layout.js
// Gives this page its own title and description (it's a client component, so
// it can't export metadata itself). Without this, it inherited the site-wide
// defaults and Bing flagged it as a duplicate title / meta description.

export const metadata = {
  title: "Reset Password",
  description:
    "Choose a new password for your Betsel Stack account.",
  alternates: { canonical: "/reset-password" },
  robots: { index: false, follow: true },
};

export default function Layout({ children }) {
  return children;
}
