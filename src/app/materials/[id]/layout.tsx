import ShareButtons from "@/components/ShareButtons";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <ShareButtons />
    </>
  );
}