// Re-created on every navigation, which gives each page a soft fade-in.
export default function Template({ children }) {
  return <div className="page-in">{children}</div>;
}
