"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Coffee, Heart, ShieldCheck, Sparkles, X, Check } from "lucide-react";
import { useVaultStore } from "@/store/useVaultStore";

export function SupportModal() {
  const open = useVaultStore((s) => s.supportOpen);
  const setOpen = useVaultStore((s) => s.setSupportOpen);
  const [selectedTier, setSelectedTier] = useState<number>(5);
  const [thanked, setThanked] = useState(false);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1117]/50 p-4 backdrop-blur-sm"
          onClick={() => setOpen(false)}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="zv-card relative w-full max-w-md overflow-hidden rounded-2xl p-6"
          >
            <button
              onClick={() => setOpen(false)}
              aria-label="Close modal"
              className="zv-btn-ghost absolute right-3 top-3 h-9 w-9 p-0"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl border border-amber-500/20 bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <Coffee className="h-5 w-5" />
            </div>

            <h3 className="text-[18px] font-semibold tracking-tight text-[#111827] dark:text-[#F3F4F6]">
              Support Zenvault
            </h3>
            <p className="mt-1.5 text-[14px] leading-[22px] text-[#6B7280] dark:text-[#A1A1AA]">
              Zenvault has zero trackers, zero ads, and never uploads your files. If it saves you time, consider supporting ongoing offline WASM development.
            </p>

            <div className="mt-5 grid grid-cols-3 gap-2.5">
              {[
                { amount: 3, label: "Espresso" },
                { amount: 5, label: "Flat White" },
                { amount: 15, label: "Patron" },
              ].map((tier) => (
                <button
                  key={tier.amount}
                  onClick={() => {
                    setSelectedTier(tier.amount);
                    setThanked(false);
                  }}
                  className={`flex flex-col items-center rounded-[10px] border px-3 py-3 text-center transition duration-150 ${
                    selectedTier === tier.amount
                      ? "border-[#6366F1] bg-[#EEF2FF] text-[#6366F1] dark:border-[#818CF8] dark:bg-[#1E1B4B] dark:text-[#818CF8]"
                      : "border-[#E5E7EB] hover:bg-[#F3F4F6] dark:border-[#2E3340] dark:hover:bg-[#22252F]"
                  }`}
                >
                  <span className="text-base font-semibold">${tier.amount}</span>
                  <span className="text-[12px] text-[#6B7280] dark:text-[#A1A1AA]">
                    {tier.label}
                  </span>
                </button>
              ))}
            </div>

            <div className="mt-5 flex items-center gap-2 rounded-xl bg-[#ECFDF5] px-3.5 py-2.5 text-[13px] text-[#059669] dark:bg-[#10B981]/15 dark:text-[#34D399]">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#10B981]" />
              <span>100% open & privacy-preserving — no account required.</span>
            </div>

            <div className="mt-5 flex gap-2.5">
              <button
                onClick={() => setThanked(true)}
                className="zv-btn-primary flex-1"
              >
                {thanked ? (
                  <>
                    <Check className="h-4 w-4" />
                    Thank you!
                  </>
                ) : (
                  <>
                    <Heart className="h-4 w-4" />
                    Buy a ${selectedTier} Coffee
                  </>
                )}
              </button>
              <button
                onClick={() => setOpen(false)}
                className="zv-btn-secondary"
              >
                Later
              </button>
            </div>
            {thanked && (
              <p className="mt-3 flex items-center justify-center gap-1 text-center text-[13px] text-[#6366F1] dark:text-[#818CF8]">
                <Sparkles className="h-3.5 w-3.5" />
                Thank you for keeping Zenvault fast, local, and ad-free.
              </p>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
