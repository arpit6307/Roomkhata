import { useEffect, useRef, useState } from 'react';
import { ChatIcon, CloseIcon, SendIcon } from './Icons.jsx';

export default function RoomChatDrawer({
  isOpen,
  onClose,
  messages = [],
  currentUid,
  roomName,
  canChat,
  onSendMessage,
  onOpenAuth,
}) {
  const [text, setText] = useState('');
  const endRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [isOpen, messages.length]);

  if (!isOpen) return null;

  const handleSend = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    await onSendMessage(text);
    setText('');
  };

  return (
    <>
      <div
        className="rk-drawer-backdrop"
        style={{ zIndex: 1075 }}
        onClick={onClose}
      />
      <aside
        className="rk-drawer p-0"
        style={{ zIndex: 1080, width: 'min(370px, 94vw)' }}
        aria-label="Room Group Chat"
      >
        {/* Header */}
        <div
          className="p-3 text-white d-flex justify-content-between align-items-center"
          style={{
            background: 'linear-gradient(135deg, #1B222C 0%, #B3141C 100%)',
            borderBottom: '2px solid var(--rk-gold)',
          }}
        >
          <div className="d-flex align-items-center gap-2">
            <ChatIcon size={20} />
            <div>
              <div className="fw-bold lh-1">{roomName || 'Room'} Group Chat</div>
              <small className="opacity-75" style={{ fontSize: '0.72rem' }}>
                Admin &amp; Roommates live discussion
              </small>
            </div>
          </div>
          <button
            type="button"
            className="btn-close btn-close-white"
            onClick={onClose}
            aria-label="Close chat"
          />
        </div>

        {/* Messages Feed */}
        <div className="flex-grow-1 p-3 d-flex flex-column gap-2" style={{ overflowY: 'auto' }}>
          {!canChat ? (
            <div className="rk-card-subtle p-4 text-center my-auto">
              <ChatIcon size={28} className="rk-muted mb-2" />
              <div className="fw-bold small mb-1">Upgrade / Sign In to Chat</div>
              <p className="small rk-muted mb-3">
                Upgrade your anonymous session to an Email Admin account (or sign in as a Roommate) to unlock live Room Chat.
              </p>
              <button
                type="button"
                className="btn btn-sm rk-btn-brand px-3"
                onClick={() => {
                  onClose();
                  onOpenAuth?.();
                }}
              >
                Upgrade / Sign In
              </button>
            </div>
          ) : messages.length === 0 ? (
            <div className="rk-card-subtle p-4 text-center my-auto small rk-muted">
              No messages yet. Say hi to your roommates or post a payment update!
            </div>
          ) : (
            messages.map((msg) => {
              const isMine = msg.senderUid === currentUid;
              return (
                <div
                  key={msg.id}
                  className={`d-flex flex-column ${isMine ? 'align-items-end' : 'align-items-start'}`}
                >
                  <div
                    className="p-2 px-3 rounded-4"
                    style={{
                      maxWidth: '84%',
                      backgroundColor: isMine ? 'var(--rk-brand)' : 'var(--rk-card-subtle)',
                      color: isMine ? '#ffffff' : 'var(--rk-text)',
                      border: isMine ? 'none' : '1px solid var(--rk-border)',
                    }}
                  >
                    <div className="d-flex align-items-center gap-1 mb-1">
                      <span className="fw-bold" style={{ fontSize: '0.72rem' }}>
                        {msg.senderName || 'Member'}
                      </span>
                      <span
                        className="badge rounded-pill"
                        style={{
                          fontSize: '0.6rem',
                          backgroundColor:
                            msg.role === 'admin'
                              ? 'rgba(16, 185, 129, 0.25)'
                              : 'rgba(148, 163, 184, 0.25)',
                          color: isMine ? '#ffffff' : 'var(--rk-text-muted)',
                        }}
                      >
                        {msg.role === 'admin' ? 'Admin' : 'Member'}
                      </span>
                    </div>
                    <div className="small" style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                      {msg.text}
                    </div>
                    <div
                      className="text-end mt-1"
                      style={{ fontSize: '0.64rem', opacity: 0.72 }}
                    >
                      {new Date(msg.createdAtMs || msg.createdAt).toLocaleTimeString('en-IN', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </div>
                  </div>
                </div>
              );
            })
          )}
          <div ref={endRef} />
        </div>

        {/* Input Bar */}
        {canChat && (
          <form
            onSubmit={handleSend}
            className="p-2 px-3 border-top d-flex gap-2 align-items-center"
            style={{ borderColor: 'var(--rk-border)', backgroundColor: 'var(--rk-card)' }}
          >
            <input
              type="text"
              className="form-control form-control-sm"
              placeholder="Message your roommates..."
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
            <button
              type="submit"
              className="btn btn-sm rk-btn-emerald px-3 d-inline-flex align-items-center"
              disabled={!text.trim()}
              aria-label="Send message"
            >
              <SendIcon size={16} />
            </button>
          </form>
        )}
      </aside>
    </>
  );
}
