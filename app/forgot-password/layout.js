// app/forgot-password/layout.js
// Gives this page its own title and description (it's a client component, so
// it can't export metadata itself). Without this, it inherited the site-wide
// defaults and Bing flagged it as a duplicate title / meta description.

export const metadata = {
  title: "Forgot Password",
  description:
    "Request a password reset link for your Betsel Stack account.",
  alternates: { canonical: "/forgot-password" },
  robots: { index: false, follow: true },
};

export default function Layout({ children }) {
  return children;
}
