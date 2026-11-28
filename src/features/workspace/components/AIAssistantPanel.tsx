import React, { useState, useEffect, useRef } from 'react';
import { Send, Bot, User, FileText } from 'lucide-react';
import { assistantRepository } from '../../../repositories/assistantRepository';
import { Button } from '../../../components/ui/Button';
import { PatchApprovalModal } from './PatchApprovalModal';
import { useRuntimeEvents, type RuntimeHistoryStatus } from '../hooks/useRuntimeEvents';
import toast from 'react-hot-toast';

interface AIAssistantPanelProps {
  sessionId: string;
  activeFile: string | null;
}

interface Message {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export const AIAssistantPanel: React.FC<AIAssistantPanelProps> = ({ sessionId, activeFile }) => {
  const [messages, setMessages] = useState<Message[]>([
    { role: 'assistant', content: 'Hello! I am the Builder Assistant. I can help you modify your project. What would you like to do?' }
  ]);
  const [input, setInput] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [progressStatus, setProgressStatus] = useState('');
  
  const [pendingPatch, setPendingPatch] = useState<{file: string, content: string} | null>(null);
  const [historyStatus, setHistoryStatus] = useState<RuntimeHistoryStatus | null>(null);
  const events = useRuntimeEvents(sessionId, setHistoryStatus);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, progressStatus]);

  useEffect(() => {
    // Listen to AI events to update progress status
    if (events.length > 0) {
      const latest = events[events.length - 1];
      if (latest.runtime_type === 'ai') {
        setProgressStatus(latest.message);
        if (latest.event_type === 'ai.execution.completed' || latest.event_type === 'ai.execution.failed') {
          setIsProcessing(false);
          setProgressStatus('');
        }
      }
    }
  }, [events]);

  const handleSend = async () => {
    if (!input.trim() || isProcessing) return;

    const userMessage = input;
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    setIsProcessing(true);
    setProgressStatus('Sending request...');

    try {
      // Very basic intent parsing for demo:
      const intent = userMessage.toLowerCase().includes('patch') || userMessage.toLowerCase().includes('update') ? 'patch' : 'answer';
      
      const context = activeFile ? { active_file: activeFile } : undefined;
      const res = await assistantRepository.execute(sessionId, intent, userMessage, context);

      if (res.status === 'success' && res.response) {
        // If it looks like a patch request with code block
        if (res.response.includes('```')) {
          const match = res.response.match(/```[a-zA-Z]*\n([\s\S]*?)```/);
          if (match && activeFile) {
            setPendingPatch({ file: activeFile, content: match[1] });
            setMessages(prev => [...prev, { role: 'assistant', content: 'I have generated a patch for ' + activeFile + '. Please review and approve it.' }]);
            return;
          }
        }
        setMessages(prev => [...prev, { role: 'assistant', content: res.response! }]);
      } else {
        toast.error('AI Execution failed: ' + res.error);
      }
    } catch (err: any) {
      toast.error('AI error: ' + err.message);
    } finally {
      setIsProcessing(false);
      setProgressStatus('');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', backgroundColor: 'var(--bg-secondary)' }}>
      {/* HEADER */}
      <div className="nx-ide-panel-header" style={{ justifyContent: 'space-between', textTransform: 'none', letterSpacing: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Bot size={15} className="nx-text-blue" />
          <h3 style={{ margin: 0, fontSize: '12px', color: 'var(--text-primary)', fontWeight: 600 }}>Builder Assistant</h3>
        </div>
      </div>

      {/* CONTEXT INDICATOR */}
      <div style={{ padding: '6px 12px', backgroundColor: 'var(--bg-primary)', borderBottom: '1px solid var(--border)', fontSize: '11px', display: 'flex', alignItems: 'center', gap: '6px' }}>
        <FileText size={12} className="nx-text-tertiary" />
        <span style={{ color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {activeFile ? `Context: ${activeFile}` : 'Workspace context active'}
        </span>
      </div>

      {historyStatus?.sessionId === sessionId && (historyStatus.limited || historyStatus.phase === 'error') && (
        <div role="status" style={{ padding: '6px 12px', fontSize: '11px', color: 'var(--text-secondary)' }}>{historyStatus.message}</div>
      )}
      {/* MESSAGES */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '12px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {messages.map((msg, idx) => (
          <div key={idx} style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
            <div style={{ 
              width: '24px', height: '24px', borderRadius: '4px', flexShrink: 0,
              backgroundColor: msg.role === 'user' ? 'var(--bg-highlight)' : 'var(--bg-primary)',
              border: '1px solid var(--border)',
              display: 'flex', alignItems: 'center', justifyContent: 'center'
            }}>
              {msg.role === 'user' ? <User size={12} className="nx-text-blue" /> : <Bot size={12} className="nx-text-secondary" />}
            </div>
            <div style={{ flex: 1, fontSize: '12.5px', color: 'var(--text-primary)', lineHeight: 1.5, wordBreak: 'break-word', whiteSpace: 'pre-wrap' }}>
              {msg.content}
            </div>
          </div>
        ))}
        
        {isProcessing && progressStatus && (
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
            <div style={{ width: '24px', display: 'flex', justifyContent: 'center' }}><Bot size={12} className="nx-text-secondary" style={{ opacity: 0.5 }} /></div>
            <div style={{ fontSize: '11.5px', color: 'var(--text-tertiary)', fontStyle: 'italic' }}>
              {progressStatus}
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* INPUT */}
      <div style={{ padding: '12px', borderTop: '1px solid var(--border)', backgroundColor: 'var(--bg-secondary)' }}>
        <div style={{ position: 'relative' }}>
          <textarea
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
            placeholder="Ask AI to refine layout or code..."
            aria-label="Ask AI Assistant"
            disabled={isProcessing}
            rows={2}
            style={{
              width: '100%',
              backgroundColor: 'var(--bg-primary)',
              border: '1px solid var(--border-secondary)',
              borderRadius: '6px',
              padding: '8px 34px 8px 10px',
              color: 'var(--text-primary)',
              fontSize: '12px',
              resize: 'none'
            }}
          />
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={handleSend}
            disabled={!input.trim() || isProcessing}
            title="Send message"
            aria-label="Send message"
            style={{ position: 'absolute', right: '4px', bottom: '6px', padding: '4px 6px', height: '24px' }}
          >
            <Send size={13} className={input.trim() ? "nx-text-blue" : "nx-text-tertiary"} />
          </Button>
        </div>
      </div>

      {/* MODALS */}
      {pendingPatch && (
        <PatchApprovalModal 
          sessionId={sessionId}
          filePath={pendingPatch.file}
          patchContent={pendingPatch.content}
          onApprove={() => setPendingPatch(null)}
          onReject={() => setPendingPatch(null)}
        />
      )}
    </div>
  );
};
