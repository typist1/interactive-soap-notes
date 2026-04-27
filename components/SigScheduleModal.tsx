import { Dialog, Transition } from '@headlessui/react';
import { Fragment, useState } from 'react';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

type SigMeeting = {
  _id: string;
  name: string;
  day_of_week: string;
  start_time: string;
  end_time: string;
};

type SigOverride = {
  _id: string;
  sigMeetingId: string;
  sigName: string;
  weekStart: string;
  newDate: string;
  newStartTime: string;
  newEndTime: string;
};

type Props = {
  isOpen: boolean;
  onClose: () => void;
  sigMeetings: SigMeeting[];
  weekStart: string;
  overrides: SigOverride[];
};

function formatTime(time: string) {
  const [h, m] = time.split(':');
  const hour = parseInt(h, 10);
  const ampm = hour >= 12 ? 'PM' : 'AM';
  const hour12 = hour % 12 || 12;
  return `${hour12}:${m} ${ampm}`;
}

function formatDate(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });
}

function getSigDisplayName(meeting: SigMeeting) {
  return meeting.name.replace(/ SIG Meeting$/i, '').trim();
}

export default function SigScheduleModal({ isOpen, onClose, sigMeetings, weekStart, overrides }: Props) {
  const [tab, setTab] = useState<'schedule' | 'thisWeek'>('schedule');

  // --- Regular Schedule edit state ---
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editFields, setEditFields] = useState({ day_of_week: '', start_time: '', end_time: '' });
  const [scheduleError, setScheduleError] = useState('');
  const [scheduleSaving, setScheduleSaving] = useState(false);

  // --- Override edit state ---
  const [overrideList, setOverrideList] = useState<SigOverride[]>(overrides);
  const [addingOverrideFor, setAddingOverrideFor] = useState<string | null>(null);
  const [editingOverrideId, setEditingOverrideId] = useState<string | null>(null);
  const [overrideFields, setOverrideFields] = useState({ newDate: '', newStartTime: '', newEndTime: '' });
  const [overrideError, setOverrideError] = useState('');
  const [overrideSaving, setOverrideSaving] = useState(false);

  // --- Schedule CRUD ---
  const startEditSchedule = (m: SigMeeting) => {
    setEditingId(m._id);
    setEditFields({ day_of_week: m.day_of_week, start_time: m.start_time, end_time: m.end_time });
    setScheduleError('');
  };

  const saveSchedule = async (m: SigMeeting) => {
    setScheduleSaving(true);
    setScheduleError('');
    try {
      const res = await fetch(`/api/sig-schedule?id=${m._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editFields)
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.msg);
      // Update local display (parent would need to reload for full refresh)
      m.day_of_week = editFields.day_of_week;
      m.start_time = editFields.start_time;
      m.end_time = editFields.end_time;
      setEditingId(null);
    } catch (e: any) {
      setScheduleError(e.message || 'Failed to save');
    } finally {
      setScheduleSaving(false);
    }
  };

  // --- Override CRUD ---
  const startAddOverride = (sigMeetingId: string) => {
    setAddingOverrideFor(sigMeetingId);
    setOverrideFields({ newDate: '', newStartTime: '', newEndTime: '' });
    setOverrideError('');
  };

  const startEditOverride = (ov: SigOverride) => {
    setEditingOverrideId(ov._id);
    const d = new Date(ov.newDate);
    const dateStr = d.toISOString().slice(0, 10);
    setOverrideFields({ newDate: dateStr, newStartTime: ov.newStartTime, newEndTime: ov.newEndTime });
    setOverrideError('');
  };

  const saveAddOverride = async (meeting: SigMeeting) => {
    setOverrideSaving(true);
    setOverrideError('');
    try {
      const res = await fetch('/api/sig-overrides', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sigMeetingId: meeting._id,
          sigName: getSigDisplayName(meeting),
          weekStart,
          newDate: overrideFields.newDate,
          newStartTime: overrideFields.newStartTime,
          newEndTime: overrideFields.newEndTime
        })
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.msg);
      setOverrideList((prev) => [...prev, json.data]);
      setAddingOverrideFor(null);
    } catch (e: any) {
      setOverrideError(e.message || 'Failed to save');
    } finally {
      setOverrideSaving(false);
    }
  };

  const saveEditOverride = async () => {
    setOverrideSaving(true);
    setOverrideError('');
    try {
      const res = await fetch(`/api/sig-overrides?id=${editingOverrideId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          newDate: overrideFields.newDate,
          newStartTime: overrideFields.newStartTime,
          newEndTime: overrideFields.newEndTime
        })
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.msg);
      setOverrideList((prev) =>
        prev.map((ov) => (ov._id === editingOverrideId ? json.data : ov))
      );
      setEditingOverrideId(null);
    } catch (e: any) {
      setOverrideError(e.message || 'Failed to save');
    } finally {
      setOverrideSaving(false);
    }
  };

  const deleteOverride = async (id: string) => {
    try {
      const res = await fetch(`/api/sig-overrides?id=${id}`, { method: 'DELETE' });
      const json = await res.json();
      if (!json.success) throw new Error(json.msg);
      setOverrideList((prev) => prev.filter((ov) => ov._id !== id));
    } catch (e: any) {
      setOverrideError(e.message || 'Failed to delete');
    }
  };

  const overrideMap = Object.fromEntries(overrideList.map((ov) => [ov.sigMeetingId, ov]));

  return (
    <Transition appear show={isOpen} as={Fragment}>
      <Dialog as="div" className="relative z-50" onClose={onClose}>
        <Transition.Child
          as={Fragment}
          enter="ease-out duration-200" enterFrom="opacity-0" enterTo="opacity-100"
          leave="ease-in duration-150" leaveFrom="opacity-100" leaveTo="opacity-0"
        >
          <div className="fixed inset-0 bg-black/40" />
        </Transition.Child>

        <div className="fixed inset-0 overflow-y-auto">
          <div className="flex min-h-full items-center justify-center p-4">
            <Transition.Child
              as={Fragment}
              enter="ease-out duration-200" enterFrom="opacity-0 scale-95" enterTo="opacity-100 scale-100"
              leave="ease-in duration-150" leaveFrom="opacity-100 scale-100" leaveTo="opacity-0 scale-95"
            >
              <Dialog.Panel className="w-full max-w-2xl rounded-xl bg-white p-6 shadow-xl">
                <div className="mb-4 flex items-start justify-between">
                  <div>
                    <Dialog.Title className="text-xl font-bold text-gray-900">
                      SIG Schedule
                    </Dialog.Title>
                    <p className="mt-0.5 text-sm text-gray-500">All times in CST</p>
                  </div>
                  <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl font-bold leading-none">
                    ×
                  </button>
                </div>

                {/* Tabs */}
                <div className="mb-4 flex gap-2 border-b border-gray-200">
                  <button
                    onClick={() => setTab('schedule')}
                    className={`pb-2 px-1 text-sm font-medium border-b-2 transition-colors ${
                      tab === 'schedule'
                        ? 'border-blue-500 text-blue-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700'
                    }`}
                  >
                    Regular Schedule
                  </button>
                  <button
                    onClick={() => setTab('thisWeek')}
                    className={`pb-2 px-1 text-sm font-medium border-b-2 transition-colors ${
                      tab === 'thisWeek'
                        ? 'border-blue-500 text-blue-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700'
                    }`}
                  >
                    This Week
                  </button>
                </div>

                {/* Regular Schedule Tab */}
                {tab === 'schedule' && (
                  <div>
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="text-left text-gray-500 border-b border-gray-100">
                          <th className="pb-2 pr-4 font-medium">SIG</th>
                          <th className="pb-2 pr-4 font-medium">Day</th>
                          <th className="pb-2 pr-4 font-medium">Start</th>
                          <th className="pb-2 pr-4 font-medium">End</th>
                          <th className="pb-2 font-medium"></th>
                        </tr>
                      </thead>
                      <tbody>
                        {sigMeetings.map((m) => (
                          <tr key={m._id} className="border-b border-gray-50 last:border-0">
                            {editingId === m._id ? (
                              <>
                                <td className="py-2 pr-4 font-medium text-gray-800">
                                  {getSigDisplayName(m)}
                                </td>
                                <td className="py-2 pr-4">
                                  <select
                                    className="border border-gray-300 rounded px-1 py-0.5 text-sm"
                                    value={editFields.day_of_week}
                                    onChange={(e) =>
                                      setEditFields((f) => ({ ...f, day_of_week: e.target.value }))
                                    }
                                  >
                                    {DAYS.map((d) => (
                                      <option key={d} value={d}>{d}</option>
                                    ))}
                                  </select>
                                </td>
                                <td className="py-2 pr-4">
                                  <input
                                    type="time"
                                    className="border border-gray-300 rounded px-1 py-0.5 text-sm"
                                    value={editFields.start_time.slice(0, 5)}
                                    onChange={(e) =>
                                      setEditFields((f) => ({ ...f, start_time: e.target.value + ':00' }))
                                    }
                                  />
                                </td>
                                <td className="py-2 pr-4">
                                  <input
                                    type="time"
                                    className="border border-gray-300 rounded px-1 py-0.5 text-sm"
                                    value={editFields.end_time.slice(0, 5)}
                                    onChange={(e) =>
                                      setEditFields((f) => ({ ...f, end_time: e.target.value + ':00' }))
                                    }
                                  />
                                </td>
                                <td className="py-2">
                                  <div className="flex gap-2">
                                    <button
                                      onClick={() => saveSchedule(m)}
                                      disabled={scheduleSaving}
                                      className="text-xs bg-blue-500 text-white px-2 py-1 rounded hover:bg-blue-600 disabled:opacity-50"
                                    >
                                      {scheduleSaving ? 'Saving…' : 'Save'}
                                    </button>
                                    <button
                                      onClick={() => setEditingId(null)}
                                      className="text-xs text-gray-500 hover:text-gray-700"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                </td>
                              </>
                            ) : (
                              <>
                                <td className="py-2 pr-4 font-medium text-gray-800">
                                  {getSigDisplayName(m)}
                                </td>
                                <td className="py-2 pr-4 text-gray-600">{m.day_of_week}</td>
                                <td className="py-2 pr-4 text-gray-600">{formatTime(m.start_time)}</td>
                                <td className="py-2 pr-4 text-gray-600">{formatTime(m.end_time)}</td>
                                <td className="py-2">
                                  <button
                                    onClick={() => startEditSchedule(m)}
                                    className="text-xs text-blue-500 hover:text-blue-700"
                                  >
                                    Edit
                                  </button>
                                </td>
                              </>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {scheduleError && (
                      <p className="mt-2 text-sm text-red-500">{scheduleError}</p>
                    )}
                  </div>
                )}

                {/* This Week Tab */}
                {tab === 'thisWeek' && (
                  <div>
                    <p className="mb-3 text-xs text-gray-500">
                      Week of {formatDate(weekStart)}. Add a reschedule override to change when a SIG meets this week.
                    </p>
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="text-left text-gray-500 border-b border-gray-100">
                          <th className="pb-2 pr-4 font-medium">SIG</th>
                          <th className="pb-2 pr-4 font-medium">Meeting Date</th>
                          <th className="pb-2 pr-4 font-medium">Start</th>
                          <th className="pb-2 pr-4 font-medium">End</th>
                          <th className="pb-2 font-medium">Override</th>
                        </tr>
                      </thead>
                      <tbody>
                        {sigMeetings.map((m) => {
                          const ov = overrideMap[m._id];
                          return (
                            <Fragment key={m._id}>
                              <tr className="border-b border-gray-50">
                                <td className="py-2 pr-4 font-medium text-gray-800 align-top">
                                  {getSigDisplayName(m)}
                                </td>
                                <td className="py-2 pr-4 text-gray-600 align-top">
                                  {ov ? (
                                    <span className="text-orange-600 font-medium">
                                      {formatDate(ov.newDate)}
                                      <span className="ml-1 text-xs font-normal text-orange-400">(rescheduled)</span>
                                    </span>
                                  ) : (
                                    <span>{m.day_of_week}</span>
                                  )}
                                </td>
                                <td className="py-2 pr-4 text-gray-600 align-top">
                                  {ov ? formatTime(ov.newStartTime) : formatTime(m.start_time)}
                                </td>
                                <td className="py-2 pr-4 text-gray-600 align-top">
                                  {ov ? formatTime(ov.newEndTime) : formatTime(m.end_time)}
                                </td>
                                <td className="py-2 align-top">
                                  {ov ? (
                                    <div className="flex gap-2">
                                      <button
                                        onClick={() => startEditOverride(ov)}
                                        className="text-xs text-blue-500 hover:text-blue-700"
                                      >
                                        Edit
                                      </button>
                                      <button
                                        onClick={() => deleteOverride(ov._id)}
                                        className="text-xs text-red-400 hover:text-red-600"
                                      >
                                        Delete
                                      </button>
                                    </div>
                                  ) : (
                                    <button
                                      onClick={() => startAddOverride(m._id)}
                                      className="text-xs text-blue-500 hover:text-blue-700"
                                    >
                                      + Reschedule
                                    </button>
                                  )}
                                </td>
                              </tr>

                              {/* Inline add/edit override form */}
                              {(addingOverrideFor === m._id || editingOverrideId === ov?._id) && (
                                <tr>
                                  <td colSpan={5} className="pb-3 pt-1">
                                    <div className="flex flex-wrap gap-3 items-end bg-gray-50 rounded p-3">
                                      <div>
                                        <label className="block text-xs text-gray-500 mb-1">New Date</label>
                                        <input
                                          type="date"
                                          className="border border-gray-300 rounded px-2 py-1 text-sm"
                                          value={overrideFields.newDate}
                                          onChange={(e) =>
                                            setOverrideFields((f) => ({ ...f, newDate: e.target.value }))
                                          }
                                        />
                                      </div>
                                      <div>
                                        <label className="block text-xs text-gray-500 mb-1">Start Time (CST)</label>
                                        <input
                                          type="time"
                                          className="border border-gray-300 rounded px-2 py-1 text-sm"
                                          value={overrideFields.newStartTime.slice(0, 5)}
                                          onChange={(e) =>
                                            setOverrideFields((f) => ({
                                              ...f,
                                              newStartTime: e.target.value + ':00'
                                            }))
                                          }
                                        />
                                      </div>
                                      <div>
                                        <label className="block text-xs text-gray-500 mb-1">End Time (CST)</label>
                                        <input
                                          type="time"
                                          className="border border-gray-300 rounded px-2 py-1 text-sm"
                                          value={overrideFields.newEndTime.slice(0, 5)}
                                          onChange={(e) =>
                                            setOverrideFields((f) => ({
                                              ...f,
                                              newEndTime: e.target.value + ':00'
                                            }))
                                          }
                                        />
                                      </div>
                                      <div className="flex gap-2">
                                        <button
                                          onClick={() =>
                                            addingOverrideFor ? saveAddOverride(m) : saveEditOverride()
                                          }
                                          disabled={overrideSaving}
                                          className="text-xs bg-blue-500 text-white px-3 py-1.5 rounded hover:bg-blue-600 disabled:opacity-50"
                                        >
                                          {overrideSaving ? 'Saving…' : 'Save'}
                                        </button>
                                        <button
                                          onClick={() => {
                                            setAddingOverrideFor(null);
                                            setEditingOverrideId(null);
                                          }}
                                          className="text-xs text-gray-500 hover:text-gray-700 px-1"
                                        >
                                          Cancel
                                        </button>
                                      </div>
                                    </div>
                                    {overrideError && (
                                      <p className="mt-1 text-xs text-red-500">{overrideError}</p>
                                    )}
                                  </td>
                                </tr>
                              )}
                            </Fragment>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </Dialog.Panel>
            </Transition.Child>
          </div>
        </div>
      </Dialog>
    </Transition>
  );
}
