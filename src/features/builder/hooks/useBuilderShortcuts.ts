import { useEffect } from 'react';
import { useBuilderStore } from '../../../stores/builderStore';
import { builderCommands, CutNodeCommand, PasteNodeCommand, DeleteNodeCommand } from '../../../commands/builderCommands';

export const useBuilderShortcuts = () => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger if user is typing in an input field
      if (document.activeElement?.tagName === 'INPUT' || document.activeElement?.tagName === 'TEXTAREA') {
        return;
      }

      const state = useBuilderStore.getState();
      const selectedId = state.selectedNodeIds.length > 0 ? state.selectedNodeIds[0] : null;

      // Undo: Ctrl+Z / Cmd+Z
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        builderCommands.undo();
      }
      
      // Redo: Ctrl+Shift+Z / Cmd+Shift+Z
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        builderCommands.redo();
      }

      if (!selectedId) return;

      // Cut: Ctrl+X
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'x') {
        e.preventDefault();
        builderCommands.executeCommand(new CutNodeCommand(selectedId));
      }

      // Copy: Ctrl+C
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c') {
        e.preventDefault();
        const node = state.getNode(selectedId);
        if (node) {
          state.setClipboard([JSON.parse(JSON.stringify(node))]);
        }
      }

      // Paste: Ctrl+V
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'v') {
        e.preventDefault();
        builderCommands.executeCommand(new PasteNodeCommand(selectedId));
      }

      // Delete: Delete or Backspace
      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        builderCommands.executeCommand(new DeleteNodeCommand(selectedId));
      }

      // Escape: clear selection
      if (e.key === 'Escape') {
        e.preventDefault();
        state.setSelectedNodes([]);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);
};
