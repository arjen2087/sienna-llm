"use client";

import { useState, useTransition, useRef } from "react";
import { useRouter } from "next/navigation";
import { generateKey, revokeKey } from "./actions";
import {
  Copy,
  Check,
  Eye,
  EyeOff,
  Key,
  Plus,
  Shield,
  Trash2,
  X,
  Loader2,
} from "lucide-react";

// ─── Types ───────────────────────────────────────────────────────────────────

type VirtualKey = {
  id: string;
  name: string;
  project_tag: string;
  key_prefix: string;
  revoked_at: string | null;
  created_at: string;
};

// ─── Copy Button ─────────────────────────────────────────────────────────────

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }}
      className="rounded p-1 text-[#8A7E73] transition-colors hover:text-[#1C1615]"
      title="Copy to clipboard"
    >
      {copied ? (
        <Check className="h-3.5 w-3.5 text-[#7A8B7B]" />
      ) : (
        <Copy className="h-3.5 w-3.5" />
      )}
    </button>
  );
}

// ─── Status Badge ─────────────────────────────────────────────────────────────

function StatusBadge({ revoked }: { revoked: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${
        revoked
          ? "bg-[#FEF2F2] text-[#C34F4F]"
          : "bg-[#F0F4F0] text-[#7A8B7B]"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          revoked ? "bg-[#C34F4F]" : "bg-[#7A8B7B]"
        }`}
      />
      {revoked ? "Revoked" : "Active"}
    </span>
  );
}

// ─── Generate Key Modal ────────────────────────────────────────────────────────

function GenerateModal({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (fullKey: string, newRow: VirtualKey) => void;
}) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const formData = new FormData(formRef.current!);
    setError(null);
    startTransition(async () => {
      const result = await generateKey(formData);
      if ("error" in result && result.error) {
        setError(result.error);
      } else if ("fullKey" in result && result.fullKey && "newRow" in result && result.newRow) {
        onCreated(result.fullKey, result.newRow as VirtualKey);
      }
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-xl border border-[#E5E0D8] bg-white p-6 shadow-xl">
        <div className="mb-5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Key className="h-5 w-5 text-[#C36B4F]" />
            <h2 className="text-base font-semibold text-[#1C1615]">
              Generate Virtual Key
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-[#8A7E73] transition-colors hover:text-[#1C1615]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form ref={formRef} onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="key-name"
              className="mb-1.5 block text-sm font-medium text-[#1C1615]"
            >
              Key Name
            </label>
            <input
              id="key-name"
              name="name"
              type="text"
              required
              placeholder="e.g. Marcus Chen / GPT Production"
              className="w-full rounded-lg border border-[#E5E0D8] bg-[#FDFBF7] px-3 py-2.5 text-sm text-[#1C1615] placeholder:text-[#8A7E73] outline-none focus:border-[#C36B4F] focus:ring-1 focus:ring-[#C36B4F]"
            />
          </div>

          <div>
            <label
              htmlFor="project-tag"
              className="mb-1.5 block text-sm font-medium text-[#1C1615]"
            >
              Project Tag
            </label>
            <input
              id="project-tag"
              name="project_tag"
              type="text"
              required
              placeholder="e.g. atlas-ecommerce"
              className="w-full rounded-lg border border-[#E5E0D8] bg-[#FDFBF7] px-3 py-2.5 text-sm text-[#1C1615] placeholder:text-[#8A7E73] outline-none focus:border-[#C36B4F] focus:ring-1 focus:ring-[#C36B4F]"
            />
            <p className="mt-1 text-xs text-[#8A7E73]">
              Used to group API calls for billing and budgets.
            </p>
          </div>

          {error && (
            <p className="rounded-lg bg-[#FEF2F2] px-3 py-2 text-xs text-[#C34F4F]">
              {error}
            </p>
          )}

          <div className="flex gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-lg border border-[#E5E0D8] py-2.5 text-sm font-medium text-[#1C1615] transition-colors hover:bg-[#F5F2EB]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#C36B4F] py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#A8573D] disabled:opacity-70"
            >
              {isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Key className="h-4 w-4" />
                  Generate Key
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── New Key Reveal Modal ─────────────────────────────────────────────────────

function RevealModal({
  fullKey,
  onClose,
}: {
  fullKey: string;
  onClose: () => void;
}) {
  const [visible, setVisible] = useState(false);
  const [copied, setCopied] = useState(false);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-xl border border-[#E5E0D8] bg-white p-6 shadow-xl">
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#F0F4F0]">
          <Shield className="h-6 w-6 text-[#7A8B7B]" />
        </div>
        <h2 className="text-base font-semibold text-[#1C1615]">
          Your key has been created
        </h2>
        <p className="mt-1 text-sm text-[#8A7E73]">
          Copy it now. For security, this key will never be shown again.
        </p>

        <div className="mt-4 flex items-center gap-2 rounded-lg border border-[#E5E0D8] bg-[#FDFBF7] px-3 py-2.5">
          <code className="flex-1 break-all font-mono text-sm text-[#1C1615]">
            {visible ? fullKey : fullKey.slice(0, 14) + "•".repeat(32)}
          </code>
          <button
            type="button"
            onClick={() => setVisible(!visible)}
            className="rounded p-1 text-[#8A7E73] transition-colors hover:text-[#1C1615]"
          >
            {visible ? (
              <EyeOff className="h-4 w-4" />
            ) : (
              <Eye className="h-4 w-4" />
            )}
          </button>
          <button
            type="button"
            onClick={async () => {
              await navigator.clipboard.writeText(fullKey);
              setCopied(true);
            }}
            className="rounded p-1 text-[#8A7E73] transition-colors hover:text-[#1C1615]"
          >
            {copied ? (
              <Check className="h-4 w-4 text-[#7A8B7B]" />
            ) : (
              <Copy className="h-4 w-4" />
            )}
          </button>
        </div>

        <div className="mt-4 rounded-lg bg-[#FFF9F0] px-3 py-2.5 text-xs text-[#8A7E73]">
          ⚠️ Store this key in your secrets manager. Sienna stores only a hash
          and can never recover the original value.
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-4 w-full rounded-lg bg-[#C36B4F] py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#A8573D]"
        >
          I&apos;ve saved my key, close
        </button>
      </div>
    </div>
  );
}

// ─── Revoke Confirmation Modal ────────────────────────────────────────────────

function RevokeConfirmModal({
  keyName,
  onConfirm,
  onCancel,
  isPending,
}: {
  keyName: string;
  onConfirm: () => void;
  onCancel: () => void;
  isPending: boolean;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm">
      <div className="w-full max-w-sm rounded-xl border border-[#E5E0D8] bg-white p-6 shadow-xl">
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#FEF2F2]">
          <Trash2 className="h-6 w-6 text-[#C34F4F]" />
        </div>
        <h2 className="text-base font-semibold text-[#1C1615]">Revoke Key</h2>
        <p className="mt-1.5 text-sm text-[#8A7E73]">
          Are you sure you want to revoke{" "}
          <span className="font-medium text-[#1C1615]">{keyName}</span>? Any
          services using this key will immediately lose access. This action
          cannot be undone.
        </p>
        <div className="mt-5 flex gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={isPending}
            className="flex-1 rounded-lg border border-[#E5E0D8] py-2.5 text-sm font-medium text-[#1C1615] transition-colors hover:bg-[#F5F2EB] disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isPending}
            className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#C34F4F] py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#a83e3e] disabled:opacity-70"
          >
            {isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Revoking...
              </>
            ) : (
              <>
                <Trash2 className="h-4 w-4" />
                Yes, Revoke
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Keys Table ───────────────────────────────────────────────────────────────

function KeysTable({
  keys,
  onRevoke,
  revokingId,
}: {
  keys: VirtualKey[];
  onRevoke: (key: VirtualKey) => void;
  revokingId: string | null;
}) {
  return (
    <div className="overflow-hidden rounded-lg border border-[#E5E0D8] bg-white">
      <div className="border-b border-[#E5E0D8] px-5 py-3.5">
        <h2 className="text-sm font-semibold text-[#1C1615]">
          All Keys
          <span className="ml-2 rounded-full bg-[#F5F2EB] px-2 py-0.5 text-xs font-medium text-[#8A7E73]">
            {keys.length}
          </span>
        </h2>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[#E5E0D8] bg-[#FDFBF7]">
              {["Name", "Key Prefix", "Project Tag", "Status", "Created", "Actions"].map(
                (h) => (
                  <th
                    key={h}
                    className="px-5 py-3 text-left text-xs font-medium uppercase tracking-wider text-[#8A7E73]"
                  >
                    {h}
                  </th>
                )
              )}
            </tr>
          </thead>
          <tbody>
            {keys.map((key) => (
              <tr
                key={key.id}
                className={`border-b border-[#E5E0D8] transition-colors last:border-0 hover:bg-[#F5F2EB] ${
                  key.revoked_at ? "opacity-60" : ""
                }`}
              >
                <td className="px-5 py-3.5 font-medium text-[#1C1615]">
                  {key.name}
                </td>
                <td className="px-5 py-3.5">
                  <div className="flex items-center gap-1.5">
                    <code className="rounded bg-[#F5F2EB] px-2 py-0.5 font-mono text-xs text-[#1C1615]">
                      {key.key_prefix}••••••••••••••••••••••
                    </code>
                    <CopyButton text={key.key_prefix} />
                  </div>
                </td>
                <td className="px-5 py-3.5">
                  <span className="rounded-md bg-[#F5F2EB] px-2 py-0.5 text-xs font-medium text-[#8A7E73]">
                    {key.project_tag}
                  </span>
                </td>
                <td className="px-5 py-3.5">
                  <StatusBadge revoked={!!key.revoked_at} />
                </td>
                <td className="px-5 py-3.5 text-xs text-[#8A7E73]">
                  {new Date(key.created_at).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </td>
                <td className="px-5 py-3.5">
                  {!key.revoked_at && (
                    <button
                      type="button"
                      disabled={revokingId === key.id}
                      onClick={() => onRevoke(key)}
                      className="flex items-center gap-1.5 rounded-md border border-[#E5E0D8] px-2.5 py-1.5 text-xs font-medium text-[#C34F4F] transition-colors hover:border-[#C34F4F] hover:bg-[#FEF2F2] disabled:opacity-50"
                    >
                      {revokingId === key.id ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <Trash2 className="h-3 w-3" />
                      )}
                      Revoke
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─── Main Client Component ────────────────────────────────────────────────────

export default function KeyVaultClient({
  keys: initialKeys,
}: {
  keys: VirtualKey[];
}) {
  const router = useRouter();

  // ── Local state — drives optimistic updates ──
  const [keys, setKeys] = useState<VirtualKey[]>(initialKeys);
  const [showGenerate, setShowGenerate] = useState(false);
  const [newFullKey, setNewFullKey] = useState<string | null>(null);

  // Revoke confirmation state
  const [pendingRevoke, setPendingRevoke] = useState<VirtualKey | null>(null);
  const [isRevoking, startRevokeTransition] = useTransition();

  // ── Generate: optimistically prepend new row, then refresh RSC cache ──
  function handleCreated(fullKey: string, newRow: VirtualKey) {
    setKeys((prev) => [newRow, ...prev]);
    setShowGenerate(false);
    setNewFullKey(fullKey);
    // Refresh server component so the server cache stays in sync
    router.refresh();
  }

  // ── Revoke: show confirmation modal ──
  function handleRevokeRequest(key: VirtualKey) {
    setPendingRevoke(key);
  }

  // ── Revoke confirmed: optimistically mark row, then persist ──
  function handleRevokeConfirm() {
    if (!pendingRevoke) return;
    const id = pendingRevoke.id;
    const revokedAt = new Date().toISOString();

    // Optimistic update — mark row immediately
    setKeys((prev) =>
      prev.map((k) => (k.id === id ? { ...k, revoked_at: revokedAt } : k))
    );
    setPendingRevoke(null);

    startRevokeTransition(async () => {
      const result = await revokeKey(id);
      if (result && "error" in result && result.error) {
        // Roll back on server error
        setKeys((prev) =>
          prev.map((k) => (k.id === id ? { ...k, revoked_at: null } : k))
        );
      } else {
        router.refresh();
      }
    });
  }

  // ── Empty state ──
  if (keys.length === 0) {
    return (
      <>
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => setShowGenerate(true)}
            className="flex items-center gap-1.5 rounded-lg bg-[#C36B4F] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#A8573D]"
          >
            <Plus className="h-4 w-4" />
            Generate Key
          </button>
        </div>

        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-[#E5E0D8] bg-white py-20 text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#F5F2EB]">
            <Key className="h-7 w-7 text-[#C36B4F]" />
          </div>
          <h3 className="text-base font-semibold text-[#1C1615]">
            No virtual keys yet
          </h3>
          <p className="mt-2 max-w-sm text-sm text-[#8A7E73]">
            Generate your first key to start routing API calls through Sienna.
          </p>
          <button
            type="button"
            onClick={() => setShowGenerate(true)}
            className="mt-5 flex items-center gap-1.5 rounded-lg bg-[#C36B4F] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#A8573D]"
          >
            <Plus className="h-4 w-4" />
            Generate Key
          </button>
        </div>

        {showGenerate && (
          <GenerateModal
            onClose={() => setShowGenerate(false)}
            onCreated={handleCreated}
          />
        )}
        {newFullKey && (
          <RevealModal fullKey={newFullKey} onClose={() => setNewFullKey(null)} />
        )}
      </>
    );
  }

  return (
    <>
      {/* Generate button */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setShowGenerate(true)}
          className="flex items-center gap-1.5 rounded-lg bg-[#C36B4F] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#A8573D]"
        >
          <Plus className="h-4 w-4" />
          Generate Key
        </button>
      </div>

      {/* Keys Table */}
      <KeysTable
        keys={keys}
        onRevoke={handleRevokeRequest}
        revokingId={isRevoking && pendingRevoke ? pendingRevoke.id : null}
      />

      {/* Modals */}
      {showGenerate && (
        <GenerateModal
          onClose={() => setShowGenerate(false)}
          onCreated={handleCreated}
        />
      )}
      {newFullKey && (
        <RevealModal
          fullKey={newFullKey}
          onClose={() => setNewFullKey(null)}
        />
      )}
      {pendingRevoke && (
        <RevokeConfirmModal
          keyName={pendingRevoke.name}
          onConfirm={handleRevokeConfirm}
          onCancel={() => setPendingRevoke(null)}
          isPending={isRevoking}
        />
      )}
    </>
  );
}
