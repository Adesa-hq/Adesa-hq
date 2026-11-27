"use client";
import { usePathname } from "next/navigation";
// Keep the event journey focused and avoid recording recovery tokens in analytics.
export default function PageChrome({ campaignContent, children }) {
  const pathname = usePathname();
  return (pathname.startsWith("/play/") || pathname.startsWith("/vendors/")) ? (
    <div id="main-content">{campaignContent}</div>
  ) : (
    children
  );
}
