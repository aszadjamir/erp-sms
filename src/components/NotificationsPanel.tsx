import React from 'react';
import { AppNotification } from '../types';
import { Bell } from 'lucide-react';

interface NotificationsPanelProps {
  notifications: AppNotification[];
}

const CHANNEL_STYLES: Record<string, string> = {
  App: 'bg-blue-50 text-blue-700',
  SMS: 'bg-amber-50 text-amber-700',
  WhatsApp: 'bg-emerald-50 text-emerald-700',
};

export function NotificationsPanel({ notifications }: NotificationsPanelProps) {
  return (
    <div
      id="dashboard-notifications-container"
      className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col"
    >
      <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4 shrink-0">
        <div className="flex items-center space-x-2">
          <Bell className="w-5 h-5 text-slate-700" />
          <h3 className="font-semibold text-slate-800 text-base">System Audit & Notification Logs</h3>
        </div>
      </div>

      <div className="overflow-y-auto max-h-[480px] space-y-4 pr-1 flex-1">
        {notifications.length === 0 ? (
          <p className="text-center py-12 text-slate-600 text-sm">No recent notifications.</p>
        ) : (
          notifications.map(notif => (
            <div key={notif.id} className="p-3.5 rounded-xl bg-slate-50/50 border border-slate-200 space-y-2">
              <div className="flex items-start justify-between">
                <span className="text-xs font-semibold text-slate-800">{notif.title}</span>
                <span className="text-xs text-slate-600 font-medium">{notif.sentAt}</span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">{notif.message}</p>
              <div className="flex flex-wrap gap-1 mt-2">
                {notif.channels.map((ch, idx) => (
                  <span
                    key={idx}
                    className={`text-[11px] font-semibold px-1.5 py-0.5 rounded-sm ${
                      CHANNEL_STYLES[ch] || 'bg-purple-50 text-purple-700'
                    }`}
                  >
                    {ch}
                  </span>
                ))}
                <span className="text-[11px] text-emerald-600 font-semibold ml-auto flex items-center gap-0.5">
                  ● Sent Successfully
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
