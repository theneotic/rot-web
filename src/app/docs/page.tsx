import type { Metadata } from "next";
import { RotDocs } from "@/components/RotDocs";

export const metadata: Metadata = {
  title: "Rot v1.4.0 — Standard Library Docs",
  description:
    "Reference for all 11 Rot stdlib groups (80 callable builtins) and 4 official std/ modules.",
};

export default function DocsPage() {
  return <RotDocs />;
}
