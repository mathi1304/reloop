import { PageSkeleton, RowSkeleton } from "@/components/Skeleton";

export default function Loading() {
  return <PageSkeleton><RowSkeleton count={4} /></PageSkeleton>;
}