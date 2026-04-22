import React, { useState, useEffect, useMemo } from 'react';
import { useScheduleStore } from '../../store/useScheduleStore';
import { hasDateOverlap } from '../../hooks/useAvailability';
import { Modal, ModalHeader, ModalBody, ModalFooter } from '../ui/Modal';
import { Button } from '../ui/Button';
import type { LeaveType } from '../../types';

const LEAVE_TYPES: LeaveType[] = ['Leave', 'Training', 'Blocked'];

export const LeaveModal: React.FC = () => {
  const {
    leaveModalTechnicianId,
    technicians,
    assignments,
    jobs,
    closeLeaveModal,
    addLeave,
    logAction,
  } = useScheduleStore();

  const isOpen = leaveModalTechnicianId !== null;

  const [techId, setTechId] = useState('');
  const [leaveType, setLeaveType] = useState<LeaveType>('Leave');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [notes, setNotes] = useState('');
  const [dateError, setDateError] = useState('');

  // Pre-select technician when modal opens with a specific ID
  useEffect(() => {
    if (leaveModalTechnicianId) {
      setTechId(leaveModalTechnicianId);
    }
  }, [leaveModalTechnicianId]);

  const handleClose = () => {
    setTechId('');
    setLeaveType('Leave');
    setStartDate('');
    setEndDate('');
    setNotes('');
    setDateError('');
    closeLeaveModal();
  };

  // Warn if selected dates overlap with an existing assignment for this technician
  const overlapWarnings = useMemo(() => {
    if (!techId || !startDate || !endDate) return [];
    const techAssignments = assignments.filter((a) => a.technicianId === techId);
    return techAssignments
      .filter((a) => hasDateOverlap(startDate, endDate, a.startDate, a.endDate))
      .map((a) => {
        const job = jobs.find((j) => j.id === a.jobId);
        return job ? `${job.id} (${job.title})` : a.jobId;
      });
  }, [techId, startDate, endDate, assignments, jobs]);

  const handleSave = () => {
    setDateError('');

    if (!techId) { setDateError('Please select a technician.'); return; }
    if (!startDate) { setDateError('Please enter a start date.'); return; }
    if (!endDate) { setDateError('Please enter an end date.'); return; }
    if (endDate < startDate) { setDateError('End date must be on or after start date.'); return; }

    const tech = technicians.find((t) => t.id === techId);
    addLeave({
      id: `LV-${Date.now()}`,
      technicianId: techId,
      type: leaveType,
      startDate,
      endDate,
      notes: notes.trim() || undefined,
    });
    logAction(`Added ${leaveType} for ${tech?.name ?? techId} (${startDate} – ${endDate})`);
    handleClose();
  };

  const inputClass =
    'w-full px-3 py-2 text-[13px] border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-slate-800 bg-white';
  const labelClass = 'block text-[12px] font-medium text-slate-600 mb-1';

  return (
    <Modal isOpen={isOpen} onClose={handleClose} maxWidth="max-w-md">
      <ModalHeader title="Add Leave / Unavailability" onClose={handleClose} />

      <ModalBody>
        <div className="space-y-4">
          {/* Technician */}
          <div>
            <label className={labelClass}>Technician</label>
            <select
              value={techId}
              onChange={(e) => setTechId(e.target.value)}
              className={inputClass}
            >
              <option value="">Select technician…</option>
              {technicians.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} — {t.region}
                </option>
              ))}
            </select>
          </div>

          {/* Leave type */}
          <div>
            <label className={labelClass}>Type</label>
            <select
              value={leaveType}
              onChange={(e) => setLeaveType(e.target.value as LeaveType)}
              className={inputClass}
            >
              {LEAVE_TYPES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>

          {/* Date range */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Start Date</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>End Date</label>
              <input
                type="date"
                value={endDate}
                min={startDate}
                onChange={(e) => setEndDate(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className={labelClass}>Notes <span className="text-slate-400 font-normal">(optional)</span></label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              placeholder="Any additional notes…"
              className={`${inputClass} resize-none`}
            />
          </div>

          {/* Overlap warning (non-blocking) */}
          {overlapWarnings.length > 0 && (
            <div className="flex items-start gap-2 p-3 bg-amber-50 border border-amber-200 rounded-lg">
              <svg className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <p className="text-[12px] text-amber-700">
                <span className="font-semibold">Warning:</span> Overlaps with{' '}
                {overlapWarnings.join(', ')}
              </p>
            </div>
          )}

          {/* Date validation error */}
          {dateError && (
            <p className="text-[12px] text-red-600 font-medium">{dateError}</p>
          )}
        </div>
      </ModalBody>

      <ModalFooter>
        <Button variant="secondary" onClick={handleClose}>Cancel</Button>
        <Button variant="primary" onClick={handleSave}>Save Leave →</Button>
      </ModalFooter>
    </Modal>
  );
};
