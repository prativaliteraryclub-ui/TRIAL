import { useEffect, useState } from 'react';
import { AtSign, Send, Inbox, Check, X, Trash2, FolderOpen } from 'lucide-react';
import type {
  SharedSpreadsheet,
  UserProfile,
  UsernameEntry,
  Workbook,
  WorkbookProject,
} from '../types/sheetcraft';
import {
  claimUsername,
  deleteSharedRecord,
  loadSharedSpreadsheets,
  normalizeHandle,
  searchUsers,
  sendSharedSpreadsheet,
  updateSharedStatus,
} from '../lib/firebase';

interface SharedPageProps {
  user: UserProfile;
  projects: WorkbookProject[];
  onUsernameUpdated: (handle: string) => void;
  onAcceptAndSave: (share: SharedSpreadsheet) => Promise<void>;
  onOpenWorkbook: (wb: Workbook) => void;
  onToast: (tone: 'success' | 'error' | 'info', title: string, description?: string) => void;
}

export function SharedPage({
  user,
  projects,
  onUsernameUpdated,
  onAcceptAndSave,
  onOpenWorkbook,
  onToast,
}: SharedPageProps) {
  const [tab, setTab] = useState<'inbox' | 'sent'>('inbox');
  const [handleInput, setHandleInput] = useState(user.username || '');
  const [claiming, setClaiming] = useState(false);

  const [queryText, setQueryText] = useState('');
  const [matches, setMatches] = useState<UsernameEntry[]>([]);
  const [selectedUser, setSelectedUser] = useState<UsernameEntry | null>(null);
  const [selectedProjectId, setSelectedProjectId] = useState(projects[0]?.id || '');
  const [note, setNote] = useState('');
  const [sending, setSending] = useState(false);

  const [inbox, setInbox] = useState<SharedSpreadsheet[]>([]);
  const [sent, setSent] = useState<SharedSpreadsheet[]>([]);

  const refresh = async () => {
    const res = await loadSharedSpreadsheets(user.uid);
    setInbox(res.inbox);
    setSent(res.sent);
  };

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user.uid]);

  useEffect(() => {
    if (!queryText.trim()) {
      setMatches([]);
      return;
    }
    const t = window.setTimeout(() => {
      searchUsers(queryText, user.uid).then(setMatches);
    }, 200);
    return () => window.clearTimeout(t);
  }, [queryText, user.uid]);

  const handleClaim = async () => {
    setClaiming(true);
    try {
      const clean = await claimUsername(user.uid, user.displayName, handleInput, user.username);
      setHandleInput(clean);
      onUsernameUpdated(clean);
      onToast('success', 'Handle reserved', `People can now find you as @${clean}.`);
    } catch (err: unknown) {
      onToast('error', 'Could not claim handle', err instanceof Error ? err.message : 'Try another username.');
    } finally {
      setClaiming(false);
    }
  };

  const handleSend = async () => {
    const proj = projects.find((p) => p.id === selectedProjectId);
    if (!selectedUser || !proj) {
      onToast('error', 'Select recipient & workbook', 'Search a user and pick a saved project to send.');
      return;
    }
    setSending(true);
    try {
      await sendSharedSpreadsheet({
        fromUid: user.uid,
        fromName: user.displayName,
        fromUsername: user.username || '',
        toUid: selectedUser.uid,
        toName: selectedUser.displayName,
        toUsername: selectedUser.handle,
        title: proj.title,
        filename: proj.filename,
        category: proj.category,
        note: note.trim(),
        sheets: proj.sheets,
      });
      setNote('');
      setQueryText('');
      setSelectedUser(null);
      await refresh();
      setTab('sent');
      onToast('success', 'Spreadsheet sent', `Delivered to @${selectedUser.handle}.`);
    } catch (err: unknown) {
      onToast('error', 'Send failed', err instanceof Error ? err.message : 'Please verify your email first.');
    } finally {
      setSending(false);
    }
  };

  const list = tab === 'inbox' ? inbox : sent;

  return (
    <div className="max-w-[1160px] mx-auto px-4 sm:px-8 py-8 space-y-6">
      <div className="space-y-1">
        <h1 className="sc-type-title font-bold tracking-tight text-[var(--sc-text)]">Shared Spreadsheets</h1>
        <p className="sc-type-body text-[var(--sc-text-muted)]">
          Claim your unique @username and send Excel workbooks directly by name or handle.
        </p>
      </div>

      {/* Username Claim + Send Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 rounded-2xl border border-[var(--sc-border)] bg-[var(--sc-surface)] p-6 space-y-4">
          <div className="space-y-1">
            <h2 className="sc-type-body font-semibold text-[var(--sc-text)]">Your unique @username</h2>
            <p className="sc-type-caption text-[var(--sc-text-muted)]">
              Share this handle so colleagues can find you without exposing your email address.
            </p>
          </div>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <AtSign className="w-4 h-4 text-[var(--sc-text-subtle)] absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={handleInput}
                onChange={(e) => setHandleInput(normalizeHandle(e.target.value))}
                placeholder="mannu245"
                className="w-full h-10 pl-10 pr-4 rounded-xl border border-[var(--sc-border-strong)] bg-[var(--sc-bg)] sc-type-body font-sans text-[var(--sc-text)] focus:outline-none focus:border-[#302A27] dark:focus:border-[#B77958]"
              />
            </div>
            <button
              type="button"
              disabled={claiming}
              onClick={handleClaim}
              className="h-10 px-4 rounded-full bg-[var(--sc-primary)] text-[var(--sc-primary-ink)] sc-type-caption font-semibold hover:opacity-90 cursor-pointer shrink-0"
            >
              {claiming ? 'Saving...' : user.username ? 'Update' : 'Claim'}
            </button>
          </div>
        </div>

        <div className="lg:col-span-7 rounded-2xl border border-[var(--sc-border)] bg-[var(--sc-surface)] p-6 space-y-4">
          <h2 className="sc-type-body font-semibold text-[var(--sc-text)]">Send a saved workbook</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 relative">
            <div className="relative">
              <input
                type="text"
                value={queryText}
                onChange={(e) => {
                  setQueryText(e.target.value);
                  setSelectedUser(null);
                }}
                placeholder="Search first name or @username"
                className="w-full h-10 px-4 rounded-xl border border-[var(--sc-border-strong)] bg-[var(--sc-bg)] sc-type-body font-sans text-[var(--sc-text)] focus:outline-none focus:border-[#302A27] dark:focus:border-[#B77958]"
              />
              {matches.length > 0 && !selectedUser && (
                <ul className="absolute left-0 right-0 top-12 z-20 rounded-xl border border-[var(--sc-border)] bg-[var(--sc-surface)] shadow-sm divide-y divide-[var(--sc-border)] max-h-48 overflow-y-auto">
                  {matches.map((m) => (
                    <li key={m.handle}>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedUser(m);
                          setQueryText(`${m.displayName} (@${m.handle})`);
                        }}
                        className="w-full px-4 py-2 text-left sc-type-caption hover:bg-[var(--sc-bg-subtle)] cursor-pointer"
                      >
                        <span className="font-semibold text-[var(--sc-text)]">{m.displayName}</span>{' '}
                        <span className="text-[var(--sc-text-muted)]">@{m.handle}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <select
              value={selectedProjectId}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              className="h-10 px-4 rounded-xl border border-[var(--sc-border-strong)] bg-[var(--sc-bg)] sc-type-body font-sans text-[var(--sc-text)]"
            >
              <option value="">Choose saved workbook...</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Optional note..."
              className="flex-1 h-10 px-4 rounded-xl border border-[var(--sc-border-strong)] bg-[var(--sc-bg)] sc-type-body font-sans text-[var(--sc-text)]"
            />
            <button
              type="button"
              disabled={sending || !selectedUser || !selectedProjectId}
              onClick={handleSend}
              className="h-10 px-6 rounded-full bg-[var(--sc-primary)] text-[var(--sc-primary-ink)] sc-type-caption font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-45 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              {sending ? 'Sending...' : 'Send Sheet'}
            </button>
          </div>
        </div>
      </div>

      {/* Inbox / Sent Tabs */}
      <div className="space-y-4">
        <div className="inline-flex items-center p-1 rounded-full border border-[var(--sc-border)] bg-[var(--sc-bg-subtle)]">
          <button
            type="button"
            onClick={() => setTab('inbox')}
            className={`h-8 px-4 rounded-full sc-type-caption font-semibold inline-flex items-center gap-2 cursor-pointer ${
              tab === 'inbox' ? 'bg-[var(--sc-surface)] text-[var(--sc-text)] shadow-sm' : 'text-[var(--sc-text-muted)]'
            }`}
          >
            <Inbox className="w-4 h-4" />
            Inbox ({inbox.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('sent')}
            className={`h-8 px-4 rounded-full sc-type-caption font-semibold inline-flex items-center gap-2 cursor-pointer ${
              tab === 'sent' ? 'bg-[var(--sc-surface)] text-[var(--sc-text)] shadow-sm' : 'text-[var(--sc-text-muted)]'
            }`}
          >
            <Send className="w-4 h-4" />
            Sent ({sent.length})
          </button>
        </div>

        {list.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--sc-border-strong)] py-12 text-center sc-type-body text-[var(--sc-text-muted)]">
            {tab === 'inbox' ? 'No spreadsheets received yet.' : 'You have not sent any spreadsheets yet.'}
          </div>
        ) : (
          <div className="space-y-4">
            {list.map((item) => (
              <div key={item.id} className="rounded-2xl border border-[var(--sc-border)] bg-[var(--sc-surface)] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="min-w-0 space-y-1">
                  <div className="sc-type-body font-semibold text-[var(--sc-text)] truncate">{item.title}</div>
                  <div className="sc-type-caption text-[var(--sc-text-muted)]">
                    {tab === 'inbox'
                      ? `From ${item.fromName} (@${item.fromUsername || 'user'})`
                      : `To ${item.toName} (@${item.toUsername || 'user'})`} | Status: {item.status}
                  </div>
                  {item.note && <p className="sc-type-caption text-[var(--sc-text)] mt-1 italic">"{item.note}"</p>}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      onOpenWorkbook({
                        title: item.title,
                        filename: item.filename,
                        category: item.category,
                        summary: item.note || 'Shared spreadsheet',
                        sheets: item.sheets,
                      })
                    }
                    className="h-8 px-4 rounded-full border border-[var(--sc-border)] sc-type-caption font-semibold text-[var(--sc-text)] hover:bg-[var(--sc-bg-subtle)] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <FolderOpen className="w-4 h-4" />
                    Open
                  </button>
                  {tab === 'inbox' && item.status === 'pending' && (
                    <>
                      <button
                        type="button"
                        onClick={async () => {
                          await onAcceptAndSave(item);
                          await updateSharedStatus(item.id, 'accepted');
                          refresh();
                        }}
                        className="h-8 px-4 rounded-full bg-emerald-600 text-white sc-type-caption font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Check className="w-4 h-4" />
                        Accept & Save
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await updateSharedStatus(item.id, 'declined');
                          refresh();
                        }}
                        className="h-8 px-4 rounded-full border border-[var(--sc-border)] sc-type-caption font-semibold text-[var(--sc-text-muted)] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                        Decline
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteSharedRecord(item.id);
                      refresh();
                      onToast('info', 'Removed shared item');
                    }}
                    aria-label="Delete shared record"
                    className="w-8 h-8 flex items-center justify-center rounded-lg text-[var(--sc-text-muted)] hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
