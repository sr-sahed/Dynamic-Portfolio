import { useEffect, useState } from "react";
import { Mail, Trash2, CheckCircle2, Loader2, Clock, Inbox, MailCheck, Reply } from "lucide-react";
import { DeleteConfirmModal } from "../../../components/admin/DeleteConfirmModal";

interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject?: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

export function MessagesTab() {
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedMessage, setSelectedMessage] = useState<ContactMessage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ContactMessage | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchMessages = async () => {
    try {
      const res = await fetch("/api/v1/admin/messages", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to load messages");
      const data = await res.json();
      setMessages(data);
      if (data.length > 0 && !selectedMessage) {
        setSelectedMessage(data[0]);
      }
      setLoading(false);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Error fetching inbox messages");
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMessages();
  }, []);

  const handleMarkAsRead = async (msg: ContactMessage) => {
    try {
      const res = await fetch(`/api/v1/admin/messages/${msg.id}/read`, {
        method: "PATCH",
        credentials: "include",
      });
      if (res.ok) {
        const updated = { ...msg, is_read: true };
        setMessages((prev) => prev.map((m) => (m.id === msg.id ? updated : m)));
        if (selectedMessage?.id === msg.id) {
          setSelectedMessage(updated);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/v1/admin/messages/${deleteTarget.id}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to delete");
      setMessages((prev) => prev.filter((m) => m.id !== deleteTarget.id));
      if (selectedMessage?.id === deleteTarget.id) {
        setSelectedMessage(null);
      }
      setDeleteTarget(null);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Delete failed");
    } finally {
      setDeleting(false);
    }
  };

  const handleSelect = (msg: ContactMessage) => {
    setSelectedMessage(msg);
    if (!msg.is_read) {
      handleMarkAsRead(msg);
    }
  };

  const unreadCount = messages.filter((m) => !m.is_read).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-5 border-b border-gray-800">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
            <Inbox className="w-5 h-5 text-blue-400" />
            <span>Studio Inbox & Inquiries</span>
            {unreadCount > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-blue-500 text-white text-[11px] font-bold">
                {unreadCount} new
              </span>
            )}
          </h2>
          <p className="text-xs text-gray-400 mt-1">
            All messages submitted through your public portfolio "Get in Touch" form are captured here instantly
          </p>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-rose-950/40 border border-rose-800 text-rose-300 text-xs">
          {error}
        </div>
      )}

      {loading ? (
        <div className="p-12 text-center text-gray-500 flex justify-center items-center">
          <Loader2 className="w-6 h-6 animate-spin text-blue-500 mr-2" />
          <span>Accessing inquiries...</span>
        </div>
      ) : messages.length === 0 ? (
        <div className="p-16 text-center rounded-2xl bg-gray-900/30 border border-gray-800/80">
          <Mail className="w-10 h-10 text-gray-600 mx-auto mb-3" />
          <h3 className="text-sm font-semibold text-white">Your inbox is clean</h3>
          <p className="text-xs text-gray-400 mt-1 max-w-sm mx-auto">
            When visitors, recruiters, or engineering partners send inquiries through your portfolio contact form, they will arrive here directly.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-[500px]">
          {/* Messages list */}
          <div className="lg:col-span-5 space-y-2 max-h-[600px] overflow-y-auto pr-1">
            {messages.map((msg) => {
              const isSelected = selectedMessage?.id === msg.id;
              return (
                <div
                  key={msg.id}
                  onClick={() => handleSelect(msg)}
                  className={`p-4 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? "bg-blue-950/30 border-blue-600/60 shadow-lg shadow-blue-900/10"
                      : msg.is_read
                      ? "bg-gray-900/30 border-gray-800/80 hover:border-gray-700"
                      : "bg-blue-950/20 border-blue-900/40 hover:border-blue-800"
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-semibold text-white text-xs truncate max-w-[180px]">
                      {msg.name}
                    </span>
                    <span className="text-[10px] text-gray-500 font-mono">
                      {new Date(msg.created_at).toLocaleDateString()}
                    </span>
                  </div>

                  <p className="text-xs text-blue-400 font-medium truncate mb-1">
                    {msg.subject || "(No Subject)"}
                  </p>

                  <p className="text-xs text-gray-400 line-clamp-2 leading-relaxed">
                    {msg.message}
                  </p>

                  <div className="flex items-center justify-between mt-2 pt-2 border-t border-gray-800/60 text-[10px] text-gray-500">
                    <span className="font-mono truncate max-w-[150px]">{msg.email}</span>
                    {!msg.is_read && (
                      <span className="px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-400 font-medium">
                        Unread
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Message Reader */}
          <div className="lg:col-span-7 bg-gray-900/40 border border-gray-800 rounded-2xl p-6 flex flex-col justify-between">
            {selectedMessage ? (
              <div className="space-y-5">
                <div className="flex items-start justify-between gap-4 pb-4 border-b border-gray-800">
                  <div>
                    <h3 className="text-lg font-bold text-white">
                      {selectedMessage.subject || "No Subject"}
                    </h3>
                    <div className="flex items-center space-x-2 text-xs text-gray-400 mt-1">
                      <span className="text-white font-medium">{selectedMessage.name}</span>
                      <span>&lt;{selectedMessage.email}&gt;</span>
                    </div>
                    <div className="flex items-center space-x-2 text-[11px] text-gray-500 font-mono mt-1">
                      <Clock className="w-3 h-3" />
                      <span>{new Date(selectedMessage.created_at).toLocaleString()}</span>
                    </div>
                  </div>

                  <div className="flex items-center space-x-2 shrink-0">
                    <a
                      href={`mailto:${selectedMessage.email}?subject=Re: ${encodeURIComponent(
                        selectedMessage.subject || "Your inquiry"
                      )}`}
                      className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium"
                    >
                      <Reply className="w-3.5 h-3.5" />
                      <span>Reply</span>
                    </a>
                    <button
                      onClick={() => setDeleteTarget(selectedMessage)}
                      className="p-1.5 rounded-lg text-gray-400 hover:text-rose-400 hover:bg-rose-950/20"
                      title="Delete inquiry"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-gray-950/60 border border-gray-800 text-xs text-gray-200 whitespace-pre-wrap leading-relaxed font-sans min-h-[220px]">
                  {selectedMessage.message}
                </div>
              </div>
            ) : (
              <div className="p-12 text-center text-gray-500 flex flex-col items-center justify-center my-auto">
                <MailCheck className="w-8 h-8 text-gray-600 mb-2" />
                <p className="text-xs">Select a message from the list to read details</p>
              </div>
            )}

            <div className="pt-4 border-t border-gray-800/80 text-[11px] text-gray-500 flex items-center justify-between">
              <span>All inbound communications securely stored with sender audit trail</span>
              {selectedMessage && (
                <span className="font-mono text-emerald-400 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" /> Verified Entry
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      <DeleteConfirmModal
        isOpen={!!deleteTarget}
        title="Delete Message"
        message="Are you sure you want to permanently delete this inbound message from your studio inbox? This cannot be undone."
        itemName={deleteTarget ? `${deleteTarget.name} - ${deleteTarget.subject || "No Subject"}` : undefined}
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
