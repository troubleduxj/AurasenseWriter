import React from 'react';

interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({ isOpen, title, message, onConfirm, onCancel }: ConfirmDialogProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="bg-[#1a1a1a] border border-[rgba(255,255,255,0.1)] rounded-xl shadow-2xl w-[90%] max-w-sm overflow-hidden">
        <div className="px-6 py-5">
          <h3 className="text-lg font-bold text-white mb-2">{title}</h3>
          <p className="text-[rgba(255,255,255,0.7)] text-sm">{message}</p>
        </div>
        <div className="px-6 py-4 bg-[rgba(255,255,255,0.02)] border-t border-[rgba(255,255,255,0.05)] flex justify-end gap-3">
          <button
            onClick={onCancel}
            className="px-4 py-2 text-sm font-medium text-[rgba(255,255,255,0.7)] hover:text-white transition-colors"
          >
            取消
          </button>
          <button
            onClick={onConfirm}
            className="px-4 py-2 text-sm font-medium bg-red-500/20 text-red-400 hover:bg-red-500/30 rounded-lg transition-colors border border-red-500/30"
          >
            确认删除
          </button>
        </div>
      </div>
    </div>
  );
}
