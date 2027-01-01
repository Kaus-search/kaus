import { SmoothScroll } from "@/components/smooth-scroll";
import { Shell } from "@/components/shell";

export default function BookLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SmoothScroll />
      <Shell>{children}</Shell>
    </>
  );
}
