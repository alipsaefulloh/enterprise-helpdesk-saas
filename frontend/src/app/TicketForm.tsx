"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function TicketForm({ onSuccessClose }: { onSuccessClose?: () => void }) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setSuccess(false);

    try {
      const res = await fetch("http://localhost:4000/api/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, description }),
      });

      const result = await res.json();
      if (!res.ok) throw new Error(result.message || "Failed to submit ticket");

      setTitle("");
      setDescription("");
      setSuccess(true);
      router.refresh();

      setTimeout(() => {
        setSuccess(false);
        if (onSuccessClose) onSuccessClose();
      }, 900);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "An unexpected error occurred");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="neu-inset rounded-2xl px-4 py-3 text-xs font-medium text-rose-600 flex items-center gap-2.5">
          <i className="fa-solid fa-circle-exclamation text-sm" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="neu-inset rounded-2xl px-4 py-3 text-xs font-medium text-emerald-600 flex items-center gap-2.5">
          <i className="fa-solid fa-circle-check text-sm" />
          <span>Ticket saved to PostgreSQL & queued in Redis!</span>
        </div>
      )}

      <div className="space-y-1.5">
        <label className="text-xs font-medium text-[#76758C] pl-1">Issue Title</label>
        <div className="neu-inset rounded-2xl flex items-center px-4 py-3 gap-3">
          <i className="fa-solid fa-pen-to-square text-[#7C3AED] text-sm" />
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Production database latency spike..."
            className="w-full bg-transparent text-xs sm:text-sm text-[#1E1E2D] placeholder:text-[#9A99B0] focus:outline-none"
            required
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-medium text-[#76758C] pl-1">Technical Details</label>
        <div className="neu-inset rounded-2xl flex items-start px-4 py-3 gap-3">
          <i className="fa-solid fa-align-left text-[#7C3AED] text-sm mt-1" />
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe steps to reproduce, environment, or affected service..."
            rows={3}
            className="w-full bg-transparent text-xs sm:text-sm text-[#1E1E2D] placeholder:text-[#9A99B0] focus:outline-none resize-none"
          />
        </div>
      </div>

      <div className="space-y-1.5 pt-1">
        <div className="flex justify-between text-[11px] font-medium text-[#76758C] px-1">
          <span>Redis Queue Worker SLA</span>
          <span className="text-[#7C3AED] font-semibold">Active (Async)</span>
        </div>
        <div className="neu-inset h-2.5 w-full rounded-full p-0.5">
          <div className="h-full w-[92%] rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#6D28D9]" />
        </div>
      </div>

      <button
        type="submit"
        disabled={loading}
        className="neu-btn-purple w-full text-white text-xs sm:text-sm font-semibold py-3.5 rounded-2xl flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
      >
        <i className={`fa-solid ${loading ? "fa-spinner fa-spin" : "fa-paper-plane"}`} />
        <span>{loading ? "Dispatching..." : "Submit Ticket"}</span>
      </button>
    </form>
  );
}