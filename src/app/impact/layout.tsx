export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <div className="mx-auto max-w-5xl px-6 pb-10">
        <a href="/impact/export" className="btn text-sm">Download my report (CSV)</a>
      </div>
    </>
  );
}