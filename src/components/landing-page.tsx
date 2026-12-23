"use client";

import { useState } from "react";
import { Navbar } from "@/components/navbar";
import { Hero } from "@/components/hero";
import { ProductPreview } from "@/components/product-preview";
import { PrivacySection } from "@/components/privacy-section";
import { Footer } from "@/components/footer";
import { AnalyzeModal } from "@/components/analyze-modal";

export function LandingPage() {
  const [modalOpen, setModalOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar onAnalyzeClick={() => setModalOpen(true)} />
      <main className="flex-1">
        <Hero onAnalyzeClick={() => setModalOpen(true)} />
        <ProductPreview />
        <PrivacySection />
      </main>
      <Footer />
      <AnalyzeModal open={modalOpen} onClose={() => setModalOpen(false)} />
    </div>
  );
}
